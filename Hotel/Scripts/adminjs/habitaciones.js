document.addEventListener('DOMContentLoaded', () => {
    // ---------------- REFERENCIAS UI ----------------
    const searchInput = document.getElementById('search-input');
    const gridContainer = document.getElementById('rooms-grid');
    const filterChips = document.getElementById('filter-chips');
    const modal = document.getElementById('habitacion-modal');
    const modalCloseBtn = document.getElementById('modal-close-btn') || document.getElementById('modal-close');
    const btnGuardar = document.getElementById('btn-guardar');
    const logoutBtn = document.getElementById('logout-btn');
    const currentDate = document.getElementById('current-date');

    let todasLasHabitaciones = [];
    let habitacionActual = null;

    init();

    function init() {
        updateDate();
        setupSidebar();
        setupLogout();
        loadHabitacionesData();
        setupModal();
        setupSearchAndFilters();
    }

    // ---------------- 1. UTILIDADES DE UI ----------------
    function updateDate() {
        const currentDateElement = document.getElementById('current-date');
        if (currentDateElement) {
            const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
            let fecha = new Date().toLocaleDateString('es-ES', options);
            currentDateElement.textContent = fecha;
        }
    }

    function setupSidebar() {
        const hamburgerBtn = document.getElementById('hamburger-btn');
        const sidebar = document.getElementById('sidebar');
        const containerFluid = document.getElementById('container-fluid');

        if (!hamburgerBtn || !sidebar || !containerFluid) return;

        hamburgerBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (window.innerWidth <= 768) {
                sidebar.classList.toggle('active');
                containerFluid.classList.toggle('sidebar-mobile-open');
                containerFluid.classList.toggle('sidebar-open'); // Compatibilidad con ambos CSS
            } else {
                sidebar.classList.toggle('collapsed');
                containerFluid.classList.toggle('sidebar-collapsed');
            }
        });

        // Cerrar sidebar en móvil si se hace clic fuera
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 && (containerFluid.classList.contains('sidebar-mobile-open') || sidebar.classList.contains('active'))) {
                if (!sidebar.contains(e.target) && !hamburgerBtn.contains(e.target)) {
                    sidebar.classList.remove('active');
                    containerFluid.classList.remove('sidebar-mobile-open', 'sidebar-open');
                }
            }
        });
    }

    function setupLogout() {
        if (!logoutBtn) return;
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            Swal.fire({
                title: '¿CERRAR SESIÓN?',
                text: "Tu acceso a HotelApp se cerrará temporalmente.",
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'SALIR',
                cancelButtonText: 'VOLVER',
                confirmButtonColor: '#ef4444',
                customClass: { confirmButton: 'btn btn-primary', cancelButton: 'btn btn-outline' }
            }).then((result) => {
                if (result.isConfirmed) {
                    window.location.href = logoutBtn.dataset.logoutUrl || '/Home/Login';
                }
            });
        });
    }

    // ---------------- 2. CARGA Y GESTIÓN DE DATOS ----------------
    async function loadHabitacionesData() {
        try {
            const response = await fetch('/Habiadmin/GetHabitacionesData');
            const result = await response.json();

            if (result.success) {
                todasLasHabitaciones = result.data;
                updateSummary(result.summary);
                renderCards(result.data);
            } else {
                showToast(result.message, 'error');
            }
        } catch (error) {
            console.error("Error cargando habitaciones:", error);
            showToast('No se pudo conectar con el servidor.', 'error');
        }
    }

    function updateSummary(summary) {
        if (!summary) return;
        const ids = {
            'total-hab-val': summary.Total,
            'disponibles-val': summary.Disponibles,
            'ocupadas-val': summary.Ocupadas,
            'mantenimiento-val': summary.Mantenimiento
        };
        for (const [id, val] of Object.entries(ids)) {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        }
    }

    // ---------------- 3. RENDERIZADO Y LÓGICA VISUAL ----------------
    function getEstadoHabitacion(hab) {
        if (!hab.EstadoFisico) {
            return { texto: 'Mantenimiento', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)', icon: 'fas fa-tools', key: 'mantenimiento' };
        }
        if (hab.EstaOcupada) {
            return { texto: 'Ocupada', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)', icon: 'fas fa-user-check', key: 'ocupada' };
        }
        return { texto: 'Disponible', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)', icon: 'fas fa-check-circle', key: 'disponible' };
    }

    function getImagenPorTipo(tipo) {
        const imagenes = {
            'penthouse': 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=600&q=80',
            'presidencial': 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&q=80',
            'nupcial': 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=600&q=80',
            'panoramica': 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=600&q=80',
            'cabaña': 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=600&q=80',
            'suite': 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80',
            'junior': 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600&q=80',
            'familiar': 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=600&q=80',
            'triple': 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=600&q=80',
            'cuadruple': 'https://images.unsplash.com/photo-1544124499-58912cbddaad?w=600&q=80',
            'doble': 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=600&q=80',
            'ejecutiva': 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600&q=80',
            'sencilla': 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600&q=80',
            'individual': 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600&q=80',
            'estudio': 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=600&q=80',
            'standard': 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=600&q=80'
        };

        const tipoLower = tipo?.toLowerCase() || '';
        for (const [key, url] of Object.entries(imagenes)) {
            if (tipoLower.includes(key)) return url;
        }
        return 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80';
    }

    function renderCards(habitaciones) {
        if (!gridContainer) return;
        gridContainer.innerHTML = '';

        if (habitaciones.length === 0) {
            gridContainer.innerHTML = '<p class="text-center w-100 py-5" style="grid-column: 1/-1;">No se encontraron habitaciones.</p>';
            return;
        }

        habitaciones.forEach(hab => {
            const estado = getEstadoHabitacion(hab);
            const card = document.createElement('div');
            card.className = 'room-card';
            card.innerHTML = `
                <div class="card-image">
                    <img src="${getImagenPorTipo(hab.Tipo)}" alt="${hab.Tipo}">
                    <span class="category-badge">${hab.Tipo}</span>
                </div>
                <div class="card-body">
                    <div class="card-header-custom">
                        <h3 class="card-title">Habitación #${hab.Id}</h3>
                        <span class="status-badge" style="background:${estado.bg}; color:${estado.color};">
                            <i class="${estado.icon}"></i> ${estado.texto}
                        </span>
                    </div>
                    <div class="card-meta">
                        <span><i class="fas fa-users"></i> ${hab.Capacidad} pers.</span>
                        <span><i class="fas fa-dollar-sign"></i> $${hab.Precio?.toLocaleString('es-CO')}</span>
                    </div>
                    <p class="card-desc">${hab.Descripcion || 'Sin descripción'}</p>
                    <div class="card-actions">
                        <button class="btn-action view" onclick="abrirDetalleHab(${hab.Id})"><i class="fas fa-eye"></i> Ver / Editar</button>
                    </div>
                </div>
            `;
            gridContainer.appendChild(card);
        });
    }

    // ---------------- 4. MODAL Y ACCIONES ----------------
    function setupModal() {
        if (modalCloseBtn) modalCloseBtn.addEventListener('click', cerrarModal);
        if (btnGuardar) btnGuardar.addEventListener('click', guardarCambios);
        window.addEventListener('click', (e) => { if (e.target === modal) cerrarModal(); });
    }

    window.abrirDetalleHab = function (id) {
        const hab = todasLasHabitaciones.find(h => h.Id === id);
        if (!hab) return;

        habitacionActual = hab;
        const estado = getEstadoHabitacion(hab);

        // Actualizar elementos del modal
        const img = document.getElementById('modal-img');
        if (img) img.src = getImagenPorTipo(hab.Tipo);

        document.getElementById('modal-badge').textContent = hab.Tipo;
        document.getElementById('modal-title').textContent = `Habitación #${hab.Id}`;

        const statusEl = document.getElementById('modal-status');
        statusEl.textContent = estado.texto;
        statusEl.style.background = estado.bg;
        statusEl.style.color = estado.color;

        document.getElementById('modal-tipo').textContent = hab.Tipo;
        document.getElementById('modal-capacidad').textContent = `${hab.Capacidad} personas`;
        document.getElementById('modal-precio').textContent = `$${hab.Precio?.toLocaleString('es-CO')}`;
        document.getElementById('modal-desc').textContent = hab.Descripcion || 'Sin descripción';
        document.getElementById('modal-estado').value = hab.EstadoFisico.toString();

        modal.classList.add('active');
    };

    function cerrarModal() {
        if (modal) modal.classList.remove('active');
        habitacionActual = null;
    }

    async function guardarCambios() {
        if (!habitacionActual) return;
        const nuevoEstado = document.getElementById('modal-estado').value === 'true';

        try {
            const response = await fetch('/Habiadmin/ActualizarEstado', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: habitacionActual.Id, nuevoEstado: nuevoEstado })
            });
            const data = await response.json();

            if (data.success) {
                showToast('Estado actualizado correctamente', 'success');
                cerrarModal();
                loadHabitacionesData();
            } else {
                showToast(data.message, 'error');
            }
        } catch (error) {
            showToast('Error al conectar con el servidor', 'error');
        }
    }

    // ---------------- 5. FILTROS Y BÚSQUEDA ----------------
    function setupSearchAndFilters() {
        if (searchInput) searchInput.addEventListener('input', aplicarFiltros);

        if (filterChips) {
            filterChips.querySelectorAll('.filter-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    filterChips.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                    e.target.classList.add('active');
                    aplicarFiltros();
                });
            });
        }
    }

    function aplicarFiltros() {
        const texto = searchInput.value.toLowerCase();
        const filtroEstado = filterChips.querySelector('.filter-btn.active')?.dataset.filter || 'todos';

        const filtrados = todasLasHabitaciones.filter(hab => {
            const estado = getEstadoHabitacion(hab);
            const matchesTexto = hab.Id.toString().includes(texto) || hab.Tipo.toLowerCase().includes(texto);

            let matchesEstado = true;
            if (filtroEstado === 'disponible') matchesEstado = (estado.key === 'disponible');
            if (filtroEstado === 'mantenimiento') matchesEstado = (estado.key === 'mantenimiento');

            return matchesTexto && matchesEstado;
        });

        renderCards(filtrados);
    }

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