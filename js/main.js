/* ========================================
   SynParagon Portfolio - Main JavaScript
======================================== */

// Global portfolio data storage
let portfolioData = [];

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize all modules
    initPreloader();
    initCustomCursor();
    initNavigation();
    initScrollAnimations();
    initCounters();
    initSkillBars();
    initPortfolioFilter();
    initContactForm();
    initSmoothScroll();
    initParallax();
    initTypewriter();
    loadSiteSettings();
    initGallery();
});

/* ========================================
   Load Site Settings (Profile & Social Media)
======================================== */
function loadSiteSettings() {
    console.log('Loading site settings...');
    // Try to load from server first
    fetch('/api/settings')
        .then(function(response) {
            console.log('Settings response:', response.status);
            if (response.ok) {
                return response.json();
            }
            throw new Error('Server not available');
        })
        .then(function(settings) {
            console.log('Settings loaded:', settings);
            applySiteSettings(settings);
        })
        .catch(function(error) {
            console.log('Settings API error, trying fallback:', error);
            // Fallback: try loading settings.json directly (for static hosting)
            fetch('/data/settings.json')
                .then(function(response) {
                    if (response.ok) return response.json();
                    throw new Error('No settings file');
                })
                .then(function(settings) {
                    console.log('Settings loaded from static file:', settings);
                    applySiteSettings(settings);
                })
                .catch(function() {
                    console.log('Using localStorage fallback');
                    // Final fallback: localStorage
                    const settings = JSON.parse(localStorage.getItem('synparagon_settings') || '{}');
                    applySiteSettings(settings);
                });
        });
}

function applySiteSettings(settings) {
    console.log('Applying settings:', settings);
    if (!settings) return;

    // Apply profile photo
    if (settings.profilePhoto) {
        const profileImg = document.getElementById('profile-photo');
        if (profileImg) {
            profileImg.src = settings.profilePhoto;
            profileImg.alt = settings.ownerName || 'SynParagon Founder';
        }
    }

    // Apply owner name and title in about section
    const aboutSection = document.getElementById('about');
    if (aboutSection && settings.ownerName) {
        const nameElements = aboutSection.querySelectorAll('h3');
        nameElements.forEach(function(el) {
            if (el.textContent === 'Your Name Here') {
                el.textContent = settings.ownerName;
            }
        });
    }

    // Apply social media links
    if (settings.social) {
        console.log('Applying social links:', settings.social);

        // Facebook links (including mobile menu)
        const facebookLinks = document.querySelectorAll('#hero-facebook, #contact-facebook, #mobile-facebook');
        console.log('Facebook links found:', facebookLinks.length);
        facebookLinks.forEach(function(link) {
            if (settings.social.facebook) {
                link.href = settings.social.facebook;
                link.target = '_blank';
                console.log('Set facebook link to:', settings.social.facebook);
            }
        });

        // Instagram links (including mobile menu)
        const instagramLinks = document.querySelectorAll('#hero-instagram, #contact-instagram, #mobile-instagram');
        console.log('Instagram links found:', instagramLinks.length);
        instagramLinks.forEach(function(link) {
            if (settings.social.instagram) {
                link.href = settings.social.instagram;
                link.target = '_blank';
                console.log('Set instagram link to:', settings.social.instagram);
            }
        });

        // WhatsApp links (including mobile menu)
        const whatsappLinks = document.querySelectorAll('#hero-whatsapp, #contact-whatsapp, #mobile-whatsapp');
        console.log('WhatsApp links found:', whatsappLinks.length);
        whatsappLinks.forEach(function(link) {
            if (settings.social.whatsapp) {
                // Format WhatsApp link
                let whatsappNumber = settings.social.whatsapp.replace(/[^0-9+]/g, '');
                if (whatsappNumber.startsWith('+')) {
                    whatsappNumber = whatsappNumber.substring(1);
                }
                link.href = 'https://wa.me/' + whatsappNumber;
                link.target = '_blank';
                console.log('Set whatsapp link to:', link.href);
            }
        });

        // Update contact info
        if (settings.social.email) {
            const emailElements = document.querySelectorAll('.text-gray-400');
            emailElements.forEach(function(el) {
                if (el.textContent === 'hello@synparagon.com') {
                    el.textContent = settings.social.email;
                }
            });
        }

        if (settings.social.phone) {
            const phoneElements = document.querySelectorAll('.text-gray-400');
            phoneElements.forEach(function(el) {
                if (el.textContent === '+1 (234) 567-8900') {
                    el.textContent = settings.social.phone;
                }
            });
        }
    }
}

/* ========================================
   Preloader
======================================== */
function initPreloader() {
    const preloader = document.getElementById('preloader');

    window.addEventListener('load', function() {
        setTimeout(function() {
            preloader.classList.add('hidden');
            document.body.style.overflow = 'visible';
        }, 1500);
    });
}

/* ========================================
   Custom Cursor
======================================== */
function initCustomCursor() {
    const cursor = document.getElementById('cursor');
    const follower = document.getElementById('cursor-follower');

    if (!cursor || !follower) return;

    // Check if it's a touch device
    if ('ontouchstart' in window) {
        cursor.style.display = 'none';
        follower.style.display = 'none';
        return;
    }

    let mouseX = 0, mouseY = 0;
    let cursorX = 0, cursorY = 0;
    let followerX = 0, followerY = 0;

    document.addEventListener('mousemove', function(e) {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });

    function animate() {
        // Smooth cursor movement
        cursorX += (mouseX - cursorX) * 0.2;
        cursorY += (mouseY - cursorY) * 0.2;
        followerX += (mouseX - followerX) * 0.1;
        followerY += (mouseY - followerY) * 0.1;

        cursor.style.left = cursorX + 'px';
        cursor.style.top = cursorY + 'px';
        follower.style.left = followerX - 15 + 'px';
        follower.style.top = followerY - 15 + 'px';

        requestAnimationFrame(animate);
    }

    animate();

    // Hover effects
    const hoverElements = document.querySelectorAll('a, button, .portfolio-item, .service-card, .stat-card');

    hoverElements.forEach(function(el) {
        el.addEventListener('mouseenter', function() {
            cursor.classList.add('cursor-hover');
            follower.classList.add('hover');
        });

        el.addEventListener('mouseleave', function() {
            cursor.classList.remove('cursor-hover');
            follower.classList.remove('hover');
        });
    });
}

/* ========================================
   Navigation
======================================== */
function initNavigation() {
    var navbar = document.getElementById('navbar');

    // Scroll effect for navbar only
    // Mobile menu is handled by inline script in index.html
    window.addEventListener('scroll', function() {
        if (window.scrollY > 100) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
        updateActiveNavLink();
    });
}

function updateActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    let current = '';

    sections.forEach(function(section) {
        const sectionTop = section.offsetTop - 200;
        const sectionHeight = section.offsetHeight;

        if (window.scrollY >= sectionTop && window.scrollY < sectionTop + sectionHeight) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(function(link) {
        link.classList.remove('active');
        if (link.getAttribute('href') === '#' + current) {
            link.classList.add('active');
        }
    });
}

/* ========================================
   Scroll Animations
======================================== */
function initScrollAnimations() {
    const animatedElements = document.querySelectorAll('.animate-on-scroll');

    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);

    animatedElements.forEach(function(el) {
        observer.observe(el);
    });
}

/* ========================================
   Counters
======================================== */
function initCounters() {
    const counters = document.querySelectorAll('.count');
    let hasAnimated = false;

    function animateCounters() {
        counters.forEach(function(counter) {
            const target = parseInt(counter.getAttribute('data-target'));
            const duration = 2000;
            const step = target / (duration / 16);
            let current = 0;

            const updateCounter = function() {
                current += step;
                if (current < target) {
                    counter.textContent = Math.floor(current);
                    requestAnimationFrame(updateCounter);
                } else {
                    counter.textContent = target;
                }
            };

            updateCounter();
        });
    }

    // Trigger counter animation when hero section is visible
    const heroSection = document.getElementById('home');

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
            if (entry.isIntersecting && !hasAnimated) {
                animateCounters();
                hasAnimated = true;
            }
        });
    }, { threshold: 0.3 });

    if (heroSection) {
        observer.observe(heroSection);
    }
}

/* ========================================
   Skill Bars
======================================== */
function initSkillBars() {
    const skillBars = document.querySelectorAll('.skill-progress');

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
            if (entry.isIntersecting) {
                const bar = entry.target;
                const width = bar.getAttribute('data-width');
                bar.style.setProperty('--progress-width', width);
                bar.classList.add('animate');
                bar.style.width = width;
            }
        });
    }, { threshold: 0.5 });

    skillBars.forEach(function(bar) {
        observer.observe(bar);
    });
}

/* ========================================
   Portfolio Filter
======================================== */
function initPortfolioFilter() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    const portfolioItems = document.querySelectorAll('.portfolio-item');

    filterBtns.forEach(function(btn) {
        btn.addEventListener('click', function() {
            // Remove active class from all buttons
            filterBtns.forEach(function(b) {
                b.classList.remove('active');
            });

            // Add active class to clicked button
            btn.classList.add('active');

            const filter = btn.getAttribute('data-filter');

            portfolioItems.forEach(function(item) {
                const category = item.getAttribute('data-category');

                if (filter === 'all' || category === filter) {
                    item.classList.remove('hidden');
                    item.classList.add('fade-in');
                    item.classList.remove('fade-out');
                } else {
                    item.classList.add('fade-out');
                    setTimeout(function() {
                        item.classList.add('hidden');
                    }, 300);
                }
            });
        });
    });
}

/* ========================================
   Contact Form
======================================== */
function initContactForm() {
    const form = document.getElementById('contact-form');

    if (!form) return;

    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        // Show loading state
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
        submitBtn.disabled = true;

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok && result.success) {
                // Show success message
                showMessage(result.message || 'Message sent successfully! We\'ll get back to you soon.', 'success');
                // Reset form
                form.reset();
            } else {
                // Show error message
                showMessage(result.error || 'Failed to send message. Please try again.', 'error');
            }
        } catch (error) {
            console.error('Error sending message:', error);
            showMessage('Failed to send message. Please check your connection and try again.', 'error');
        } finally {
            // Reset button
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
}

function showMessage(text, type) {
    const existingMessage = document.querySelector('.message');
    if (existingMessage) {
        existingMessage.remove();
    }

    const message = document.createElement('div');
    message.className = 'message message-' + type;
    message.textContent = text;

    const form = document.getElementById('contact-form');
    form.parentNode.insertBefore(message, form);

    setTimeout(function() {
        message.remove();
    }, 5000);
}

/* ========================================
   Smooth Scroll
======================================== */
function initSmoothScroll() {
    const links = document.querySelectorAll('a[href^="#"]');

    links.forEach(function(link) {
        link.addEventListener('click', function(e) {
            const href = this.getAttribute('href');

            if (href === '#') return;

            e.preventDefault();

            const target = document.querySelector(href);

            if (target) {
                const offsetTop = target.offsetTop - 80;

                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });
            }
        });
    });
}

/* ========================================
   Parallax Effects
======================================== */
function initParallax() {
    const orbs = document.querySelectorAll('.gradient-orb');

    window.addEventListener('mousemove', function(e) {
        const mouseX = e.clientX / window.innerWidth;
        const mouseY = e.clientY / window.innerHeight;

        orbs.forEach(function(orb, index) {
            const speed = (index + 1) * 20;
            const x = (mouseX - 0.5) * speed;
            const y = (mouseY - 0.5) * speed;

            orb.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
        });
    });
}

/* ========================================
   Typewriter Effect (Optional)
======================================== */
function initTypewriter() {
    const typewriterElements = document.querySelectorAll('.typewriter');

    typewriterElements.forEach(function(el) {
        const text = el.getAttribute('data-text');
        let index = 0;

        function type() {
            if (index < text.length) {
                el.textContent += text.charAt(index);
                index++;
                setTimeout(type, 100);
            }
        }

        type();
    });
}

/* ========================================
   Portfolio Dynamic Loading
======================================== */
async function loadPortfolioItems() {
    try {
        const response = await fetch('/api/portfolio');
        const items = await response.json();

        // Store globally for gallery access
        portfolioData = items;

        const grid = document.getElementById('portfolio-grid');

        if (items.length > 0) {
            // Add dynamic items before the existing sample items
            items.forEach(function(item) {
                const html = createPortfolioItem(item);
                grid.insertAdjacentHTML('afterbegin', html);
            });

            // Re-initialize animations for new items
            initScrollAnimations();
            initPortfolioFilter();

            // Initialize click events for gallery
            initPortfolioClicks();
        }
    } catch (error) {
        console.log('Portfolio items will be loaded from admin panel');
    }
}

function initPortfolioClicks() {
    const portfolioItems = document.querySelectorAll('.portfolio-item[data-id]');

    portfolioItems.forEach(function(item) {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            const id = item.getAttribute('data-id');
            const project = portfolioData.find(function(p) { return p.id === id; });

            if (project) {
                openGallery(project);
            }
        });
    });
}

function createPortfolioItem(item) {
    const imageCount = item.imageCount || (item.images ? item.images.length : 1);
    const imageCountBadge = imageCount > 1
        ? '<div class="absolute top-4 left-4 px-2 py-1 bg-white/90 text-gray-800 text-xs rounded-full font-medium z-10"><i class="fas fa-images mr-1"></i>' + imageCount + '</div>'
        : '';

    return '<div class="portfolio-item animate-on-scroll cursor-pointer" data-category="' + item.category + '" data-id="' + item.id + '">' +
        '<div class="group relative bg-syn-gray rounded-2xl overflow-hidden">' +
            imageCountBadge +
            '<img src="' + item.image + '" alt="' + item.title + '" class="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-500">' +
            '<div class="absolute inset-0 bg-gradient-to-t from-syn-black via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">' +
                '<div class="absolute bottom-0 left-0 right-0 p-6">' +
                    '<span class="text-syn-orange text-sm font-medium">' + getCategoryLabel(item.category) + '</span>' +
                    '<h4 class="text-xl font-bold mt-2">' + item.title + '</h4>' +
                    '<p class="text-gray-400 text-sm mt-1">' + (item.description || '') + '</p>' +
                    (imageCount > 1 ? '<p class="text-syn-orange text-xs mt-2"><i class="fas fa-hand-pointer mr-1"></i>Click to view ' + imageCount + ' images</p>' : '') +
                '</div>' +
            '</div>' +
            '<div class="absolute top-4 right-4 w-10 h-10 bg-syn-orange rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transform translate-y-4 group-hover:translate-y-0 transition-all duration-300">' +
                '<i class="fas fa-expand text-white"></i>' +
            '</div>' +
        '</div>' +
    '</div>';
}

function getCategoryLabel(category) {
    const labels = {
        'web': 'Software Development',
        'branding': 'Branding/Visual Identity',
        'graphic': 'Graphic Design',
        'product': 'Digital Product Design'
    };
    return labels[category] || category;
}

// Load portfolio items on page load
document.addEventListener('DOMContentLoaded', function() {
    loadPortfolioItems();
});

/* ========================================
   Portfolio Gallery
======================================== */
let currentGalleryImages = [];
let currentImageIndex = 0;

function initGallery() {
    const modal = document.getElementById('gallery-modal');
    const closeBtn = document.getElementById('close-gallery');
    const prevBtn = document.getElementById('gallery-prev');
    const nextBtn = document.getElementById('gallery-next');

    if (!modal) return;

    // Close button
    if (closeBtn) {
        closeBtn.addEventListener('click', closeGallery);
    }

    // Click outside to close
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeGallery();
        }
    });

    // Navigation buttons
    if (prevBtn) {
        prevBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            navigateGallery(-1);
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            navigateGallery(1);
        });
    }

    // Keyboard navigation
    document.addEventListener('keydown', function(e) {
        if (!modal.classList.contains('hidden')) {
            if (e.key === 'Escape') {
                closeGallery();
            } else if (e.key === 'ArrowLeft') {
                navigateGallery(-1);
            } else if (e.key === 'ArrowRight') {
                navigateGallery(1);
            }
        }
    });
}

function openGallery(project) {
    const modal = document.getElementById('gallery-modal');
    const titleEl = document.getElementById('gallery-title');
    const categoryEl = document.getElementById('gallery-category');
    const descriptionEl = document.getElementById('gallery-description');
    const linkEl = document.getElementById('gallery-link');

    if (!modal) return;

    // Set project info
    titleEl.textContent = project.title || 'Untitled';
    categoryEl.textContent = getCategoryLabel(project.category);
    descriptionEl.textContent = project.description || '';

    // Set project link
    if (project.link && project.link !== '#') {
        linkEl.href = project.link;
        linkEl.style.display = 'inline-flex';
    } else {
        linkEl.style.display = 'none';
    }

    // Get images array
    currentGalleryImages = project.images || [project.image];
    currentImageIndex = 0;

    // Render thumbnails
    renderGalleryThumbnails();

    // Show first image
    updateGalleryImage();

    // Show modal
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
}

function closeGallery() {
    const modal = document.getElementById('gallery-modal');

    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        document.body.style.overflow = '';
    }

    currentGalleryImages = [];
    currentImageIndex = 0;
}

function navigateGallery(direction) {
    if (currentGalleryImages.length <= 1) return;

    currentImageIndex += direction;

    // Wrap around
    if (currentImageIndex < 0) {
        currentImageIndex = currentGalleryImages.length - 1;
    } else if (currentImageIndex >= currentGalleryImages.length) {
        currentImageIndex = 0;
    }

    updateGalleryImage();
    updateThumbnailSelection();
}

function updateGalleryImage() {
    const mainImage = document.getElementById('gallery-main-image');
    const counter = document.getElementById('gallery-counter');

    if (mainImage && currentGalleryImages[currentImageIndex]) {
        mainImage.src = currentGalleryImages[currentImageIndex];
    }

    if (counter) {
        counter.textContent = (currentImageIndex + 1) + ' / ' + currentGalleryImages.length;
    }

    // Update navigation visibility
    const prevBtn = document.getElementById('gallery-prev');
    const nextBtn = document.getElementById('gallery-next');

    if (prevBtn && nextBtn) {
        if (currentGalleryImages.length <= 1) {
            prevBtn.style.opacity = '0.3';
            nextBtn.style.opacity = '0.3';
        } else {
            prevBtn.style.opacity = '1';
            nextBtn.style.opacity = '1';
        }
    }
}

function renderGalleryThumbnails() {
    const container = document.getElementById('gallery-thumbnails');

    if (!container) return;

    container.innerHTML = '';

    currentGalleryImages.forEach(function(image, index) {
        const thumb = document.createElement('div');
        thumb.className = 'gallery-thumbnail w-16 h-16 md:w-20 md:h-20 rounded-lg overflow-hidden cursor-pointer border-2 flex-shrink-0 transition-all duration-200 ' +
            (index === 0 ? 'border-syn-orange' : 'border-transparent hover:border-syn-orange/50');
        thumb.setAttribute('data-index', index);
        thumb.innerHTML = '<img src="' + image + '" alt="Thumbnail ' + (index + 1) + '" class="w-full h-full object-cover">';

        thumb.addEventListener('click', function() {
            currentImageIndex = index;
            updateGalleryImage();
            updateThumbnailSelection();
        });

        container.appendChild(thumb);
    });
}

function updateThumbnailSelection() {
    const thumbnails = document.querySelectorAll('.gallery-thumbnail');

    thumbnails.forEach(function(thumb, index) {
        if (index === currentImageIndex) {
            thumb.classList.remove('border-transparent', 'hover:border-syn-orange/50');
            thumb.classList.add('border-syn-orange');
        } else {
            thumb.classList.remove('border-syn-orange');
            thumb.classList.add('border-transparent', 'hover:border-syn-orange/50');
        }
    });
}

/* ========================================
   Magnetic Button Effect
======================================== */
function initMagneticButtons() {
    const buttons = document.querySelectorAll('.magnetic-btn');

    buttons.forEach(function(btn) {
        btn.addEventListener('mousemove', function(e) {
            const rect = btn.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;

            btn.style.transform = 'translate(' + (x * 0.3) + 'px, ' + (y * 0.3) + 'px)';
        });

        btn.addEventListener('mouseleave', function() {
            btn.style.transform = 'translate(0, 0)';
        });
    });
}

/* ========================================
   Intersection Observer Utilities
======================================== */
function createObserver(callback, options) {
    const defaultOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };

    return new IntersectionObserver(callback, { ...defaultOptions, ...options });
}

/* ========================================
   Animation Utilities
======================================== */
function animateElement(element, animationClass, delay) {
    if (delay === undefined) delay = 0;

    setTimeout(function() {
        element.classList.add(animationClass);
    }, delay);
}

function fadeIn(element, duration) {
    if (duration === undefined) duration = 500;

    element.style.opacity = 0;
    element.style.display = 'block';

    let start = null;

    function animate(timestamp) {
        if (!start) start = timestamp;
        const progress = timestamp - start;
        element.style.opacity = Math.min(progress / duration, 1);

        if (progress < duration) {
            requestAnimationFrame(animate);
        }
    }

    requestAnimationFrame(animate);
}

function fadeOut(element, duration) {
    if (duration === undefined) duration = 500;

    let start = null;

    function animate(timestamp) {
        if (!start) start = timestamp;
        const progress = timestamp - start;
        element.style.opacity = Math.max(1 - (progress / duration), 0);

        if (progress < duration) {
            requestAnimationFrame(animate);
        } else {
            element.style.display = 'none';
        }
    }

    requestAnimationFrame(animate);
}

/* ========================================
   Debounce Utility
======================================== */
function debounce(func, wait) {
    let timeout;
    return function executedFunction() {
        const context = this;
        const args = arguments;
        clearTimeout(timeout);
        timeout = setTimeout(function() {
            func.apply(context, args);
        }, wait);
    };
}

/* ========================================
   Throttle Utility
======================================== */
function throttle(func, limit) {
    let inThrottle;
    return function executedFunction() {
        const context = this;
        const args = arguments;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(function() {
                inThrottle = false;
            }, limit);
        }
    };
}

// Export utilities for potential module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        debounce: debounce,
        throttle: throttle,
        fadeIn: fadeIn,
        fadeOut: fadeOut
    };
}
