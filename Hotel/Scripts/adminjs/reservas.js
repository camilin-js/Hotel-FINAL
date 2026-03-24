/**
 * HotelApp - Admin Reservas Management
 * Manejo de estadísticas, gráficos, modales e interactividad de reservas.
 */

// Variables globales
let allReservas = [];
let reservasChartInstance = null;

// 1. Inicialización principal
document.addEventListener('DOMContentLoaded', function () {
    initReservas();
});

function initReservas() {
    loadReservasData();
    updateDate();
    setupMenuToggle();
    setupLogout();
    setupModales();
    
    // Auto-refresh cada 60 segundos
    setInterval(loadReservasData, 60000);
}

// 2. Sincronización con el Servidor
async function loadReservasData() {
    console.log("HotelApp: Actualizando reservas...");

    try {
        // ✅ Timestamp para evitar cache
        const response = await fetch('/AdminReservas/GetReservasData?t=' + new Date().getTime());

        // ✅ Verificación de respuesta HTTP
        if (!response.ok) throw new Error(`Error de servidor: ${response.status}`);

        const data = await response.json();

        // ✅ Manejo robusto de errores
        if (data && data.success === false) {
            console.warn("Advertencia del servidor:", data.message);
            handleReservasError(data.message);
            return;
        }

        // ✅ Renderizado seguro
        if (data) {
            allReservas = data.data;
            updateStatsCards(data.stats);
            renderTabla(allReservas);
            initChart(allReservas);
        }
    } catch (error) {
        console.error("HotelApp Error crítico:", error);
        handleReservasError(error.message);
    }
}

// 3. Componentes de UI: Estadísticas
function updateStatsCards(stats) {
    if (!stats) return;

    const elements = {
        'stat-total': stats.TotalReservas,
        'stat-confirmadas': stats.Confirmadas,
        'stat-pendientes': stats.Pendientes,
        'stat-facturado': formatCOP(stats.TotalFacturado)
    };

    for (const [id, value] of Object.entries(elements)) {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = value;
        }
    }

    const countEl = document.getElementById('reserva-count');
    if (countEl && allReservas) {
        countEl.textContent = `${allReservas.length} reservas encontradas`;
    }
}

// 4. Renderizado de Tabla
function renderTabla(data) {
    const tbody = document.getElementById('reservas-body');
    if (!tbody) return;

    if (!data || data.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; padding:30px; opacity:0.6;">
                    No se encontraron reservas.
                </td>
            </tr>`;
        return;
    }

    tbody.innerHTML = data.map(r => `
        <tr>
            <td style="color:var(--color-text-muted); font-size:0.85rem;">#${r.idReserva}</td>
            <td><strong>${r.cliente}</strong></td>
            <td>${r.habitacion}</td>
            <td style="font-size:12px;">
                <span style="display:block;">${formatDate(r.fechaEntrada)}</span>
                <span style="opacity:0.6;">→ ${formatDate(r.fechaSalida)}</span>
            </td>
            <td>
                <span class="badge-status ${(r.estadoReserva || '').toLowerCase()}">
                    ${r.estadoReserva}
                </span>
            </td>
            <td style="font-weight:700; color:#10b981;">
                ${r.totalFactura != null && r.totalFactura > 0
                    ? formatCOP(r.totalFactura)
                    : '<span style="opacity:0.4;">Sin factura</span>'}
            </td>
            <td>
                <div class="action-icons">
                    <button class="btn-edit"
                        onclick="abrirModalEstado(${r.idReserva}, '${r.estadoReserva}')"
                        title="Editar estado">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-delete"
                        onclick="abrirModalCancelar(${r.idReserva})"
                        title="Cancelar reserva">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// 5. Gráfico de Reservas
function initChart(data) {
    const canvas = document.getElementById('reservasChart');
    if (!canvas) return;

    const conteoMap = {};
    data.forEach(r => {
        try {
            // fechaEntrada puede ser string o DateTime de C#
            const fechaStr = r.fechaEntrada;
            let fecha;
            
            if (typeof fechaStr === 'string') {
                // Formato C#: /Date(1234567890)/ o ISO string
                if (fechaStr.includes('/Date(')) {
                    fecha = new Date(parseInt(fechaStr.replace(/\/Date\((.*?)\)\//, '$1')));
                } else {
                    fecha = new Date(fechaStr);
                }
            } else if (fechaStr instanceof Date) {
                fecha = fechaStr;
            } else {
                return;
            }
            
            const key = fecha.getTime();
            const label = fecha.toLocaleString("es-ES", { month: "short", year: "2-digit" });
            if (!conteoMap[key]) conteoMap[key] = { label, count: 0 };
            conteoMap[key].count++;
        } catch (e) {
            console.warn("Error parseando fecha:", r.fechaEntrada);
        }
    });

    const ordenado = Object.keys(conteoMap)
        .map(Number).sort((a, b) => a - b)
        .map(key => conteoMap[key]);

    if (reservasChartInstance) reservasChartInstance.destroy();

    const ctx = canvas.getContext('2d');
    reservasChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ordenado.map(e => e.label),
            datasets: [{
                label: 'Reservas',
                data: ordenado.map(e => e.count),
                backgroundColor: '#0B5FA5',
                borderRadius: 6,
                barThickness: 28
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, grid: { color: '#f0f0f0' }, ticks: { stepSize: 1 } },
                x: { grid: { display: false } }
            }
        }
    });
}

// 6. Modales
let _estadoReservaId = null;
let _cancelarReservaId = null;

const ESTADOS_CONFIG = {
    confirmada: { bg: '#DCFCE7', border: '#86EFAC', color: '#15803D', dot: '#22C55E' },
    pendiente: { bg: '#FEF3C7', border: '#FCD34D', color: '#B45309', dot: '#F59E0B' },
    cancelada: { bg: '#FEE2E2', border: '#FCA5A5', color: '#B91C1C', dot: '#EF4444' },
    finalizada: { bg: '#E0E7FF', border: '#A5B4FC', color: '#4F46E5', dot: '#6366F1' }
};

function abrirModalEstado(id, estadoActual) {
    _estadoReservaId = id;
    const idEl = document.getElementById('modal-reserva-id');
    if (idEl) idEl.textContent = `#${id}`;

    const contenedor = document.getElementById('estado-opciones');
    if (!contenedor) return;

    contenedor.innerHTML = Object.entries(ESTADOS_CONFIG).map(([key, c]) => {
        const label = key.charAt(0).toUpperCase() + key.slice(1);
        const activo = key === (estadoActual || '').toLowerCase();
        return `
            <label style="
                display:flex; align-items:center; gap:12px;
                padding:12px 16px; border-radius:10px; cursor:pointer;
                border: 2px solid ${activo ? c.border : 'var(--color-border)'};
                background: ${activo ? c.bg : '#fff'};
                transition: border-color 0.2s, background 0.2s;
            ">
                <input type="radio" name="nuevoEstado" value="${label}"
                    ${activo ? 'checked' : ''}
                    style="accent-color:${c.color}; width:16px; height:16px;">
                <span style="display:inline-flex; align-items:center; gap:8px;
                             font-size:14px; font-weight:600; color:${c.color};">
                    <span style="width:8px; height:8px; border-radius:50%;
                                 background:${c.dot}; display:inline-block;"></span>
                    ${label}
                </span>
            </label>`;
    }).join('');

    contenedor.querySelectorAll('input[name="nuevoEstado"]').forEach(radio => {
        radio.addEventListener('change', () => {
            contenedor.querySelectorAll('label').forEach(lbl => {
                const inp = lbl.querySelector('input');
                const cfg = ESTADOS_CONFIG[(inp.value || '').toLowerCase()];
                if (cfg) {
                    lbl.style.border = inp.checked ? `2px solid ${cfg.border}` : '2px solid var(--color-border)';
                    lbl.style.background = inp.checked ? cfg.bg : '#fff';
                }
            });
        });
    });

    const modal = document.getElementById('modalEditarEstado');
    if (modal) modal.classList.add('active');
}

function cerrarModalEstado() {
    _estadoReservaId = null;
    const modal = document.getElementById('modalEditarEstado');
    if (modal) modal.classList.remove('active');
}

function abrirModalCancelar(id) {
    _cancelarReservaId = id;
    const modal = document.getElementById('modalCancelar');
    if (modal) modal.classList.add('active');
}

function cerrarModalCancelar() {
    _cancelarReservaId = null;
    const modal = document.getElementById('modalCancelar');
    if (modal) modal.classList.remove('active');
}

// 7. Acciones API
async function guardarEstado() {
    const sel = document.querySelector('input[name="nuevoEstado"]:checked');
    if (!sel) return;

    const btn = document.getElementById('btnGuardarEstado');
    if (!btn) return;

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';

    try {
        const response = await fetch(`/AdminReservas/CambiarEstado?id=${_estadoReservaId}&estado=${encodeURIComponent(sel.value)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        const data = await response.json();
        cerrarModalEstado();

        if (data.success) {
            Swal.fire('Actualizado', data.message || 'Estado actualizado correctamente.', 'success')
                .then(() => loadReservasData());
        } else {
            Swal.fire('Error', data.message || 'No se pudo actualizar el estado.', 'error');
        }
    } catch (error) {
        console.error("Error:", error);
        cerrarModalEstado();
        Swal.fire('Error', 'No se pudo conectar con el servidor.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-save"></i> Guardar';
    }
}

async function confirmarCancelar() {
    if (!_cancelarReservaId) return;

    const btn = document.getElementById('btnConfirmarCancelar');
    if (!btn) return;

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Cancelando...';

    try {
        const response = await fetch(`/AdminReservas/Cancelar?id=${_cancelarReservaId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        const data = await response.json();
        cerrarModalCancelar();

        if (data.success) {
            Swal.fire('Cancelada', data.message || 'Reserva cancelada correctamente.', 'success')
                .then(() => loadReservasData());
        } else {
            Swal.fire('Error', data.message || 'No se pudo cancelar la reserva.', 'error');
        }
    } catch (error) {
        console.error("Error:", error);
        cerrarModalCancelar();
        Swal.fire('Error', 'No se pudo conectar con el servidor.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-times"></i> Cancelar reserva';
    }
}

// 8. Setup de Event Listeners
function setupModales() {
    const btnGuardar = document.getElementById('btnGuardarEstado');
    if (btnGuardar) btnGuardar.addEventListener('click', guardarEstado);

    const btnConfirmar = document.getElementById('btnConfirmarCancelar');
    if (btnConfirmar) btnConfirmar.addEventListener('click', confirmarCancelar);

    const modalEditar = document.getElementById('modalEditarEstado');
    if (modalEditar) {
        modalEditar.addEventListener('click', e => { 
            if (e.target === e.currentTarget) cerrarModalEstado(); 
        });
    }

    const modalCancelar = document.getElementById('modalCancelar');
    if (modalCancelar) {
        modalCancelar.addEventListener('click', e => { 
            if (e.target === e.currentTarget) cerrarModalCancelar(); 
        });
    }

    // Cerrar con Escape
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            cerrarModalEstado();
            cerrarModalCancelar();
        }
    });
}

function setupMenuToggle() {
    const toggleBtn = document.querySelector('.hamburger-btn');
    const sidebar = document.querySelector('.sidebar');
    const mainContent = document.querySelector('.main-content');

    if (!toggleBtn || !sidebar || !mainContent) return;

    toggleBtn.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
            sidebar.classList.toggle('active');
        } else {
            sidebar.classList.toggle('collapsed');
            mainContent.classList.toggle('expanded');
        }
    });
}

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

// 9. Utilidades
function updateDate() {
    const dateEl = document.getElementById('current-date');
    if (dateEl) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.textContent = new Date().toLocaleDateString('es-ES', options);
    }
}

function formatCOP(value) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0
    }).format(value || 0);
}

function formatDate(dateInput) {
    if (!dateInput) return '';
    
    let fecha;
    
    // Manejar diferentes formatos de fecha de C#
    if (typeof dateInput === 'string') {
        if (dateInput.includes('/Date(')) {
            // Formato: /Date(1234567890)/
            fecha = new Date(parseInt(dateInput.replace(/\/Date\((.*?)\)\//, '$1')));
        } else {
            // ISO string o otro formato
            fecha = new Date(dateInput);
        }
    } else if (dateInput instanceof Date) {
        fecha = dateInput;
    } else {
        return '';
    }
    
    if (isNaN(fecha.getTime())) return '';
    
    return fecha.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

function handleReservasError(message) {
    const tbody = document.getElementById('reservas-body');
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; padding:30px; color:#ef4444;">
                    <i class="fas fa-wifi-slash"></i> Error: ${message || 'No se pudieron cargar las reservas'}
                </td>
            </tr>`;
    }
}

// 10. API Global
window.hotelAppReservas = {
    refresh: loadReservasData,
    formatCOP: formatCOP
};
