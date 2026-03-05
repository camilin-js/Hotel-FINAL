document.addEventListener('DOMContentLoaded', () => {
    // === ELEMENTOS DEL DOM ===
    const dateElement = document.getElementById('current-date');
    const menuToggle = document.querySelector('.menu-toggle');
    const sidebar = document.querySelector('.sidebar');
    const filterChips = document.querySelectorAll('.chip');
    const actionButtons = document.querySelectorAll('.btn-action');
    const registerBtn = document.querySelector('.btn-register');
    const searchInput = document.querySelector('.search-box input');

    // === INICIALIZACIÓN ===

    // Actualizar fecha actual
    if (dateElement) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const today = new Date();
        dateElement.textContent = today.toLocaleDateString('es-ES', options);
    }

    // Crear Contenedor de Toasts si no existe
    if (!document.querySelector('.toast-container')) {
        const container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    // === FUNCIONES DE UI ===

    function showToast(message, type = 'success') {
        const container = document.querySelector('.toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        const icon = type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-times-circle' : 'fa-info-circle');

        toast.innerHTML = `
            <i class="fas ${icon}"></i>
            <span>${message}</span>
        `;

        container.appendChild(toast);

        setTimeout(() => toast.classList.add('show'), 10);

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // === EVENT LISTENERS ===

    // Toggle Sidebar
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            if (window.innerWidth <= 768) {
                sidebar.classList.toggle('active');
            } else {
                sidebar.classList.toggle('collapsed');
            }
        });
    }

    // Búsqueda Rápida Automática
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const cards = document.querySelectorAll('.restaurant-card');

            cards.forEach(card => {
                const title = card.querySelector('.restaurant-title').textContent.toLowerCase();
                const location = card.querySelector('.location span').textContent.toLowerCase();
                const description = card.querySelector('.description').textContent.toLowerCase();

                if (title.includes(searchTerm) || location.includes(searchTerm) || description.includes(searchTerm)) {
                    card.style.display = '';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    }

    // Filtros por Categoría
    filterChips.forEach(chip => {
        chip.addEventListener('click', () => {
            filterChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            showToast(`Filtrando por: ${chip.textContent}`, 'info');
        });
    });

    // Botones de Acción en las Tarjetas
    actionButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const card = e.target.closest('.restaurant-card');
            const title = card.querySelector('.restaurant-title').textContent;

            if (btn.classList.contains('view')) {
                showToast(`Abriendo vista de detalles: ${title}`, 'info');
            } else if (btn.classList.contains('edit')) {
                showToast(`Editando información de: ${title}`, 'info');
            } else if (btn.classList.contains('disable')) {
                if (confirm(`¿Estás seguro de que deseas dar de baja el restaurante "${title}"?`)) {
                    const statusBadge = card.querySelector('.status-badge');
                    statusBadge.className = 'status-badge inactive';
                    statusBadge.textContent = 'Inactivo';
                    showToast(`El restaurante "${title}" ha sido desactivado`, 'success');
                }
            }
        });
    });

    // Botón de Registrar
    if (registerBtn) {
        registerBtn.addEventListener('click', () => {
            showToast("Abriendo formulario de registro de restaurante...", "info");
        });
    }
});
