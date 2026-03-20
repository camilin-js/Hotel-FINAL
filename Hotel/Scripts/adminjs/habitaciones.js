document.addEventListener('DOMContentLoaded', () => {
    // ---------------- REFERENCIAS UI ----------------
    const searchInput = document.getElementById('search-input');
    const gridContainer = document.getElementById('rooms-grid');
    const filterChips = document.getElementById('filter-chips');
    const modal = document.getElementById('habitacion-modal');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const btnGuardar = document.getElementById('btn-guardar');
    const logoutBtn = document.getElementById('logout-btn');
    const btnNuevaHab = document.getElementById('btn-nueva-hab');

    let todasLasHabitaciones = [];
    let habitacionActual = null;

    init();

    function init() {
        updateDate();
        setupSidebar();
        setupLogout();
        loadHabitacionesData(true); // Se pasa "true" para mostrar errores visuales en la primera carga
        setupModalListeners();
        setupSearchAndFilters();

        // --- ACTUALIZACIÓN AUTOMÁTICA (CADA 60 SEGUNDOS) ---
        setInterval(() => {
            // Solo actualiza si el modal NO está abierto (para no interrumpir al usuario si está editando)
            if (!modal.classList.contains('active')) {
                console.log("HotelApp: Sincronizando estado de habitaciones...");
                loadHabitacionesData(false); // "false" para que si hay un microcorte de internet, no llene la pantalla de alertas
            }
        }, 60000);
    }

    // ---------------- 1. UTILIDADES DE UI ----------------
    function updateDate() {
        const currentDateElement = document.getElementById('current-date');
        if (currentDateElement) {
            const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
            currentDateElement.textContent = new Date().toLocaleDateString('es-ES', options);
        }
    }

    function setupSidebar() {
        const hamburgerBtn = document.getElementById('hamburger-btn');
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.getElementById('main-content');

        if (hamburgerBtn && sidebar && mainContent) {
            hamburgerBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (window.innerWidth <= 768) {
                    // Móvil: toggle clase 'active' igual que dashboard
                    sidebar.classList.toggle('active');
                } else {
                    // Escritorio: toggle 'collapsed' en sidebar y 'expanded' en main-content
                    sidebar.classList.toggle('collapsed');
                    mainContent.classList.toggle('expanded');
                }
            });
        }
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
                confirmButtonColor: '#ef4444'
            }).then((result) => {
                if (result.isConfirmed) {
                    window.location.href = logoutBtn.dataset.logoutUrl || '/Home/Login';
                }
            });
        });
    }

    // ---------------- 2. CARGA DE DATOS ----------------
    async function loadHabitacionesData(mostrarErrores = true) {
        try {
            // Añadimos ?t= para evitar que el navegador guarde la respuesta en caché (obtiene datos siempre frescos)
            const response = await fetch('/Habiadmin/GetHabitacionesData?t=' + new Date().getTime());
            const result = await response.json();

            if (result.success) {
                todasLasHabitaciones = result.data;
                updateSummary(result.summary);
                // Usamos aplicarFiltros() en lugar de renderCards() para que, si el usuario tiene un filtro activo,
                // la actualización automática no le reinicie la vista a "Todas"
                aplicarFiltros();
            } else {
                if (mostrarErrores) showToast(result.message, 'error');
                console.error("Error al actualizar:", result.message);
            }
        } catch (error) {
            console.error("Error:", error);
            if (mostrarErrores) showToast('No se pudo conectar con el servidor.', 'error');
        }
    }

    function updateSummary(summary) {
        if (!summary) return;
        const mapping = {
            'total-hab-val': summary.Total,
            'disponibles-val': summary.Disponibles,
            'ocupadas-val': summary.Ocupadas,
            'mantenimiento-val': summary.Mantenimiento
        };
        for (const [id, val] of Object.entries(mapping)) {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        }
    }

    // ---------------- 3. RENDERIZADO ----------------
    function getEstadoHabitacion(hab) {
        if (!hab.EstadoFisico) {
            return { texto: 'Mantenimiento', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)', icon: 'fas fa-tools', key: 'mantenimiento' };
        }
        if (hab.EstaOcupada) {
            return { texto: 'Ocupada', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)', icon: 'fas fa-user-check', key: 'ocupada' };
        }
        return { texto: 'Disponible', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)', icon: 'fas fa-check-circle', key: 'disponible' };
    }

    // getImagenPorTipo ahora viene de ~/Scripts/shared/imagenes-habitacion.js
    function getImagenPorTipo(tipo) {
        return window.getImagenPorTipo(tipo);
    }

    function renderCards(habitaciones) {
        if (!gridContainer) return;
        gridContainer.innerHTML = '';

        if (habitaciones.length === 0) {
            gridContainer.innerHTML = '<p class="text-center w-100 py-5">No se encontraron habitaciones.</p>';
            return;
        }

        habitaciones.forEach(hab => {
            const estado = getEstadoHabitacion(hab);
            const estaOcupada = hab.EstaOcupada;
            const disabledClass = estaOcupada ? 'disabled-btn' : '';
            const disabledAttr = estaOcupada ? 'disabled style="opacity:0.4;cursor:not-allowed;"' : '';
            const editOnClick = estaOcupada ? '' : `onclick="abrirModalHab(${hab.Id}, 'editar')"`;
            const deleteOnClick = estaOcupada ? '' : `onclick="eliminarHabitacion(${hab.Id})"`;
            const editTitle = estaOcupada ? 'No editable: habitación ocupada' : 'Editar';
            const deleteTitle = estaOcupada ? 'No eliminable: habitación ocupada' : 'Eliminar';
            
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
                    <div class="card-actions-triple">
                        <button class="btn-action-new view" onclick="abrirModalHab(${hab.Id}, 'ver')">
                            <i class="fas fa-eye"></i> Ver
                        </button>
                        <button class="btn-action-new edit ${disabledClass}" ${disabledAttr} ${editOnClick} title="${editTitle}">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn-action-new delete ${disabledClass}" ${disabledAttr} ${deleteOnClick} title="${deleteTitle}">
                            <i class="fas fa-trash"></i> Del
                        </button>
                    </div>
                </div>`;
            gridContainer.appendChild(card);
        });
    }

    // ---------------- 4. LÓGICA DEL MODAL (GLOBALES) ----------------
    window.abrirModalHab = function (id, modo) {
        const esCrear = modo === 'crear';
        let hab = null;

        if (!esCrear) {
            hab = todasLasHabitaciones.find(h => h.Id === id);
            if (!hab) return;
        }

        habitacionActual = hab;

        // Configuración visual según el modo
        document.getElementById('modal-id-hidden').value = esCrear ? '' : hab.Id;
        document.getElementById('modal-img').src = esCrear ?
            'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80' :
            getImagenPorTipo(hab.Tipo);

        document.getElementById('modal-badge').textContent = esCrear ? 'Nueva' : hab.Tipo;
        document.getElementById('modal-title').textContent = esCrear ? 'Registrar Habitación' : `Habitación #${hab.Id}`;

        const statusEl = document.getElementById('modal-status');
        if (esCrear) {
            statusEl.textContent = 'Nuevo Registro';
            statusEl.style.background = 'rgba(11, 95, 165, 0.1)';
            statusEl.style.color = '#0B5FA5';
        } else {
            const estado = getEstadoHabitacion(hab);
            statusEl.textContent = estado.texto;
            statusEl.style.background = estado.bg;
            statusEl.style.color = estado.color;
        }

        // Llenar o Limpiar campos
        document.getElementById('modal-input-tipo').value = esCrear ? '' : hab.Tipo;
        document.getElementById('modal-input-capacidad').value = esCrear ? '' : hab.Capacidad;
        document.getElementById('modal-input-precio').value = esCrear ? '' : hab.Precio;
        document.getElementById('modal-input-desc').value = esCrear ? '' : (hab.Descripcion || '');
        document.getElementById('modal-estado').value = esCrear ? 'true' : hab.EstadoFisico.toString();

        // Bloquear/Desbloquear según modo
        const inputs = ['modal-input-tipo', 'modal-input-capacidad', 'modal-input-precio', 'modal-input-desc', 'modal-estado'];
        inputs.forEach(idInput => {
            const el = document.getElementById(idInput);
            if (el) el.disabled = (modo === 'ver');
        });

        // Si está ocupada, deshabilitar selector de estado y mostrar advertencia
        const estadoSelect = document.getElementById('modal-estado');
        const modalBody = document.querySelector('.modal-body');
        const existingWarning = modalBody.querySelector('.ocupied-warning');
        if (existingWarning) existingWarning.remove();

        if (hab && hab.EstaOcupada) {
            estadoSelect.disabled = true;
            estadoSelect.style.opacity = '0.6';
            
            const warningDiv = document.createElement('div');
            warningDiv.className = 'ocupied-warning';
            warningDiv.style.cssText = 'background:#FEF3C7;color:#92400E;padding:12px;border-radius:8px;margin-bottom:15px;font-size:13px;display:flex;align-items:center;gap:8px;';
            warningDiv.innerHTML = '<i class="fas fa-exclamation-triangle"></i> No se puede cambiar el estado mientras la habitación esté ocupada.';
            modalBody.insertBefore(warningDiv, modalBody.firstChild);
        } else {
            estadoSelect.disabled = false;
            estadoSelect.style.opacity = '1';
        }

        if (btnGuardar) btnGuardar.style.display = (modo === 'ver') ? 'none' : 'flex';

        modal.classList.add('active');
    };

    function cerrarModal() {
        if (modal) modal.classList.remove('active');
        const warning = document.querySelector('.modal-body .ocupied-warning');
        if (warning) warning.remove();
        habitacionActual = null;
    }
    // ---- CREAR nueva habitación ----
    async function crearHabitacion() {
        const btnSave = document.getElementById('btn-guardar');
        const originalText = btnSave.innerHTML;
        btnSave.disabled = true;
        btnSave.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';

        const tipo = document.getElementById('modal-input-tipo').value.trim();
        const capacidad = parseInt(document.getElementById('modal-input-capacidad').value) || 0;
        const precio = parseFloat(document.getElementById('modal-input-precio').value) || 0;
        const desc = document.getElementById('modal-input-desc').value.trim();
        const estado = document.getElementById('modal-estado').value; // "true" o "false" como string

        if (!tipo) {
            showToast('El tipo de habitación es obligatorio.', 'warning');
            btnSave.disabled = false;
            btnSave.innerHTML = originalText;
            return;
        }

        const params = new URLSearchParams({ tipo_habitacion: tipo, capacidad_habitacion: capacidad, precio_habitacion: precio, descripcion_habitacion: desc, estado_habitacion: estado });

        try {
            const response = await fetch('/Habiadmin/CrearHabitacion', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: params.toString()
            });
            const data = await response.json();
            if (data.success) {
                showToast('Habitación creada exitosamente', 'success');
                cerrarModal();
                loadHabitacionesData(true);
            } else {
                showToast(data.message, 'error');
            }
        } catch (error) {
            console.error(error);
            showToast('Error de conexión con el servidor', 'error');
        } finally {
            btnSave.disabled = false;
            btnSave.innerHTML = originalText;
        }
    }

    // ---- ACTUALIZAR habitación existente ----
    async function actualizarHabitacion() {
        const btnSave = document.getElementById('btn-guardar');
        const originalText = btnSave.innerHTML;
        btnSave.disabled = true;
        btnSave.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';

        const id = parseInt(document.getElementById('modal-id-hidden').value);
        const tipo = document.getElementById('modal-input-tipo').value.trim();
        const capacidad = parseInt(document.getElementById('modal-input-capacidad').value) || 0;
        const precio = parseFloat(document.getElementById('modal-input-precio').value) || 0;
        const desc = document.getElementById('modal-input-desc').value.trim();
        const estado = document.getElementById('modal-estado').value;

        const params = new URLSearchParams({ id_habitacion: id, tipo_habitacion: tipo, capacidad_habitacion: capacidad, precio_habitacion: precio, descripcion_habitacion: desc, estado_habitacion: estado });

        try {
            const response = await fetch('/Habiadmin/ActualizarHabitacion', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: params.toString()
            });
            const data = await response.json();
            if (data.success) {
                showToast('Datos actualizados correctamente', 'success');
                cerrarModal();
                loadHabitacionesData(true);
            } else {
                showToast(data.message, 'error');
            }
        } catch (error) {
            console.error(error);
            showToast('Error de conexión con el servidor', 'error');
        } finally {
            btnSave.disabled = false;
            btnSave.innerHTML = originalText;
        }
    }

    // ---- DISPATCHER: decide cuál llamar según el modo ----
    async function guardarCambios() {
        const esNueva = document.getElementById('modal-id-hidden').value === '';
        if (esNueva) {
            await crearHabitacion();
        } else {
            await actualizarHabitacion();
        }
    }
    window.eliminarHabitacion = function (id) {
        Swal.fire({
            title: '¿ELIMINAR HABITACIÓN?',
            text: `Estás a punto de borrar la habitación #${id}. Esta acción es irreversible.`,
            icon: 'warning',
            showCancelButton: true,

            // --- COLORES PERSONALIZADOS ---
            confirmButtonColor: '#ef4444', // Rojo (Danger) para la acción de borrar
            cancelButtonColor: '#15bd34',  // Verde (Primary) para volver/cancelar

            confirmButtonText: 'SÍ, ELIMINAR',
            cancelButtonText: 'CANCELAR',
            reverseButtons: true, // Pone el botón de cancelar a la izquierda

            // Estilo adicional para que se vea más profesional
            customClass: {
                confirmButton: 'btn-swal-confirm',
                cancelButton: 'btn-swal-cancel'
            }
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    // Cuidado: asegúrate de usar '?id=' si tu backend lo recibe como parámetro query, o usa '/id' si lo configuraste así.
                    const response = await fetch(`/Habiadmin/EliminarHabitacion?id=${id}`, { method: 'DELETE' });
                    const data = await response.json();

                    if (data.success) {
                        showToast('Habitación eliminada correctamente', 'success');
                        loadHabitacionesData(true); // Recarga la cuadrícula
                    } else {
                        showToast(data.message, 'error');
                    }
                } catch (error) {
                    showToast('Error al procesar la solicitud', 'error');
                }
            }
        });
    };

    function setupModalListeners() {
        if (modalCloseBtn) modalCloseBtn.addEventListener('click', cerrarModal);
        if (btnGuardar) btnGuardar.addEventListener('click', guardarCambios);

        // Vincular el botón de "Nueva Habitación"
        if (btnNuevaHab) {
            btnNuevaHab.addEventListener('click', () => abrirModalHab(null, 'crear'));
        }

        window.addEventListener('click', (e) => { if (e.target === modal) cerrarModal(); });
    }

    // ---------------- 5. FILTROS ----------------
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
        const filtroEstado = filterChips.querySelector('.filter-btn.active')?.dataset.filter || 'all';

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

    // Logout
    setupLogout();
});

// ═══════════════════════════════════════════════════════════
// LOGOUT
// ═══════════════════════════════════════════════════════════
function setupLogout() {
    const logoutBtn = document.querySelector('.logout-btn');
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
            confirmButtonColor: '#ef4444'
        }).then((result) => {
            if (result.isConfirmed) {
                window.location.href = logoutBtn.dataset.logoutUrl || '/Home/Login';
            }
        });
    });
}