/* ========================================
   SynParagon Portfolio - Backend Server
   Node.js + Express + Multer for file uploads
======================================== */

const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;
const isVercel = process.env.VERCEL === '1';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(__dirname));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/public', express.static(path.join(__dirname, 'public')));

// Ensure uploads directory exists (skip on Vercel - read-only filesystem)
const uploadsDir = path.join(__dirname, 'uploads');
if (!isVercel && !fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Data file path
const dataFile = path.join(__dirname, 'data', 'portfolio.json');

// Ensure data directory exists (skip on Vercel)
const dataDir = path.join(__dirname, 'data');
if (!isVercel && !fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize data file if it doesn't exist (skip on Vercel)
if (!isVercel && !fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify([], null, 2));
}

// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: function(req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function(req, file, cb) {
        // Generate unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'project-' + uniqueSuffix + ext);
    }
});

const fileFilter = function(req, file, cb) {
    // Accept images only
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Only image files are allowed!'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    }
});

// Helper functions
function readPortfolio() {
    try {
        const data = fs.readFileSync(dataFile, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}

function writePortfolio(data) {
    fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/* ========================================
   API Routes
======================================== */

// Get all portfolio items
app.get('/api/portfolio', function(req, res) {
    try {
        const portfolio = readPortfolio();
        res.json(portfolio);
    } catch (error) {
        console.error('Error reading portfolio:', error);
        res.status(500).json({ error: 'Failed to load portfolio' });
    }
});

// Get single portfolio item
app.get('/api/portfolio/:id', function(req, res) {
    try {
        const portfolio = readPortfolio();
        const item = portfolio.find(function(p) { return p.id === req.params.id; });

        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }

        res.json(item);
    } catch (error) {
        console.error('Error reading portfolio item:', error);
        res.status(500).json({ error: 'Failed to load portfolio item' });
    }
});

// Create new portfolio item (supports multiple images)
app.post('/api/portfolio', upload.array('images', 20), function(req, res) {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'At least one image is required' });
        }

        const portfolio = readPortfolio();

        // Get all uploaded image paths
        const images = req.files.map(function(file) {
            return '/uploads/' + file.filename;
        });

        const newItem = {
            id: generateId(),
            title: req.body.title || 'Untitled',
            client: req.body.client || '',
            category: req.body.category || 'web',
            description: req.body.description || '',
            link: req.body.link || '#',
            image: images[0], // First image as cover/thumbnail
            images: images,   // All images for gallery
            imageCount: images.length,
            createdAt: new Date().toISOString()
        };

        portfolio.unshift(newItem); // Add to beginning
        writePortfolio(portfolio);

        console.log('Created new portfolio item:', newItem.title, 'with', images.length, 'images');
        res.status(201).json(newItem);
    } catch (error) {
        console.error('Error creating portfolio item:', error);
        res.status(500).json({ error: 'Failed to create portfolio item' });
    }
});

// Update portfolio item
app.put('/api/portfolio/:id', function(req, res) {
    try {
        const portfolio = readPortfolio();
        const index = portfolio.findIndex(function(p) { return p.id === req.params.id; });

        if (index === -1) {
            return res.status(404).json({ error: 'Item not found' });
        }

        // Update fields
        portfolio[index] = {
            ...portfolio[index],
            title: req.body.title || portfolio[index].title,
            category: req.body.category || portfolio[index].category,
            description: req.body.description || portfolio[index].description,
            link: req.body.link || portfolio[index].link,
            updatedAt: new Date().toISOString()
        };

        writePortfolio(portfolio);

        console.log('Updated portfolio item:', portfolio[index].title);
        res.json(portfolio[index]);
    } catch (error) {
        console.error('Error updating portfolio item:', error);
        res.status(500).json({ error: 'Failed to update portfolio item' });
    }
});

// Delete portfolio item
app.delete('/api/portfolio/:id', function(req, res) {
    try {
        const portfolio = readPortfolio();
        const index = portfolio.findIndex(function(p) { return p.id === req.params.id; });

        if (index === -1) {
            return res.status(404).json({ error: 'Item not found' });
        }

        const deletedItem = portfolio[index];

        // Delete all associated image files
        if (deletedItem.images && deletedItem.images.length > 0) {
            // Delete all images in the gallery
            deletedItem.images.forEach(function(imagePath) {
                const fullPath = path.join(__dirname, imagePath);
                if (fs.existsSync(fullPath)) {
                    fs.unlinkSync(fullPath);
                    console.log('Deleted image:', imagePath);
                }
            });
        } else if (deletedItem.image) {
            // Fallback for old items with single image
            const imagePath = path.join(__dirname, deletedItem.image);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        portfolio.splice(index, 1);
        writePortfolio(portfolio);

        console.log('Deleted portfolio item:', deletedItem.title);
        res.json({ message: 'Item deleted successfully' });
    } catch (error) {
        console.error('Error deleting portfolio item:', error);
        res.status(500).json({ error: 'Failed to delete portfolio item' });
    }
});

// Contact form endpoint with email sending
app.post('/api/contact', async function(req, res) {
    try {
        const { name, email, service, message } = req.body;

        // Validate required fields
        if (!name || !email || !message) {
            return res.status(400).json({ error: 'Please fill in all required fields' });
        }

        console.log('New contact form submission:');
        console.log('Name:', name);
        console.log('Email:', email);
        console.log('Service:', service);
        console.log('Message:', message);

        // Read email settings
        const emailSettingsFile = path.join(__dirname, 'data', 'email-settings.json');
        let emailSettings = {};

        if (fs.existsSync(emailSettingsFile)) {
            emailSettings = JSON.parse(fs.readFileSync(emailSettingsFile, 'utf8'));
        }

        // Check if email is configured
        if (emailSettings.smtpUser && emailSettings.smtpPass && emailSettings.recipientEmail) {
            // Create transporter
            const transporter = nodemailer.createTransport({
                service: emailSettings.smtpService || 'gmail',
                auth: {
                    user: emailSettings.smtpUser,
                    pass: emailSettings.smtpPass
                },
                tls: {
                    rejectUnauthorized: false
                }
            });

            // Email content
            const mailOptions = {
                from: emailSettings.smtpUser,
                to: emailSettings.recipientEmail,
                replyTo: email,
                subject: 'New Contact Form Submission - SynParagon',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <div style="background: linear-gradient(135deg, #ff6b35, #dc2626); padding: 20px; text-align: center;">
                            <h1 style="color: white; margin: 0;">New Message from SynParagon</h1>
                        </div>
                        <div style="padding: 30px; background: #f9f9f9;">
                            <h2 style="color: #333; border-bottom: 2px solid #ff6b35; padding-bottom: 10px;">Contact Details</h2>
                            <p><strong>Name:</strong> ${name}</p>
                            <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
                            <p><strong>Service Interested:</strong> ${service || 'Not specified'}</p>

                            <h2 style="color: #333; border-bottom: 2px solid #ff6b35; padding-bottom: 10px; margin-top: 30px;">Message</h2>
                            <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #ff6b35;">
                                <p style="white-space: pre-wrap;">${message}</p>
                            </div>
                        </div>
                        <div style="background: #0a0a0a; padding: 20px; text-align: center;">
                            <p style="color: #ff6b35; margin: 0;">SynParagon - Where Code Meets Creativity</p>
                        </div>
                    </div>
                `
            };

            // Send email
            await transporter.sendMail(mailOptions);
            console.log('Email sent successfully to:', emailSettings.recipientEmail);

            res.json({ success: true, message: 'Message sent successfully!' });
        } else {
            // Email not configured - save to file instead
            const messagesFile = path.join(__dirname, 'data', 'messages.json');
            let messages = [];

            if (fs.existsSync(messagesFile)) {
                messages = JSON.parse(fs.readFileSync(messagesFile, 'utf8'));
            }

            messages.push({
                id: Date.now().toString(),
                name,
                email,
                service,
                message,
                createdAt: new Date().toISOString(),
                read: false
            });

            fs.writeFileSync(messagesFile, JSON.stringify(messages, null, 2));
            console.log('Message saved to file (email not configured)');

            res.json({ success: true, message: 'Message received! We will get back to you soon.' });
        }
    } catch (error) {
        console.error('Error processing contact form:', error);
        res.status(500).json({ error: 'Failed to send message. Please try again.' });
    }
});

// Get email settings
app.get('/api/email-settings', function(req, res) {
    try {
        const emailSettingsFile = path.join(__dirname, 'data', 'email-settings.json');

        if (fs.existsSync(emailSettingsFile)) {
            const settings = JSON.parse(fs.readFileSync(emailSettingsFile, 'utf8'));
            // Don't send password to client
            res.json({
                smtpService: settings.smtpService || 'gmail',
                smtpUser: settings.smtpUser || '',
                recipientEmail: settings.recipientEmail || '',
                configured: !!(settings.smtpUser && settings.smtpPass && settings.recipientEmail)
            });
        } else {
            res.json({ configured: false });
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to get email settings' });
    }
});

// Save email settings
app.post('/api/email-settings', function(req, res) {
    try {
        const { smtpService, smtpUser, smtpPass, recipientEmail } = req.body;
        const emailSettingsFile = path.join(__dirname, 'data', 'email-settings.json');

        const settings = {
            smtpService: smtpService || 'gmail',
            smtpUser,
            smtpPass,
            recipientEmail
        };

        fs.writeFileSync(emailSettingsFile, JSON.stringify(settings, null, 2));
        console.log('Email settings saved');

        res.json({ success: true, message: 'Email settings saved!' });
    } catch (error) {
        console.error('Error saving email settings:', error);
        res.status(500).json({ error: 'Failed to save email settings' });
    }
});

// Get saved messages (for admin view)
app.get('/api/messages', function(req, res) {
    try {
        const messagesFile = path.join(__dirname, 'data', 'messages.json');

        if (fs.existsSync(messagesFile)) {
            const messages = JSON.parse(fs.readFileSync(messagesFile, 'utf8'));
            res.json(messages);
        } else {
            res.json([]);
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to get messages' });
    }
});

/* ========================================
   Settings API Routes
======================================== */

// Settings file path
const settingsFile = path.join(__dirname, 'data', 'settings.json');

// Initialize settings file if it doesn't exist (skip on Vercel)
if (!isVercel && !fs.existsSync(settingsFile)) {
    fs.writeFileSync(settingsFile, JSON.stringify({
        ownerName: 'Your Name Here',
        ownerTitle: 'Founder & Creative Director',
        profilePhoto: '',
        social: {
            facebook: '',
            instagram: '',
            whatsapp: '',
            email: 'hello@synparagon.com',
            phone: '+1 (234) 567-8900'
        }
    }, null, 2));
}

// Helper functions for settings
function readSettings() {
    try {
        const data = fs.readFileSync(settingsFile, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return {};
    }
}

function writeSettings(data) {
    fs.writeFileSync(settingsFile, JSON.stringify(data, null, 2));
}

// Get settings
app.get('/api/settings', function(req, res) {
    try {
        const settings = readSettings();
        res.json(settings);
    } catch (error) {
        console.error('Error reading settings:', error);
        res.status(500).json({ error: 'Failed to load settings' });
    }
});

// Update profile settings
app.post('/api/settings/profile', upload.single('photo'), function(req, res) {
    try {
        const settings = readSettings();

        settings.ownerName = req.body.ownerName || settings.ownerName;
        settings.ownerTitle = req.body.ownerTitle || settings.ownerTitle;

        if (req.file) {
            // Delete old photo if exists
            if (settings.profilePhoto && settings.profilePhoto.startsWith('/uploads/')) {
                const oldPath = path.join(__dirname, settings.profilePhoto);
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }
            settings.profilePhoto = '/uploads/' + req.file.filename;
        }

        writeSettings(settings);

        console.log('Updated profile settings');
        res.json(settings);
    } catch (error) {
        console.error('Error updating profile:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

// Update social media settings
app.post('/api/settings/social', function(req, res) {
    try {
        const settings = readSettings();

        settings.social = {
            facebook: req.body.facebook || '',
            instagram: req.body.instagram || '',
            whatsapp: req.body.whatsapp || '',
            email: req.body.email || '',
            phone: req.body.phone || ''
        };

        writeSettings(settings);

        console.log('Updated social media settings');
        res.json(settings);
    } catch (error) {
        console.error('Error updating social settings:', error);
        res.status(500).json({ error: 'Failed to update social settings' });
    }
});

// Serve index.html for root route
app.get('/', function(req, res) {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Error handling middleware
app.use(function(err, req, res, next) {
    console.error('Server error:', err);

    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
        }
        return res.status(400).json({ error: err.message });
    }

    if (err.message === 'Only image files are allowed!') {
        return res.status(400).json({ error: err.message });
    }

    res.status(500).json({ error: 'Internal server error' });
});

// Start server (only when running locally, not on Vercel)
if (!isVercel) {
    app.listen(PORT, function() {
        console.log('');
        console.log('========================================');
        console.log('   SynParagon Portfolio Server');
        console.log('========================================');
        console.log('');
        console.log('  Server running at: http://localhost:' + PORT);
        console.log('  Admin panel: http://localhost:' + PORT + '/admin.html');
        console.log('');
        console.log('  Press Ctrl+C to stop the server');
        console.log('');
        console.log('========================================');
    });
}

module.exports = app;
