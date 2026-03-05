document.addEventListener('DOMContentLoaded', function() {
    initNavbar();
    initDropdowns();
    initCarousel();
    initChat();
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
        { btn: 'btn-notificaciones', dropdown: 'notif-dropdown' },
        { btn: 'btn-ia', dropdown: 'ia-dropdown' }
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

function initChat() {
    const chatToggle = document.getElementById('chat-toggle');
    const chatPanel = document.getElementById('chat-panel');
    const chatClose = document.getElementById('chat-close');
    const chatInput = document.getElementById('chat-input');
    const chatSend = document.getElementById('chat-send');
    const chatMessages = document.getElementById('chat-messages');

    if (!chatToggle || !chatPanel) return;

    chatToggle.addEventListener('click', function() {
        chatPanel.classList.toggle('show');
    });

    if (chatClose) {
        chatClose.addEventListener('click', function() {
            chatPanel.classList.remove('show');
        });
    }

    function sendMessage() {
        const message = chatInput.value.trim();
        if (!message) return;

        const userMessage = document.createElement('div');
        userMessage.className = 'chat-message user';
        userMessage.innerHTML = `
            <div class="msg-text">${escapeHtml(message)}</div>
            <div class="msg-time">${getCurrentTime()}</div>
        `;
        chatMessages.appendChild(userMessage);

        chatInput.value = '';
        scrollToBottom();

        setTimeout(function() {
            const botResponse = getBotResponse(message);
            const botMessage = document.createElement('div');
            botMessage.className = 'chat-message bot';
            botMessage.innerHTML = `
                <div class="msg-text">${botResponse}</div>
                <div class="msg-time">${getCurrentTime()}</div>
            `;
            chatMessages.appendChild(botMessage);
            scrollToBottom();
        }, 1000);
    }

    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function getCurrentTime() {
        const now = new Date();
        return now.getHours().toString().padStart(2, '0') + ':' + 
               now.getMinutes().toString().padStart(2, '0');
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function getBotResponse(message) {
        const lowerMessage = message.toLowerCase();
        
        if (lowerMessage.includes('habitacion') || lowerMessage.includes('habitación')) {
            return 'Tenemos varias habitaciones disponibles. Desde individuales desde $120 hasta suites presidenciales desde $850. Which one te interesa?';
        } else if (lowerMessage.includes('precio') || lowerMessage.includes('costo')) {
            return 'Nuestros precios van desde $120 (individual) hasta $850 (presidencial) por noche. Includes breakfast!';
        } else if (lowerMessage.includes('reserva') || lowerMessage.includes('reservar')) {
            return 'Para reservar, puedes usar el boton "Ver disponibilidad" en cualquier habitacion o llamar a nuestro numero de atención.';
        } else if (lowerMessage.includes('hola') || lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
            return 'Hola! Soy tu asistente virtual de GrandStay Hotel. Como puedo ayudarte hoy?';
        } else {
            return 'Gracias por tu mensaje. Un agente te atendera en breve. Mientras tanto, puedes ver nuestras habitaciones en la seccion correspondiente.';
        }
    }

    if (chatSend) {
        chatSend.addEventListener('click', sendMessage);
    }

    if (chatInput) {
        chatInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                sendMessage();
            }
        });
    }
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
