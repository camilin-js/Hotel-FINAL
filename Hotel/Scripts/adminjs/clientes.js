document.addEventListener('DOMContentLoaded', () => {
    const clientes = [
        { initials: 'MG', color: '#10B981', nombre: 'María García', email: 'maria.garcia@email.com', telf: '+57 300 123 4567', ciudad: 'Bogotá', res: 8, gasto: '$2,340', registro: '14/3/2024', estado: 'Activo' },
        { initials: 'CM', color: '#F59E0B', nombre: 'Carlos Martínez', email: 'carlos.m@email.com', telf: '+57 310 987 6543', ciudad: 'Medellín', res: 5, gasto: '$1,850', registro: '21/5/2024', estado: 'Activo' },
        { initials: 'AL', color: '#EF4444', nombre: 'Ana López', email: 'ana.lopez@email.com', telf: '+57 320 456 7890', ciudad: 'Cali', res: 12, gasto: '$4,120', registro: '9/1/2024', estado: 'Activo' },
        { initials: 'JP', color: '#8B5CF6', nombre: 'Jorge Pérez', email: 'jorge.perez@email.com', telf: '+57 315 234 5678', ciudad: 'Cartagena', res: 3, gasto: '$680', registro: '31/7/2024', estado: 'Inactivo' },
        { initials: 'LR', color: '#3B82F6', nombre: 'Laura Rodríguez', email: 'laura.r@email.com', telf: '+57 318 765 4321', ciudad: 'Barranquilla', res: 7, gasto: '$1,950', registro: '17/4/2024', estado: 'Activo' },
        { initials: 'DS', color: '#EC4899', nombre: 'Diego Sánchez', email: 'diego.s@email.com', telf: '+57 312 345 6789', ciudad: 'Bogotá', res: 2, gasto: '$420', registro: '4/11/2024', estado: 'Activo' },
        { initials: 'VT', color: '#10B981', nombre: 'Valentina Torres', email: 'valen.t@email.com', telf: '+57 322 876 5432', ciudad: 'Manizales', res: 9, gasto: '$3,200', registro: '19/12/2023', estado: 'Activo' },
        { initials: 'AC', color: '#0B5FA5', nombre: 'Andrés Castro', email: 'andres.c@email.com', telf: '+57 317 654 3210', ciudad: 'Pereira', res: 1, gasto: '$150', registro: '7/1/2025', estado: 'Inactivo' }
    ];

    const tableBody = document.getElementById('clients-body');

    const renderTable = (data) => {
        tableBody.innerHTML = data.map(c => `
            <tr>
                <td>
                    <div class="client-info">
                        <div class="client-initials" style="background: ${c.color}">${c.initials}</div>
                        <strong>${c.nombre}</strong>
                    </div>
                </td>
                <td class="contact-cell">
                    <span>${c.email}</span>
                    <span style="opacity: 0.6">${c.telf}</span>
                </td>
                <td class="city-cell"><i class="fas fa-map-marker-alt"></i> ${c.ciudad}</td>
                <td><span class="res-badge">${c.res}</span></td>
                <td class="amount-cell">${c.gasto}</td>
                <td style="color: #6B7280">${c.registro}</td>
                <td><span class="status-tag ${c.estado.toLowerCase()}">${c.estado}</span></td>
                <td>
                    <div class="action-btns">
                        <div class="btn-tab view"><i class="far fa-eye"></i></div>
                        <div class="btn-tab edit"><i class="fas fa-user-shield"></i></div>
                        <div class="btn-tab delete"><i class="far fa-trash-alt"></i></div>
                    </div>
                </td>
            </tr>
        `).join('');
    };

    renderTable(clientes);

    // Filtros
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');

            const filter = e.target.dataset.filter;
            const filtered = filter === 'todos' ? clientes : clientes.filter(c => c.estado.toLowerCase() === filter);
            renderTable(filtered);
        });
    });

    // === ELEMENTOS DEL DOM ===
    const dateElement = document.getElementById('current-date');
    const menuToggle = document.querySelector('.menu-toggle');
    const sidebar = document.querySelector('.sidebar');
    const filterButtons = document.querySelectorAll('.filter-btn');
    const deleteButtons = document.querySelectorAll('.btn-delete');
    const toggleButtons = document.querySelectorAll('.btn-toggle');
    const viewButtons = document.querySelectorAll('.btn-view');
    const searchInput = document.querySelector('.search-input-wrapper input');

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

    // Crear Modal de Confirmación si no existe
    createConfirmationModal();

    // === FUNCIONES DE UI ===

    function showToast(message, type = 'success') {
        const container = document.querySelector('.toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        const icon = type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-times-circle' : 'fa-exclamation-triangle');

        toast.innerHTML = `
            <i class="fas ${icon}"></i>
            <span>${message}</span>
        `;

        container.appendChild(toast);

        // Trigger reflow para la animación
        setTimeout(() => toast.classList.add('show'), 10);

        // Eliminar después de 3 segundos
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    function createConfirmationModal() {
        if (document.getElementById('delete-modal')) return;

        const modalHtml = `
            <div class="modal-overlay" id="delete-modal">
                <div class="modal-content">
                    <div class="modal-icon">
                        <i class="fas fa-trash-alt"></i>
                    </div>
                    <h3>¿Estás seguro?</h3>
                    <p id="modal-message">Esta acción eliminará al cliente permanentemente de la base de datos y no se puede deshacer.</p>
                    <div class="modal-actions">
                        <button class="modal-btn btn-cancel" id="btn-modal-cancel">Cancelar</button>
                        <button class="modal-btn btn-confirm-delete" id="btn-modal-confirm">Sí, eliminar</button>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        const modal = document.getElementById('delete-modal');
        const btnCancel = document.getElementById('btn-modal-cancel');

        btnCancel.addEventListener('click', () => {
            modal.classList.remove('active');
        });

        // Cerrar al hacer click fuera
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('active');
        });
    }

    function confirmAction(message, onConfirm) {
        const modal = document.getElementById('delete-modal');
        const btnConfirm = document.getElementById('btn-modal-confirm');
        const messageEl = document.getElementById('modal-message');

        messageEl.textContent = message;
        modal.classList.add('active');

        // Clonamos el botón para limpiar eventos anteriores
        const newBtnConfirm = btnConfirm.cloneNode(true);
        btnConfirm.parentNode.replaceChild(newBtnConfirm, btnConfirm);

        newBtnConfirm.addEventListener('click', () => {
            modal.classList.remove('active');
            onConfirm();
        });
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
            const rows = document.querySelectorAll('.clients-table tbody tr');
            let visibleCount = 0;

            rows.forEach(row => {
                const clientName = row.querySelector('.client-name').textContent.toLowerCase();
                const email = row.querySelector('.email').textContent.toLowerCase();
                const city = row.querySelector('.location-cell span').textContent.toLowerCase();

                if (clientName.includes(searchTerm) || email.includes(searchTerm) || city.includes(searchTerm)) {
                    row.style.display = '';
                    visibleCount++;
                } else {
                    row.style.display = 'none';
                }
            });

            const countElement = document.querySelector('.results-count');
            if (countElement) {
                countElement.textContent = `${visibleCount} clientes encontrados`;
            }
        });
    }

    // Filtros
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            showToast(`Filtrando clientes: ${btn.textContent}`, 'info');
        });
    });

    // Eliminar Cliente
    deleteButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const row = e.target.closest('tr');
            const clientName = row.querySelector('.client-name').textContent;

            confirmAction(`¿Estás seguro de que deseas eliminar permanentemente a ${clientName}?`, () => {
                row.style.transform = 'scale(0.95)';
                row.style.opacity = '0';
                row.style.transition = 'all 0.5s ease';

                setTimeout(() => {
                    row.remove();
                    updateClientCount();
                    showToast(`Cliente ${clientName} eliminado correctamente`, 'success');
                }, 500);
            });
        });
    });

    // Cambiar Estado
    toggleButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const row = e.target.closest('tr');
            const badge = row.querySelector('.status-badge');
            const clientName = row.querySelector('.client-name').textContent;
            const icon = btn.querySelector('i');

            if (badge.classList.contains('active')) {
                badge.classList.remove('active');
                badge.classList.add('inactive');
                badge.textContent = 'Inactivo';
                icon.className = 'fas fa-toggle-off';
                showToast(`${clientName} ahora está inactivo`, 'warning');
            } else {
                badge.classList.remove('inactive');
                badge.classList.add('active');
                badge.textContent = 'Activo';
                icon.className = 'fas fa-toggle-on';
                showToast(`${clientName} ha sido activado`, 'success');
            }
        });
    });

    // Ver Detalles
    viewButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const row = e.target.closest('tr');
            const clientName = row.querySelector('.client-name').textContent;
            showToast(`Cargando información detallada de ${clientName}...`, 'info');
        });
    });

    function updateClientCount() {
        const rows = document.querySelectorAll('.clients-table tbody tr');
        const countElement = document.querySelector('.results-count');
        const totalClientsElement = document.querySelector('.summary-card:first-child .summary-value');

        if (countElement) countElement.textContent = `${rows.length} clientes`;
        if (totalClientsElement) totalClientsElement.textContent = rows.length;
    }
});
