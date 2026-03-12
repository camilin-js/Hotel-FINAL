document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('search-input');
    const gridContainer = document.getElementById('rooms-grid');
    const filterContainer = document.getElementById('filter-chips');
    const modal = document.getElementById('habitacion-modal');
    const modalClose = document.getElementById('modal-close');
    const btnGuardar = document.getElementById('btn-guardar');
    const logoutBtn = document.getElementById('logout-btn');
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const containerFluid = document.getElementById('container-fluid');
    const sidebar = document.getElementById('sidebar');
    const currentDate = document.getElementById('current-date');
    
    let habitacionActual = null;

    init();

    function init() {
        updateDate();
        setupSidebar();
        setupLogout();
        loadHabitacionesData();
        setupModal();
    }

    function updateDate() {
        if (currentDate) {
            const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
            currentDate.textContent = new Date().toLocaleDateString('es-ES', options);
        }
    }

    function setupSidebar() {
        const hamburgerBtn = document.getElementById('hamburger-btn');
        const sidebar = document.getElementById('sidebar');
        const containerFluid = document.getElementById('container-fluid');
        
        if (!hamburgerBtn || !sidebar) return;

        hamburgerBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            // En mobile: toggle active
            if (window.innerWidth <= 768) {
                sidebar.classList.toggle('active');
                containerFluid.classList.toggle('sidebar-open');
            } else {
                // En desktop: toggle collapsed
                sidebar.classList.toggle('collapsed');
            }
        });

        // Cerrar sidebar mobile al hacer click fuera
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 && 
                sidebar.classList.contains('active') &&
                !sidebar.contains(e.target) &&
                !hamburgerBtn.contains(e.target)) {
                sidebar.classList.remove('active');
                containerFluid.classList.remove('sidebar-open');
            }
        });

        // Manejar resize
        window.addEventListener('resize', () => {
            if (window.innerWidth > 768) {
                sidebar.classList.remove('active');
                containerFluid.classList.remove('sidebar-open');
            }
        });
    }

    function setupLogout() {
        if (!logoutBtn) return;
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            Swal.fire({
                title: '¿FINALIZAR SESIÓN?',
                text: "Tu acceso a HotelApp se cerrara temporalmente.",
                icon: 'question',
                iconColor: '#0B5FA5',
                showCancelButton: true,
                confirmButtonText: 'SALIR',
                cancelButtonText: 'VOLVER',
                buttonsStyling: false,
                customClass: {
                    confirmButton: 'btn btn-primary',
                    cancelButton: 'btn btn-outline'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    const logoutUrl = logoutBtn.dataset.logoutUrl;
                    if (logoutUrl) {
                        window.location.href = logoutUrl;
                    } else {
                        window.location.href = '/Home/Login';
                    }
                }
            });
        });
    }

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

    function updateSummary(summary) {
        const elements = {
            'total-hab-summary': summary.total,
            'disponibles-summary': summary.disponibles,
            'ocupadas-summary': summary.ocupadas,
            'mantenimiento-summary': summary.mantenimiento
        };
        for (const [id, value] of Object.entries(elements)) {
            const el = document.getElementById(id);
            if (el) el.textContent = value ?? '0';
        }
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
        filterContainer.querySelector('[data-filter="all"]').addEventListener('click', handleFilterClick);
    }

    function getEstadoHabitacion(hab) {
        if (!hab.estado_habitacion) {
            return { clase: 'maintenance', texto: 'Mantenimiento', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)', icon: 'fas fa-tools' };
        }
        if (hab.esOcupada) {
            return { clase: 'occupied', texto: 'Ocupada', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)', icon: 'fas fa-user-check' };
        }
        return { clase: 'available', texto: 'Disponible', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)', icon: 'fas fa-check-circle' };
    }

    function getImagenPorTipo(tipo) {
        const imagenes = {
            'presidencial': 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&q=80',
            'suite': 'https://images.unsplash.com/photo-1591088398332-8a77d397ef84?w=600&q=80',
            'junior': 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600&q=80',
            'doble': 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=600&q=80',
            'individual': 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600&q=80',
            'familiar': 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80'
        };
        const tipoLower = tipo?.toLowerCase() || '';
        for (const [key, url] of Object.entries(imagenes)) {
            if (tipoLower.includes(key)) return url;
        }
        return 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=600&q=80';
    }

    function renderCards(habitaciones) {
        if (!gridContainer) return;
        gridContainer.innerHTML = '';
        if (!habitaciones || habitaciones.length === 0) {
            gridContainer.innerHTML = '<p style="text-align:center; width:100%; color:#666; grid-column:1/-1;">No hay habitaciones registradas.</p>';
            return;
        }
        habitaciones.forEach(hab => {
            const estado = getEstadoHabitacion(hab);
            const imgSrc = getImagenPorTipo(hab.tipo_habitacion);
            const card = document.createElement('div');
            card.className = 'room-card';
            card.dataset.tipo = hab.tipo_habitacion;
            card.innerHTML = `
                <div class="card-image">
                    <img src="${imgSrc}" onerror="this.src='https://via.placeholder.com/600x400?text=Habitacion';" alt="${hab.tipo_habitacion}">
                    <span class="category-badge">${hab.tipo_habitacion}</span>
                </div>
                <div class="card-body">
                    <div class="card-header-custom">
                        <h3 class="card-title">Habitacion #${hab.id_habitacion}</h3>
                        <span class="status-badge" style="background:${estado.bg}; color:${estado.color};">
                            <i class="${estado.icon}"></i> ${estado.texto}
                        </span>
                    </div>
                    <div class="card-meta">
                        <span><i class="fas fa-users"></i> ${hab.capacidad_habitacion} personas</span>
                        <span><i class="fas fa-dollar-sign"></i> $${hab.precio_habitacion?.toLocaleString('es-CO') || '0'}</span>
                    </div>
                    <p class="card-desc">${hab.descripcion_habitacion || 'Sin descripcion disponible'}</p>
                    <div class="card-actions">
                        <button class="btn-action view" onclick="verDetalle(${hab.id_habitacion})"><i class="fas fa-eye"></i> Ver</button>
                        <button class="btn-action edit" onclick="editarHab(${hab.id_habitacion})"><i class="fas fa-edit"></i> Editar</button>
                        <button class="btn-action delete" onclick="eliminarHab(${hab.id_habitacion})"><i class="fas fa-trash"></i> Eliminar</button>
                    </div>
                </div>
            `;
            gridContainer.appendChild(card);
        });
    }

    function setupModal() {
        if (modalClose) modalClose.addEventListener('click', cerrarModal);
        if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) cerrarModal(); });
        if (btnGuardar) btnGuardar.addEventListener('click', guardarCambios);
    }

    function abrirModal(habitacion) {
        habitacionActual = habitacion;
        const estado = getEstadoHabitacion(habitacion);
        const imgSrc = getImagenPorTipo(habitacion.tipo_habitacion);
        
        document.getElementById('modal-img').src = imgSrc;
        document.getElementById('modal-badge').textContent = habitacion.tipo_habitacion;
        document.getElementById('modal-title').textContent = `Habitacion #${habitacion.id_habitacion}`;
        
        const statusEl = document.getElementById('modal-status');
        statusEl.textContent = estado.texto;
        statusEl.style.background = estado.bg;
        statusEl.style.color = estado.color;
        
        document.getElementById('modal-tipo').textContent = habitacion.tipo_habitacion;
        document.getElementById('modal-capacidad').textContent = `${habitacion.capacidad_habitacion} personas`;
        document.getElementById('modal-precio').textContent = `$${habitacion.precio_habitacion?.toLocaleString('es-CO') || '0'}`;
        document.getElementById('modal-desc').textContent = habitacion.descripcion_habitacion || 'Sin descripcion';
        document.getElementById('modal-estado').value = habitacion.estado_habitacion ? 'true' : 'false';
        
        modal.classList.add('active');
    }

    function cerrarModal() {
        modal.classList.remove('active');
        habitacionActual = null;
    }

    function guardarCambios() {
        if (!habitacionActual) return;
        const nuevoEstado = document.getElementById('modal-estado').value === 'true';
        
        fetch(`/Habitaciones/ActualizarEstado`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: habitacionActual.id_habitacion, estado: nuevoEstado })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                showToast('Habitacion actualizada correctamente', 'success');
                cerrarModal();
                loadHabitacionesData();
            } else {
                showToast(data.message || 'Error al actualizar', 'error');
            }
        })
        .catch(err => {
            console.error(err);
            showToast('Error de conexion con el servidor', 'error');
        });
    }

    function handleFilterClick(e) {
        const filter = e.target.dataset.filter;
        document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        e.target.classList.add('active');
        const cards = document.querySelectorAll('.room-card');
        cards.forEach(card => {
            card.style.display = (filter === 'all' || card.dataset.tipo === filter) ? '' : 'none';
        });
    }

    function setupSearch() {
        if (!searchInput) return;
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const cards = document.querySelectorAll('.room-card');
            cards.forEach(card => {
                const title = card.querySelector('.card-title')?.textContent.toLowerCase() || '';
                const desc = card.querySelector('.card-desc')?.textContent.toLowerCase() || '';
                card.style.display = (title.includes(searchTerm) || desc.includes(searchTerm)) ? '' : 'none';
            });
        });
    }

    window.verDetalle = function(id) {
        fetch('/Habitaciones/GetHabitaciones')
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    const hab = data.data.find(h => h.id_habitacion === id);
                    if (hab) abrirModal(hab);
                }
            });
    };

    window.editarHab = function(id) {
        fetch('/Habitaciones/GetHabitaciones')
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    const hab = data.data.find(h => h.id_habitacion === id);
                    if (hab) abrirModal(hab);
                }
            });
    };

    window.eliminarHab = function(id) {
        Swal.fire({
            title: '¿ELIMINAR HABITACION?',
            text: "Esta accion no se puede deshacer.",
            icon: 'warning',
            iconColor: '#ef4444',
            showCancelButton: true,
            confirmButtonText: 'SI, ELIMINAR',
            cancelButtonText: 'CANCELAR',
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280'
        }).then((result) => {
            if (result.isConfirmed) {
                fetch(`/Habitaciones/Eliminar/${id}`, { method: 'POST' })
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        showToast('Habitacion eliminada correctamente', 'success');
                        loadHabitacionesData();
                    } else {
                        showToast(data.message || 'No se pudo eliminar', 'error');
                    }
                })
                .catch(err => {
                    console.error(err);
                    showToast('Error de conexion con el servidor', 'error');
                });
            }
        });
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
