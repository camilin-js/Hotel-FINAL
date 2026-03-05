document.addEventListener('DOMContentLoaded', () => {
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
        card.addEventListener('click', function() {
            const roomName = this.querySelector('.card-name').textContent;
            const roomTag = this.querySelector('.card-tag').textContent;

            // Feedback visual de selección
            cards.forEach(c => c.style.borderColor = "var(--border)");
            this.style.borderColor = "var(--primary)";
            
            // Actualizar botón principal para guiar al usuario
            if(btnReservaPrincipal) {
                btnReservaPrincipal.innerHTML = `Reservar ${roomTag} <i data-lucide="arrow-right" size="18"></i>`;
                lucide.createIcons();
            }

            // Redirección suave después de la animación
            setTimeout(() => {
                const url = `/Home/Registro?room=${encodeURIComponent(roomName)}`;
                window.location.href = url;
            }, 500);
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