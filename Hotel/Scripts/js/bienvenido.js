document.addEventListener('DOMContentLoaded', () => {

    window.abrirModalTerminos = function () {
        const modal = document.getElementById('modal-terminos');
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    };

    window.cerrarModalTerminos = function () {
        const modal = document.getElementById('modal-terminos');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    };

    window.addEventListener('pageshow', (event) => {
        // Limpiar btn-loading cada vez que la página se muestra
        const loginBtn = document.querySelector('.btn-nav-login');
        if (loginBtn && loginBtn.classList.contains('btn-loading')) {
            loginBtn.classList.remove('btn-loading');
        }
    });


    // 1. Inicializar Iconos de Lucide
    lucide.createIcons();

    // 2. Control dinámico del Navbar al hacer Scroll
    const nav = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            nav.style.padding = "0.6rem 0";
            nav.style.background = "rgba(255, 255, 255, 0.98)";
            nav.style.boxShadow = "0 10px 30px rgba(0,0,0,0.1)";
        } else {
            nav.style.padding = "1rem 0";
            nav.style.background = "rgba(255, 255, 255, 0.8)";
            nav.style.boxShadow = "none";
        }
    });

    // 3. Lógica de la Ruleta Interactiva
    const cards = document.querySelectorAll('.card-3d');
    const btnReservaPrincipal = document.querySelector('.btn-main.btn-primary');

    cards.forEach(card => {
        card.addEventListener('click', function () {
            // Feedback visual de selección
            cards.forEach(c => c.style.borderColor = "var(--border)");
            this.style.borderColor = "var(--primary)";

            // Actualizar botón principal para guiar al usuario
            const roomTag = this.querySelector('.card-tag').textContent;
            if (btnReservaPrincipal) {
                btnReservaPrincipal.innerHTML = `Reservar ${roomTag} <i data-lucide="arrow-right" size="18"></i>`;
                lucide.createIcons();
            }
        });
    });


    // 4. Efecto de carga en el Login
    const loginBtn = document.querySelector('.btn-nav-login');
    if (loginBtn) {
        loginBtn.addEventListener('click', function(e) {
            this.classList.add('btn-loading');
            // La redirección ocurre por el href natural del link
        });
    }
});