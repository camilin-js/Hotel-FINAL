document.addEventListener('DOMContentLoaded', function() {
    initNavbar();
    initDropdowns();
    initCarousel();

    initMobileMenu();
    initLucide();
});

function initLucide() {
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

function initNavbar() {
    const navbar = document.getElementById('main-navbar');
    if (!navbar) return;

    window.addEventListener('scroll', function() {
        if (window.scrollY > 50) {
            navbar.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
        } else {
            navbar.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.05)';
        }
    });
}

function initDropdowns() {
    const dropdownTriggers = [
        { btn: 'btn-perfil', dropdown: 'perfil-dropdown' },
        { btn: 'btn-notificaciones', dropdown: 'notif-dropdown' }
    ];

    dropdownTriggers.forEach(function(trigger) {
        const btn = document.getElementById(trigger.btn);
        const dropdown = document.getElementById(trigger.dropdown);

        if (!btn || !dropdown) return;

        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            closeAllDropdowns();
            dropdown.classList.toggle('show');
        });
    });

    document.addEventListener('click', function(e) {
        if (!e.target.closest('.nav-icon-wrapper')) {
            closeAllDropdowns();
        }
    });

    function closeAllDropdowns() {
        document.querySelectorAll('.dropdown').forEach(function(dropdown) {
            dropdown.classList.remove('show');
        });
    }
}

function initCarousel() {
    const track = document.getElementById('carousel-track');
    const prevBtn = document.getElementById('carousel-prev');
    const nextBtn = document.getElementById('carousel-next');
    const dotsContainer = document.getElementById('carousel-dots');
    const progress = document.getElementById('carousel-progress');

    if (!track) return;

    const slides = track.querySelectorAll('.carousel-slide');
    const totalSlides = slides.length;
    let currentSlide = 0;
    let autoPlayInterval;
    let progressInterval;

    function createDots() {
        if (!dotsContainer) return;
        dotsContainer.innerHTML = '';
        slides.forEach(function(_, index) {
            const dot = document.createElement('button');
            dot.className = 'dot' + (index === 0 ? ' active' : '');
            dot.setAttribute('aria-label', 'Slide ' + (index + 1));
            dot.addEventListener('click', function() {
                goToSlide(index);
            });
            dotsContainer.appendChild(dot);
        });
    }

    function updateDots() {
        if (!dotsContainer) return;
        const dots = dotsContainer.querySelectorAll('.dot');
        dots.forEach(function(dot, index) {
            dot.classList.toggle('active', index === currentSlide);
        });
    }

    function goToSlide(index) {
        currentSlide = index;
        if (currentSlide >= totalSlides) currentSlide = 0;
        if (currentSlide < 0) currentSlide = totalSlides - 1;

        track.style.transform = 'translateX(-' + (currentSlide * 100) + '%)';
        updateDots();
        resetAutoPlay();
        resetProgress();
    }

    function nextSlide() {
        goToSlide(currentSlide + 1);
    }

    function prevSlide() {
        goToSlide(currentSlide - 1);
    }

    function startAutoPlay() {
        autoPlayInterval = setInterval(nextSlide, 5000);
    }

    function resetAutoPlay() {
        clearInterval(autoPlayInterval);
        startAutoPlay();
    }

    function resetProgress() {
        if (!progress) return;
        progress.style.width = '0%';
        clearInterval(progressInterval);
        progressInterval = setInterval(function() {
            const currentWidth = parseFloat(progress.style.width) || 0;
            if (currentWidth >= 100) {
                clearInterval(progressInterval);
            } else {
                progress.style.width = (currentWidth + 2) + '%';
            }
        }, 100);
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', function() {
            prevSlide();
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', function() {
            nextSlide();
        });
    }

    createDots();
    startAutoPlay();
    resetProgress();
}

function initMobileMenu() {
    const hamburger = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobile-menu');

    if (!hamburger || !mobileMenu) return;

    hamburger.addEventListener('click', function() {
        mobileMenu.classList.toggle('show');
    });

    document.addEventListener('click', function(e) {
        if (!hamburger.contains(e.target) && !mobileMenu.contains(e.target)) {
            mobileMenu.classList.remove('show');
        }
    });

    const mobileLinks = mobileMenu.querySelectorAll('.mobile-link');
    mobileLinks.forEach(function(link) {
        link.addEventListener('click', function() {
            mobileMenu.classList.remove('show');
        });
    });
}
