document.addEventListener('DOMContentLoaded', () => {
    // === ELEMENTOS DEL DOM ===
    const dateElement = document.querySelector('.date');
    const menuToggle = document.querySelector('.hamburger-btn');
    const sidebar = document.querySelector('.sidebar');
    const searchInput = document.querySelector('.search-box input');
    const gridContainer = document.querySelector('.restaurants-grid'); // Donde irán las tarjetas
    const filterContainer = document.querySelector('.filter-chips');

    // === INICIALIZACIÓN ===
    initHabitaciones();

    function initHabitaciones() {
        updateDate();
        setupMenuToggle();
        loadHabitacionesData(); // Llama a la BD
    }

    function updateDate() {
        if (dateElement) {
            const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
            dateElement.textContent = new Date().toLocaleDateString('es-ES', options);
        }
    }

    // === CARGA DE DATOS DESDE EL SERVIDOR ===
    async function loadHabitacionesData() {
        try {
            const response = await fetch('/Habitaciones/GetHabitaciones');
            if (!response.ok) throw new Error('Error en la red');

            const result = await response.json();

            if (result.success) {
                updateSummary(result.summary);
                renderFilters(result.tipos);
                renderCards(result.data);
                setupSearch();
            } else {
                showToast(result.message, 'error');
            }
        } catch (error) {
            console.error("Error cargando datos:", error);
            showToast('No se pudo conectar con la base de datos.', 'error');
        }
    }

    // === RENDERIZADO DE UI ===
    function updateSummary(summary) {
        // Asumiendo que has ajustado los IDs en tu HTML para que coincidan
        document.getElementById('total-hab-summary').textContent = summary.total;
        document.getElementById('activas-summary').textContent = summary.activas;
        document.getElementById('mantenimiento-summary').textContent = summary.mantenimiento;
    }

    function renderFilters(tipos) {
        if (!filterContainer) return;
        filterContainer.innerHTML = '<button class="chip active" data-filter="all">Todas</button>';

        tipos.forEach(tipo => {
            const btn = document.createElement('button');
            btn.className = 'chip';
            btn.dataset.filter = tipo;
            btn.textContent = tipo;
            btn.addEventListener('click', handleFilterClick);
            filterContainer.appendChild(btn);
        });

        // Agregar evento al chip "Todas"
        filterContainer.querySelector('[data-filter="all"]').addEventListener('click', handleFilterClick);
    }

    function renderCards(habitaciones) {
        if (!gridContainer) return;
        gridContainer.innerHTML = ''; // Limpiamos las tarjetas estáticas

        if (habitaciones.length === 0) {
            gridContainer.innerHTML = '<p style="text-align:center; width:100%; color:#666;">No hay habitaciones registradas.</p>';
            return;
        }

        habitaciones.forEach(hab => {
            const statusClass = hab.estado_habitacion ? 'active' : 'inactive';
            const statusText = hab.estado_habitacion ? 'Disponible' : 'Mantenimiento';
            const statusColor = hab.estado_habitacion ? 'var(--color-success)' : 'var(--color-warning)';

            // Usamos un placeholder de imagen dependiente del tipo
            const imgSrc = `https://source.unsplash.com/600x400/?hotel,room,${hab.tipo_habitacion.toLowerCase()}`;

            const card = document.createElement('div');
            card.className = 'restaurant-card';
            card.dataset.tipo = hab.tipo_habitacion; // Para el filtrado

            card.innerHTML = `
                <div class="card-image">
                    <img src="${imgSrc}" onerror="this.src='https://via.placeholder.com/600x400?text=Habitacion';">
                </div>
                <div class="card-body">
                    <div class="card-header">
                        <h3 class="restaurant-title">Habitación ${hab.id_habitacion}</h3>
                        <span class="category-label" style="color:var(--color-primary)">${hab.tipo_habitacion}</span>
                    </div>
                    <div class="location">
                        <i class="fas fa-users"></i> <span>Capacidad: ${hab.capacidad_habitacion} personas</span>
                    </div>
                    <p class="description">${hab.descripcion_habitacion}</p>
                    <div class="card-footer-stats">
                        <div class="rating">
                            <i class="fas fa-tag text-blue"></i> 
                            <span style="font-weight:bold;">$${hab.precio_habitacion.toLocaleString('es-CO')}</span>
                        </div>
                        <span class="status-badge ${statusClass}" style="background-color: ${statusColor}20; color: ${statusColor}; border: 1px solid ${statusColor}40;">
                            ${statusText}
                        </span>
                    </div>
                    <div class="card-actions">
                        <button class="btn-action view" onclick="verDetalle(${hab.id_habitacion})"><i class="far fa-eye"></i> Ver</button>
                        <button class="btn-action edit" onclick="editarHab(${hab.id_habitacion})"><i class="far fa-edit"></i> Editar</button>
                    </div>
                </div>
            `;
            gridContainer.appendChild(card);
        });
    }

    // === INTERACTIVIDAD ===
    function handleFilterClick(e) {
        const filter = e.target.dataset.filter;

        // Actualizar visual de los chips
        document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        e.target.classList.add('active');

        // Filtrar tarjetas
        const cards = document.querySelectorAll('.restaurant-card');
        cards.forEach(card => {
            if (filter === 'all' || card.dataset.tipo === filter) {
                card.style.display = '';
            } else {
                card.style.display = 'none';
            }
        });
    }

    function setupSearch() {
        if (!searchInput) return;
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const cards = document.querySelectorAll('.restaurant-card');

            cards.forEach(card => {
                const title = card.querySelector('.restaurant-title').textContent.toLowerCase();
                const tipo = card.querySelector('.category-label').textContent.toLowerCase();
                const desc = card.querySelector('.description').textContent.toLowerCase();

                if (title.includes(searchTerm) || tipo.includes(searchTerm) || desc.includes(searchTerm)) {
                    card.style.display = '';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    }

    function setupMenuToggle() {
        if (menuToggle && sidebar) {
            menuToggle.addEventListener('click', () => {
                if (window.innerWidth <= 768) {
                    sidebar.classList.toggle('active');
                } else {
                    sidebar.classList.toggle('collapsed');
                }
            });
        }
    }

    // Funciones globales para los botones de acción generados dinámicamente
    window.verDetalle = function (id) {
        showToast(`Abriendo detalles de habitación ${id}`, 'info');
    };

    window.editarHab = function (id) {
        showToast(`Editando habitación ${id}`, 'info');
        // Redirigir: window.location.href = `/Habitaciones/Editar/${id}`;
    };

    function showToast(message, type = 'success') {
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: type,
            title: message,
            showConfirmButton: false,
            timer: 3000,
            timerProgressBar: true
        });
    }
});