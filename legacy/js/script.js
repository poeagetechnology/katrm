// ============================================
// BUSINESS BENCH CONSTRUCTION - SCRIPT.JS
// ============================================

// Initialize AOS on page load
document.addEventListener('DOMContentLoaded', function() {
    AOS.init({
        duration: 1000,
        easing: 'ease-out-cubic',
        once: true,
        offset: 100
    });

    // Initialize carousel
    initCarousel();
    
    // Initialize back to top button
    initBackToTop();
    
    // Initialize form
    initContactForm();
    
    // Update active navbar link
    updateActiveNavLink();
});

// ============================================
// CAROUSEL - AUTO ROTATE BANNER
// ============================================

let currentSlide = 0;
const slides = document.querySelectorAll('.home-banners');
const totalSlides = slides.length;

function initCarousel() {
    if (totalSlides > 0) {
        showSlide(currentSlide);
        // Auto rotate every 6 seconds
        setInterval(changeSlide, 6000);
    }
}

function showSlide(index) {
    slides.forEach(slide => slide.classList.remove('active'));
    if (slides[index]) {
        slides[index].classList.add('active');
    }
}

function changeSlide(direction = 1) {
    currentSlide = (currentSlide + direction) % totalSlides;
    if (currentSlide < 0) currentSlide = totalSlides - 1;
    showSlide(currentSlide);
}

// ============================================
// BACK TO TOP BUTTON
// ============================================

function initBackToTop() {
    const backToTop = document.querySelector('.back-to-top');
    
    if (!backToTop) return;

    // Show/hide button on scroll
    window.addEventListener('scroll', function() {
        if (window.pageYOffset > 300) {
            backToTop.classList.add('show');
        } else {
            backToTop.classList.remove('show');
        }
    });

    // Scroll to top on click
    backToTop.addEventListener('click', function() {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// ============================================
// CONTACT FORM
// ============================================

function initContactForm() {
    const form = document.getElementById('contactForm');
    
    if (!form) return;

    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Get form values
        const name = form.querySelector('input[placeholder="Your Name"]').value;
        const email = form.querySelector('input[placeholder="Your Email"]').value;
        const subject = form.querySelector('input[placeholder="Subject"]').value;
        const message = form.querySelector('textarea[placeholder="Your Message"]').value;

        // Validate
        if (!name || !email || !subject || !message) {
            alert('Please fill in all fields');
            return;
        }

        // Show success message
        alert('Thank you ' + name + '! We will get back to you soon.');
        
        // Reset form
        form.reset();
    });
}

// ============================================
// NAVBAR ACTIVE LINK TRACKING
// ============================================

function updateActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.navbar-lists');

    function highlightNavLink() {
        sections.forEach(section => {
            const top = section.offsetTop;
            const height = section.offsetHeight;
            const id = section.getAttribute('id');
            
            if (window.scrollY >= top - 200 && window.scrollY < top + height - 200) {
                navLinks.forEach(link => link.classList.remove('active'));
                const activeLink = document.querySelector([href="#"]).closest('.navbar-lists');
                if (activeLink) {
                    activeLink.classList.add('active');
                }
            }
        });
    }

    window.addEventListener('scroll', highlightNavLink);
}

// ============================================
// SMOOTH SCROLL FOR ANCHOR LINKS
// ============================================

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        const href = this.getAttribute('href');
        
        // Skip if href is just "#"
        if (href === '#') return;

        e.preventDefault();
        
        const target = document.querySelector(href);
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// ============================================
// NAVBAR CLOSE ON MOBILE LINK CLICK
// ============================================

const navbarToggler = document.querySelector('.navbar-toggler');
const navbarCollapse = document.querySelector('.navbar-collapse');

if (navbarToggler && navbarCollapse) {
    document.querySelectorAll('.navbar-nav a').forEach(link => {
        link.addEventListener('click', function() {
            // Close navbar if it's open
            if (navbarToggler.offsetParent !== null) {
                navbarToggler.click();
            }
        });
    });
}

// ============================================
// DROPDOWN MENU HANDLING
// ============================================

const dropdownToggles = document.querySelectorAll('.dropdown-toggle');

dropdownToggles.forEach(toggle => {
    toggle.addEventListener('click', function(e) {
        // Allow Bootstrap to handle dropdown
        e.preventDefault();
        this.nextElementSibling.classList.toggle('show');
    });
});

// ============================================
// PARALLAX EFFECT ON BANNER
// ============================================

window.addEventListener('scroll', function() {
    const bannerSection = document.querySelector('.video_banner');
    if (!bannerSection) return;

    const scrollPosition = window.pageYOffset;
    const offset = scrollPosition * 0.5;
    
    if (scrollPosition < window.innerHeight) {
        bannerSection.style.backgroundPosition = center px;
    }
});

// ============================================
// RIPPLE EFFECT ON BUTTONS
// ============================================

const buttons = document.querySelectorAll('.btn');

buttons.forEach(button => {
    button.addEventListener('click', function(e) {
        const rect = this.getBoundingClientRect();
        const ripple = document.createElement('span');
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;

        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        ripple.classList.add('ripple');

        // Remove old ripples
        const ripples = this.querySelectorAll('.ripple');
        ripples.forEach(r => r.remove());

        this.appendChild(ripple);
    });
});

// ============================================
// NAVBAR SCROLL EFFECT
// ============================================

let lastScrollTop = 0;
const navbar = document.querySelector('.section-header');

window.addEventListener('scroll', function() {
    let scrollTop = window.pageYOffset || document.documentElement.scrollTop;

    if (scrollTop > 100) {
        navbar.style.boxShadow = '0 5px 20px rgba(0, 0, 0, 0.15)';
    } else {
        navbar.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.1)';
    }

    lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
});

// ============================================
// SERVICE CARD HOVER EFFECT
// ============================================

const serviceItems = document.querySelectorAll('.service-item');

serviceItems.forEach(item => {
    item.addEventListener('mouseenter', function() {
        this.style.transform = 'scale(1.05)';
    });

    item.addEventListener('mouseleave', function() {
        this.style.transform = 'scale(1)';
    });
});

// ============================================
// MOBILE MENU INDICATOR
// ============================================

window.addEventListener('resize', function() {
    if (window.innerWidth > 768) {
        document.querySelector('.mobile-login')?.style.display = 'none';
        document.querySelector('.hide-mobile')?.style.display = 'block';
    } else {
        document.querySelector('.mobile-login')?.style.display = 'block';
    }
});

console.log('✓ Business Bench Construction Script Loaded');
