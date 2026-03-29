/* ========================================
   SynParagon Admin Panel - JavaScript
======================================== */

// API Base URL
const API_BASE = '/api';

// State
let portfolioItems = [];
let deleteItemId = null;

// DOM Elements
const uploadForm = document.getElementById('upload-form');
const uploadZone = document.getElementById('upload-zone');
const fileInput = document.getElementById('file-input');
const uploadPlaceholder = document.getElementById('upload-placeholder');
const uploadPreview = document.getElementById('upload-preview');
const previewImage = document.getElementById('preview-image');
const fileName = document.getElementById('file-name');
const portfolioGrid = document.getElementById('admin-portfolio-grid');
const messageArea = document.getElementById('message-area');
const deleteModal = document.getElementById('delete-modal');
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const filterBtns = document.querySelectorAll('.admin-filter-btn');

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initTabs();
    initUploadZone();
    initProfileUpload();
    initForms();
    initFilters();
    initModals();
    loadPortfolio();
    loadSettings();
    initEmailSettings();
    loadMessages();
});

/* ========================================
   Tab Navigation
======================================== */
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const portfolioTab = document.getElementById('portfolio-tab');
    const profileTab = document.getElementById('profile-tab');
    const emailTab = document.getElementById('email-tab');
    const messagesTab = document.getElementById('messages-tab');

    tabBtns.forEach(function(btn) {
        btn.addEventListener('click', function() {
            const tab = btn.getAttribute('data-tab');

            // Update button styles
            tabBtns.forEach(function(b) {
                b.classList.remove('active', 'bg-syn-orange', 'text-white');
                b.classList.add('bg-syn-gray', 'text-gray-400');
            });
            btn.classList.add('active', 'bg-syn-orange', 'text-white');
            btn.classList.remove('bg-syn-gray', 'text-gray-400');

            // Hide all tabs
            if (portfolioTab) portfolioTab.classList.add('hidden');
            if (profileTab) profileTab.classList.add('hidden');
            if (emailTab) emailTab.classList.add('hidden');
            if (messagesTab) messagesTab.classList.add('hidden');

            // Show selected tab
            if (tab === 'portfolio' && portfolioTab) {
                portfolioTab.classList.remove('hidden');
            } else if (tab === 'profile' && profileTab) {
                profileTab.classList.remove('hidden');
            } else if (tab === 'email' && emailTab) {
                emailTab.classList.remove('hidden');
                checkEmailStatus();
            } else if (tab === 'messages' && messagesTab) {
                messagesTab.classList.remove('hidden');
                loadMessages();
            }
        });
    });
}

/* ========================================
   Email Settings
======================================== */
function initEmailSettings() {
    const emailForm = document.getElementById('email-settings-form');
    const refreshMessagesBtn = document.getElementById('refresh-messages');

    console.log('initEmailSettings called, form:', emailForm);

    if (emailForm) {
        emailForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            console.log('Email form submitted');

            const formData = new FormData(emailForm);
            const data = Object.fromEntries(formData);
            console.log('Form data:', data);

            const submitBtn = emailForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Saving...';
            submitBtn.disabled = true;

            try {
                console.log('Sending to:', API_BASE + '/email-settings');
                const response = await fetch(API_BASE + '/email-settings', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });

                console.log('Response status:', response.status);
                const result = await response.json();
                console.log('Response result:', result);

                if (response.ok) {
                    showMessage('Email settings saved successfully!', 'success');
                    checkEmailStatus();
                } else {
                    showMessage(result.error || 'Failed to save settings', 'error');
                }
            } catch (error) {
                console.error('Error saving email settings:', error);
                showMessage('Failed to save email settings. Make sure the server is running.', 'error');
            } finally {
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        });
    } else {
        console.log('Email form not found');
    }

    if (refreshMessagesBtn) {
        refreshMessagesBtn.addEventListener('click', loadMessages);
    }

    // Load current settings
    loadEmailSettings();
}

async function loadEmailSettings() {
    try {
        const response = await fetch(API_BASE + '/email-settings');
        const settings = await response.json();

        if (settings.smtpUser) {
            document.getElementById('smtp-user').value = settings.smtpUser;
        }
        if (settings.recipientEmail) {
            document.getElementById('recipient-email').value = settings.recipientEmail;
        }
        if (settings.smtpService) {
            document.getElementById('smtp-service').value = settings.smtpService;
        }

        checkEmailStatus();
    } catch (error) {
        console.log('No email settings found');
    }
}

async function checkEmailStatus() {
    const statusIcon = document.getElementById('email-status-icon');
    const statusText = document.getElementById('email-status-text');

    if (!statusIcon || !statusText) return;

    try {
        const response = await fetch(API_BASE + '/email-settings');
        const settings = await response.json();

        if (settings.configured) {
            statusIcon.className = 'fas fa-check-circle text-green-500';
            statusText.textContent = 'Email is configured! Messages will be sent to ' + settings.recipientEmail;
            statusText.className = 'text-green-400';
        } else {
            statusIcon.className = 'fas fa-exclamation-circle text-yellow-500';
            statusText.textContent = 'Email not configured. Messages will be saved locally until configured.';
            statusText.className = 'text-yellow-400';
        }
    } catch (error) {
        statusIcon.className = 'fas fa-times-circle text-red-500';
        statusText.textContent = 'Could not check email status';
        statusText.className = 'text-red-400';
    }
}

/* ========================================
   Messages
======================================== */
async function loadMessages() {
    const messagesList = document.getElementById('messages-list');
    if (!messagesList) return;

    messagesList.innerHTML = '<p class="text-gray-500 text-center py-8"><i class="fas fa-spinner fa-spin mr-2"></i>Loading messages...</p>';

    try {
        const response = await fetch(API_BASE + '/messages');
        const messages = await response.json();

        if (messages.length === 0) {
            messagesList.innerHTML = '<p class="text-gray-500 text-center py-8"><i class="fas fa-inbox mr-2"></i>No messages yet</p>';
            return;
        }

        messagesList.innerHTML = messages.map(function(msg) {
            const date = new Date(msg.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });

            return '<div class="bg-syn-black rounded-xl p-6 border border-syn-gray hover:border-syn-orange/30 transition-all">' +
                '<div class="flex items-start justify-between mb-4">' +
                    '<div>' +
                        '<h4 class="font-bold text-lg">' + msg.name + '</h4>' +
                        '<a href="mailto:' + msg.email + '" class="text-syn-orange text-sm hover:underline">' + msg.email + '</a>' +
                    '</div>' +
                    '<span class="text-gray-500 text-sm">' + date + '</span>' +
                '</div>' +
                (msg.service ? '<p class="text-gray-400 text-sm mb-2"><i class="fas fa-tag mr-1"></i>Service: ' + msg.service + '</p>' : '') +
                '<div class="bg-syn-gray/50 rounded-lg p-4 mt-4">' +
                    '<p class="text-gray-300 whitespace-pre-wrap">' + msg.message + '</p>' +
                '</div>' +
                '<div class="mt-4 flex gap-2">' +
                    '<a href="mailto:' + msg.email + '" class="px-4 py-2 bg-syn-orange rounded-lg text-sm hover:bg-syn-orange/80 transition-all">' +
                        '<i class="fas fa-reply mr-1"></i>Reply' +
                    '</a>' +
                '</div>' +
            '</div>';
        }).join('');
    } catch (error) {
        console.error('Error loading messages:', error);
        messagesList.innerHTML = '<p class="text-red-400 text-center py-8"><i class="fas fa-exclamation-circle mr-2"></i>Failed to load messages</p>';
    }
}

/* ========================================
   Profile Photo Upload
======================================== */
function initProfileUpload() {
    const profileUploadZone = document.getElementById('profile-upload-zone');
    const profileFileInput = document.getElementById('profile-file-input');
    const currentProfilePhoto = document.getElementById('current-profile-photo');
    const profilePlaceholderIcon = document.getElementById('profile-placeholder-icon');
    const profilePhotoForm = document.getElementById('profile-photo-form');

    if (!profileUploadZone || !profileFileInput) return;

    // Click to upload
    profileUploadZone.addEventListener('click', function() {
        profileFileInput.click();
    });

    // File input change
    profileFileInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = function(e) {
                currentProfilePhoto.src = e.target.result;
                currentProfilePhoto.classList.remove('hidden');
                profilePlaceholderIcon.classList.add('hidden');
            };
            reader.readAsDataURL(file);
        }
    });

    // Drag and drop
    profileUploadZone.addEventListener('dragover', function(e) {
        e.preventDefault();
        profileUploadZone.classList.add('border-syn-red', 'bg-syn-orange/10');
    });

    profileUploadZone.addEventListener('dragleave', function(e) {
        e.preventDefault();
        profileUploadZone.classList.remove('border-syn-red', 'bg-syn-orange/10');
    });

    profileUploadZone.addEventListener('drop', function(e) {
        e.preventDefault();
        profileUploadZone.classList.remove('border-syn-red', 'bg-syn-orange/10');

        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(file);
            profileFileInput.files = dataTransfer.files;

            const reader = new FileReader();
            reader.onload = function(e) {
                currentProfilePhoto.src = e.target.result;
                currentProfilePhoto.classList.remove('hidden');
                profilePlaceholderIcon.classList.add('hidden');
            };
            reader.readAsDataURL(file);
        }
    });

    // Profile photo form submit
    if (profilePhotoForm) {
        profilePhotoForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            const formData = new FormData(profilePhotoForm);

            try {
                const response = await fetch(API_BASE + '/settings/profile', {
                    method: 'POST',
                    body: formData
                });

                if (response.ok) {
                    showSocialMessage('Profile saved successfully!', 'success');
                } else {
                    showSocialMessage('Failed to save profile', 'error');
                }
            } catch (error) {
                // Save to localStorage as fallback
                const settings = JSON.parse(localStorage.getItem('synparagon_settings') || '{}');
                settings.ownerName = document.getElementById('owner-name').value;
                settings.ownerTitle = document.getElementById('owner-title').value;

                // Save photo as base64
                if (currentProfilePhoto.src && !currentProfilePhoto.src.includes('data:image/svg')) {
                    settings.profilePhoto = currentProfilePhoto.src;
                }

                localStorage.setItem('synparagon_settings', JSON.stringify(settings));
                showSocialMessage('Profile saved locally!', 'success');
            }
        });
    }
}

/* ========================================
   Social Media Form
======================================== */
function initSocialMediaForm() {
    const socialForm = document.getElementById('social-media-form');

    if (!socialForm) return;

    socialForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const socialData = {
            facebook: document.getElementById('social-facebook').value,
            instagram: document.getElementById('social-instagram').value,
            whatsapp: document.getElementById('social-whatsapp').value,
            email: document.getElementById('contact-email').value,
            phone: document.getElementById('contact-phone').value
        };

        try {
            const response = await fetch(API_BASE + '/settings/social', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(socialData)
            });

            if (response.ok) {
                showSocialMessage('Social links saved successfully!', 'success');
            } else {
                throw new Error('Server error');
            }
        } catch (error) {
            // Save to localStorage as fallback
            const settings = JSON.parse(localStorage.getItem('synparagon_settings') || '{}');
            settings.social = socialData;
            localStorage.setItem('synparagon_settings', JSON.stringify(settings));
            showSocialMessage('Social links saved locally!', 'success');
        }
    });
}

function showSocialMessage(text, type) {
    const msgArea = document.getElementById('social-message-area');
    if (!msgArea) return;

    const existingMessage = msgArea.querySelector('.message');
    if (existingMessage) {
        existingMessage.remove();
    }

    const message = document.createElement('div');
    message.className = 'message message-' + type;
    message.innerHTML = '<i class="fas fa-' + (type === 'success' ? 'check-circle' : 'exclamation-circle') + ' mr-2"></i>' + text;

    msgArea.appendChild(message);

    setTimeout(function() {
        message.remove();
    }, 5000);
}

/* ========================================
   Load Settings
======================================== */
function loadSettings() {
    // Try to load from server first, then fallback to localStorage
    fetch(API_BASE + '/settings')
        .then(function(response) {
            if (response.ok) {
                return response.json();
            }
            throw new Error('Server not available');
        })
        .then(function(settings) {
            applySettings(settings);
        })
        .catch(function() {
            // Load from localStorage
            const settings = JSON.parse(localStorage.getItem('synparagon_settings') || '{}');
            applySettings(settings);
        });

    // Initialize social media form after DOM is ready
    initSocialMediaForm();
}

function applySettings(settings) {
    if (!settings) return;

    // Profile
    if (settings.ownerName) {
        const nameInput = document.getElementById('owner-name');
        if (nameInput) nameInput.value = settings.ownerName;
    }

    if (settings.ownerTitle) {
        const titleInput = document.getElementById('owner-title');
        if (titleInput) titleInput.value = settings.ownerTitle;
    }

    if (settings.profilePhoto) {
        const photoEl = document.getElementById('current-profile-photo');
        const iconEl = document.getElementById('profile-placeholder-icon');
        if (photoEl && iconEl) {
            photoEl.src = settings.profilePhoto;
            photoEl.classList.remove('hidden');
            iconEl.classList.add('hidden');
        }
    }

    // Social Media
    if (settings.social) {
        if (settings.social.facebook) {
            const fbInput = document.getElementById('social-facebook');
            if (fbInput) fbInput.value = settings.social.facebook;
        }
        if (settings.social.instagram) {
            const igInput = document.getElementById('social-instagram');
            if (igInput) igInput.value = settings.social.instagram;
        }
        if (settings.social.whatsapp) {
            const waInput = document.getElementById('social-whatsapp');
            if (waInput) waInput.value = settings.social.whatsapp;
        }
        if (settings.social.email) {
            const emailInput = document.getElementById('contact-email');
            if (emailInput) emailInput.value = settings.social.email;
        }
        if (settings.social.phone) {
            const phoneInput = document.getElementById('contact-phone');
            if (phoneInput) phoneInput.value = settings.social.phone;
        }
    }
}

/* ========================================
   Upload Zone (Multiple Files Support)
======================================== */
let selectedFiles = [];

function initUploadZone() {
    const imagePreviews = document.getElementById('image-previews');
    const fileCount = document.getElementById('file-count');

    // Click to upload
    uploadZone.addEventListener('click', function() {
        fileInput.click();
    });

    // File input change - handle multiple files
    fileInput.addEventListener('change', function(e) {
        handleMultipleFiles(e.target.files);
    });

    // Drag and drop
    uploadZone.addEventListener('dragover', function(e) {
        e.preventDefault();
        uploadZone.classList.add('dragover');
    });

    uploadZone.addEventListener('dragleave', function(e) {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
    });

    uploadZone.addEventListener('drop', function(e) {
        e.preventDefault();
        uploadZone.classList.remove('dragover');

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            // Create a new FileList-like object for the input
            const dataTransfer = new DataTransfer();
            for (let i = 0; i < files.length; i++) {
                if (files[i].type.startsWith('image/')) {
                    dataTransfer.items.add(files[i]);
                }
            }
            fileInput.files = dataTransfer.files;
            handleMultipleFiles(dataTransfer.files);
        }
    });
}

function handleMultipleFiles(files) {
    if (!files || files.length === 0) return;

    const imagePreviews = document.getElementById('image-previews');
    const fileCount = document.getElementById('file-count');

    selectedFiles = [];
    imagePreviews.innerHTML = '';

    let validCount = 0;

    for (let i = 0; i < files.length; i++) {
        const file = files[i];

        if (!file.type.startsWith('image/')) {
            continue;
        }

        validCount++;
        selectedFiles.push(file);

        // Create preview
        const reader = new FileReader();
        reader.onload = function(e) {
            const previewDiv = document.createElement('div');
            previewDiv.className = 'relative group';
            previewDiv.innerHTML = '<img src="' + e.target.result + '" class="w-full h-24 object-cover rounded-lg border border-syn-gray">' +
                '<div class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">' +
                    '<span class="text-xs text-white">' + file.name.substring(0, 15) + (file.name.length > 15 ? '...' : '') + '</span>' +
                '</div>';
            imagePreviews.appendChild(previewDiv);
        };
        reader.readAsDataURL(file);
    }

    if (validCount > 0) {
        // Update UI
        uploadPlaceholder.classList.add('hidden');
        uploadPreview.classList.remove('hidden');
        imagePreviews.classList.remove('hidden');
        fileCount.classList.remove('hidden');

        // Update file count
        const countSpan = fileCount.querySelector('span');
        if (countSpan) countSpan.textContent = validCount;

        // Show first image as main preview
        if (files[0] && files[0].type.startsWith('image/')) {
            const firstReader = new FileReader();
            firstReader.onload = function(e) {
                previewImage.src = e.target.result;
                fileName.textContent = validCount + ' image' + (validCount > 1 ? 's' : '') + ' selected';
            };
            firstReader.readAsDataURL(files[0]);
        }
    } else {
        showMessage('Please select image files only', 'error');
    }
}

/* ========================================
   Forms
======================================== */
function initForms() {
    // Upload form
    uploadForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const formData = new FormData(uploadForm);

        // Validate
        if (!fileInput.files || fileInput.files.length === 0) {
            showMessage('Please select at least one image', 'error');
            return;
        }

        const submitBtn = uploadForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;

        try {
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Uploading...';
            submitBtn.disabled = true;

            const response = await fetch(API_BASE + '/portfolio', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error('Upload failed');
            }

            const result = await response.json();

            showMessage('Project uploaded successfully with ' + (result.imageCount || 1) + ' images!', 'success');

            // Reset form and previews
            uploadForm.reset();
            uploadPlaceholder.classList.remove('hidden');
            uploadPreview.classList.add('hidden');

            // Reset multiple file previews
            const imagePreviews = document.getElementById('image-previews');
            const fileCount = document.getElementById('file-count');
            if (imagePreviews) {
                imagePreviews.innerHTML = '';
                imagePreviews.classList.add('hidden');
            }
            if (fileCount) {
                fileCount.classList.add('hidden');
            }
            selectedFiles = [];

            // Reload portfolio
            loadPortfolio();
        } catch (error) {
            console.error('Upload error:', error);
            showMessage('Failed to upload. Make sure the server is running.', 'error');
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });

    // Edit form
    editForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const formData = new FormData(editForm);
        const id = document.getElementById('edit-id').value;

        try {
            const response = await fetch(API_BASE + '/portfolio/' + id, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(Object.fromEntries(formData))
            });

            if (!response.ok) {
                throw new Error('Update failed');
            }

            showMessage('Project updated successfully!', 'success');
            closeEditModal();
            loadPortfolio();
        } catch (error) {
            console.error('Update error:', error);
            showMessage('Failed to update project', 'error');
        }
    });
}

/* ========================================
   Filters
======================================== */
function initFilters() {
    filterBtns.forEach(function(btn) {
        btn.addEventListener('click', function() {
            filterBtns.forEach(function(b) {
                b.classList.remove('active');
                b.classList.remove('border-syn-orange');
                b.classList.remove('text-syn-orange');
                b.classList.add('border-syn-gray');
                b.classList.add('text-gray-400');
            });

            btn.classList.add('active');
            btn.classList.add('border-syn-orange');
            btn.classList.add('text-syn-orange');
            btn.classList.remove('border-syn-gray');
            btn.classList.remove('text-gray-400');

            const filter = btn.getAttribute('data-filter');
            filterPortfolio(filter);
        });
    });
}

function filterPortfolio(category) {
    const items = document.querySelectorAll('.portfolio-admin-item');

    items.forEach(function(item) {
        const itemCategory = item.getAttribute('data-category');

        if (category === 'all' || itemCategory === category) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

/* ========================================
   Modals
======================================== */
function initModals() {
    // Delete modal
    document.getElementById('cancel-delete').addEventListener('click', closeDeleteModal);
    document.getElementById('confirm-delete').addEventListener('click', confirmDelete);

    // Edit modal
    document.getElementById('close-edit').addEventListener('click', closeEditModal);

    // Close on outside click
    deleteModal.addEventListener('click', function(e) {
        if (e.target === deleteModal) {
            closeDeleteModal();
        }
    });

    editModal.addEventListener('click', function(e) {
        if (e.target === editModal) {
            closeEditModal();
        }
    });
}

function openDeleteModal(id) {
    deleteItemId = id;
    deleteModal.classList.remove('hidden');
}

function closeDeleteModal() {
    deleteItemId = null;
    deleteModal.classList.add('hidden');
}

async function confirmDelete() {
    if (!deleteItemId) return;

    try {
        const response = await fetch(API_BASE + '/portfolio/' + deleteItemId, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error('Delete failed');
        }

        showMessage('Project deleted successfully!', 'success');
        closeDeleteModal();
        loadPortfolio();
    } catch (error) {
        console.error('Delete error:', error);
        showMessage('Failed to delete project', 'error');
    }
}

function openEditModal(item) {
    document.getElementById('edit-id').value = item.id;
    document.getElementById('edit-title').value = item.title;
    document.getElementById('edit-category').value = item.category;
    document.getElementById('edit-description').value = item.description || '';
    document.getElementById('edit-link').value = item.link || '';

    editModal.classList.remove('hidden');
}

function closeEditModal() {
    editModal.classList.add('hidden');
    editForm.reset();
}

/* ========================================
   Portfolio CRUD
======================================== */
async function loadPortfolio() {
    try {
        const response = await fetch(API_BASE + '/portfolio');

        if (!response.ok) {
            throw new Error('Failed to load portfolio');
        }

        portfolioItems = await response.json();
        renderPortfolio();
        updateCounts();
    } catch (error) {
        console.error('Load error:', error);
        // Show empty state if server is not running
        portfolioGrid.innerHTML = '<div class="empty-state col-span-2 text-center py-16">' +
            '<i class="fas fa-server text-6xl text-gray-600 mb-4"></i>' +
            '<p class="text-gray-500 text-lg">Server not connected</p>' +
            '<p class="text-gray-600 text-sm mt-2">Run <code class="text-syn-orange">npm start</code> to start the server</p>' +
            '</div>';
    }
}

function renderPortfolio() {
    if (portfolioItems.length === 0) {
        portfolioGrid.innerHTML = '<div class="empty-state col-span-2 text-center py-16">' +
            '<i class="fas fa-folder-open text-6xl text-gray-600 mb-4"></i>' +
            '<p class="text-gray-500 text-lg">No projects yet</p>' +
            '<p class="text-gray-600 text-sm mt-2">Upload your first project to get started</p>' +
            '</div>';
        return;
    }

    portfolioGrid.innerHTML = portfolioItems.map(function(item) {
        return createPortfolioCard(item);
    }).join('');

    // Attach event listeners
    document.querySelectorAll('.edit-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            const id = btn.getAttribute('data-id');
            const item = portfolioItems.find(function(p) { return p.id === id; });
            if (item) openEditModal(item);
        });
    });

    document.querySelectorAll('.delete-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            const id = btn.getAttribute('data-id');
            openDeleteModal(id);
        });
    });
}

function createPortfolioCard(item) {
    const categoryColors = {
        'web': 'syn-orange',
        'branding': 'syn-red',
        'graphic': 'purple-500',
        'product': 'blue-500'
    };

    const categoryLabels = {
        'web': 'Software Development',
        'branding': 'Branding/Visual Identity',
        'graphic': 'Graphic Design',
        'product': 'Digital Product Design'
    };

    const color = categoryColors[item.category] || 'syn-orange';
    const label = categoryLabels[item.category] || item.category;
    const imageCount = item.imageCount || (item.images ? item.images.length : 1);

    return '<div class="portfolio-admin-item bg-syn-black rounded-2xl overflow-hidden border border-syn-gray hover:border-syn-orange/30 transition-all" data-category="' + item.category + '">' +
        '<div class="relative">' +
            '<img src="' + item.image + '" alt="' + item.title + '" class="w-full h-48 object-cover">' +
            '<div class="absolute top-3 left-3">' +
                '<span class="px-3 py-1 bg-' + color + '/20 text-' + color + ' text-xs rounded-full">' + label + '</span>' +
            '</div>' +
            (imageCount > 1 ? '<div class="absolute top-3 right-3"><span class="px-2 py-1 bg-white/90 text-gray-800 text-xs rounded-full font-medium"><i class="fas fa-images mr-1"></i>' + imageCount + '</span></div>' : '') +
        '</div>' +
        '<div class="p-5">' +
            '<h4 class="font-bold text-lg mb-2">' + item.title + '</h4>' +
            '<p class="text-gray-400 text-sm mb-4 line-clamp-2">' + (item.description || 'No description') + '</p>' +
            '<div class="flex gap-2">' +
                '<button class="edit-btn flex-1 px-4 py-2 bg-syn-gray rounded-lg hover:bg-syn-gray/70 transition-all text-sm" data-id="' + item.id + '">' +
                    '<i class="fas fa-edit mr-1"></i> Edit' +
                '</button>' +
                '<button class="delete-btn px-4 py-2 bg-syn-red/20 text-syn-red rounded-lg hover:bg-syn-red/30 transition-all text-sm" data-id="' + item.id + '">' +
                    '<i class="fas fa-trash-alt"></i>' +
                '</button>' +
            '</div>' +
        '</div>' +
    '</div>';
}

function updateCounts() {
    const total = portfolioItems.length;
    const web = portfolioItems.filter(function(item) { return item.category === 'web'; }).length;
    const branding = portfolioItems.filter(function(item) { return item.category === 'branding'; }).length;
    const graphic = portfolioItems.filter(function(item) { return item.category === 'graphic'; }).length;

    animateCount('total-count', total);
    animateCount('web-count', web);
    animateCount('branding-count', branding);
    animateCount('graphic-count', graphic);
}

function animateCount(elementId, target) {
    const element = document.getElementById(elementId);
    if (!element) return;

    let current = 0;
    const duration = 1000;
    const step = target / (duration / 16);

    function update() {
        current += step;
        if (current < target) {
            element.textContent = Math.floor(current);
            requestAnimationFrame(update);
        } else {
            element.textContent = target;
        }
    }

    update();
}

/* ========================================
   Messages
======================================== */
function showMessage(text, type) {
    const existingMessage = messageArea.querySelector('.message');
    if (existingMessage) {
        existingMessage.remove();
    }

    const message = document.createElement('div');
    message.className = 'message message-' + type;
    message.innerHTML = '<i class="fas fa-' + (type === 'success' ? 'check-circle' : 'exclamation-circle') + ' mr-2"></i>' + text;

    messageArea.appendChild(message);

    setTimeout(function() {
        message.remove();
    }, 5000);
}

/* ========================================
   Utilities
======================================== */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}
