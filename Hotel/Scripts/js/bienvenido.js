/**
 * bienvenido.js
 * Controla las animaciones de la Landing Page, el Carrusel Infinito y Navbar HUD.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Inicializar Iconos de Lucide
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    // 2. Configuración del Carrusel Infinito
    initInfiniteCarousel();

    // 3. Manejo del botón de Login con Feedback Visual
    const loginBtn = document.querySelector('.btn-nav-login');
    if (loginBtn) {
        loginBtn.addEventListener('click', function (e) {
            // Añadimos una clase de carga (debe estar definida en tu CSS)
            this.classList.add('btn-loading');
            this.innerHTML = '<span class="spinner"></span> Cargando...';

            // Nota: En ASP.NET la redirección la maneja el href del <a>, 
            // pero esto da un feedback visual antes de que el servidor responda.
        });
    }
});

/**
 * Lógica del Carrusel Infinito para Suites
 */
function initInfiniteCarousel() {
    const track = document.querySelector('.carousel-track');
    if (!track) return;

    // Clonamos los elementos para crear el efecto de bucle infinito sin saltos
    const cards = Array.from(track.children);
    cards.forEach(card => {
        const clone = card.cloneNode(true);
        track.appendChild(clone);
    });

    // Ajustamos la velocidad del carrusel (puedes cambiar los segundos)
    let speed = 0.5; // Píxeles por frame
    let scrollPos = 0;

    function step() {
        scrollPos -= speed;

        // Si el primer set de cartas ya salió de vista, reseteamos posición
        // (Ancho total original / 2)
        const resetThreshold = track.scrollWidth / 2;

        if (Math.abs(scrollPos) >= resetThreshold) {
            scrollPos = 0;
        }

        track.style.transform = `translateX(${scrollPos}px)`;
        requestAnimationFrame(step);
    }

    // Iniciar animación
    requestAnimationFrame(step);

    // Pausar al pasar el mouse (Microinteracción inmersiva)
    track.addEventListener('mouseenter', () => speed = 0);
    track.addEventListener('mouseleave', () => speed = 0.5);
}

/**
 * Efecto Scroll en Navbar (Diseño HUD)
 */
window.addEventListener('scroll', () => {
    const nav = document.getElementById('navbar');
    if (!nav) return;

    if (window.scrollY > 50) {
        nav.style.padding = "0.6rem 0";
        nav.style.background = "rgba(15, 23, 42, 0.9)"; // Color inmersivo oscuro
        nav.style.backdropFilter = "blur(12px)";
        nav.style.boxShadow = "0 10px 30px rgba(0,0,0,0.3)";
        nav.style.borderBottom = "1px solid rgba(11, 95, 165, 0.3)";
    } else {
        nav.style.padding = "1rem 0";
        nav.style.background = "transparent";
        nav.style.boxShadow = "none";
        nav.style.borderBottom = "1px solid transparent";
    }
});