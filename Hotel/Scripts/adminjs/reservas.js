document.addEventListener('DOMContentLoaded', () => {

    const dateElement = document.getElementById('current-date');
    if (dateElement) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateElement.textContent = new Date().toLocaleDateString('es-ES', options);
    }

    setupLogout();
    setupModales();
    fetchReservas();
});

// ═══════════════════════════════════════════════════════════
// FETCH
// ═══════════════════════════════════════════════════════════
let allReservas = [];

async function fetchReservas() {
    try {
        const response = await fetch('/Reservas/GetReservasData');
        const result = await response.json();
        if (!result.success) throw new Error(result.message);

        allReservas = result.data;

        document.getElementById('stat-total').textContent = result.stats.TotalReservas;
        document.getElementById('stat-confirmadas').textContent = result.stats.Confirmadas;
        document.getElementById('stat-pendientes').textContent = result.stats.Pendientes;
        document.getElementById('stat-facturado').textContent = formatCurrency(result.stats.TotalFacturado);
        document.getElementById('reserva-count').textContent = `${allReservas.length} reservas encontradas`;

        renderTabla(allReservas);
        initChart(allReservas);

    } catch (error) {
        console.error('Error cargando reservas:', error);
        document.getElementById('reservas-body').innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; padding:30px; color:#ef4444;">
                    Error al cargar las reservas: ${error.message}
                </td>
            </tr>`;
    }
}

// ═══════════════════════════════════════════════════════════
// RENDER
// ═══════════════════════════════════════════════════════════
function renderTabla(data) {
    const tbody = document.getElementById('reservas-body');

    if (data.length === 0) {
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
                <span style="display:block;">${r.fechaEntrada}</span>
                <span style="opacity:0.6;">→ ${r.fechaSalida}</span>
            </td>
            <td>
                <span class="badge-status ${r.estadoReserva.toLowerCase()}">
                    ${r.estadoReserva}
                </span>
            </td>
            <td style="font-weight:700; color:#10b981;">
                ${r.totalFactura != null
            ? formatCurrency(r.totalFactura)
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

// ═══════════════════════════════════════════════════════════
// GRÁFICO
// ═══════════════════════════════════════════════════════════
let reservasChartInstance = null;

function initChart(data) {
    const conteoMap = {};
    data.forEach(r => {
        const partes = r.fechaEntrada.split("/");
        const fecha = new Date(partes[2], partes[1] - 1, 1);
        const key = fecha.getTime();
        const label = fecha.toLocaleString("es-ES", { month: "short", year: "2-digit" });
        if (!conteoMap[key]) conteoMap[key] = { label, count: 0 };
        conteoMap[key].count++;
    });

    const ordenado = Object.keys(conteoMap)
        .map(Number).sort((a, b) => a - b)
        .map(key => conteoMap[key]);

    if (reservasChartInstance) reservasChartInstance.destroy();

    const ctx = document.getElementById('reservasChart').getContext('2d');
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

// ═══════════════════════════════════════════════════════════
// MODAL — Editar Estado
// ═══════════════════════════════════════════════════════════
let _estadoReservaId = null;

const ESTADOS_CONFIG = {
    confirmada: { bg: '#DCFCE7', border: '#86EFAC', color: '#15803D', dot: '#22C55E' },
    pendiente: { bg: '#FEF3C7', border: '#FCD34D', color: '#B45309', dot: '#F59E0B' },
    cancelada: { bg: '#FEE2E2', border: '#FCA5A5', color: '#B91C1C', dot: '#EF4444' }
};

function abrirModalEstado(id, estadoActual) {
    _estadoReservaId = id;
    document.getElementById('modal-reserva-id').textContent = `#${id}`;

    const contenedor = document.getElementById('estado-opciones');
    contenedor.innerHTML = Object.entries(ESTADOS_CONFIG).map(([key, c]) => {
        const label = key.charAt(0).toUpperCase() + key.slice(1);
        const activo = key === estadoActual.toLowerCase();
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
                const cfg = ESTADOS_CONFIG[inp.value.toLowerCase()];
                lbl.style.border = inp.checked ? `2px solid ${cfg.border}` : '2px solid var(--color-border)';
                lbl.style.background = inp.checked ? cfg.bg : '#fff';
            });
        });
    });

    document.getElementById('modalEditarEstado').classList.add('active');
}

function cerrarModalEstado() {
    _estadoReservaId = null;
    document.getElementById('modalEditarEstado').classList.remove('active');
}

async function guardarEstado() {
    const sel = document.querySelector('input[name="nuevoEstado"]:checked');
    if (!sel) return;

    const btn = document.getElementById('btnGuardarEstado');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';

    try {
        const response = await fetch(`/Reservas/ActualizarEstado/${_estadoReservaId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ estado: sel.value })
        });
        const data = await response.json();
        cerrarModalEstado();

        if (data.success) {
            Swal.fire('Actualizado', data.message || 'Estado actualizado correctamente.', 'success')
                .then(() => fetchReservas());
        } else {
            Swal.fire('Error', data.message, 'error');
        }
    } catch {
        cerrarModalEstado();
        Swal.fire('Error', 'No se pudo actualizar el estado.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-save"></i> Guardar';
    }
}

// ═══════════════════════════════════════════════════════════
// MODAL — Cancelar Reserva
// ═══════════════════════════════════════════════════════════
let _cancelarReservaId = null;

function abrirModalCancelar(id) {
    _cancelarReservaId = id;
    document.getElementById('modalCancelar').classList.add('active');
}

function cerrarModalCancelar() {
    _cancelarReservaId = null;
    document.getElementById('modalCancelar').classList.remove('active');
}

async function confirmarCancelar() {
    if (!_cancelarReservaId) return;

    const btn = document.getElementById('btnConfirmarCancelar');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Cancelando...';

    try {
        const response = await fetch(`/Reservas/Cancelar/${_cancelarReservaId}`, { method: 'POST' });
        const data = await response.json();
        cerrarModalCancelar();

        if (data.success) {
            Swal.fire('Cancelada', data.message, 'success').then(() => fetchReservas());
        } else {
            Swal.fire('Error', data.message, 'error');
        }
    } catch {
        cerrarModalCancelar();
        Swal.fire('Error', 'No se pudo cancelar la reserva.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-times"></i> Cancelar reserva';
    }
}

// ═══════════════════════════════════════════════════════════
// SETUP — Listeners centralizados
// ═══════════════════════════════════════════════════════════
function setupModales() {
    document.getElementById('btnGuardarEstado')
        .addEventListener('click', guardarEstado);

    document.getElementById('btnConfirmarCancelar')
        .addEventListener('click', confirmarCancelar);

    document.getElementById('modalEditarEstado')
        .addEventListener('click', e => { if (e.target === e.currentTarget) cerrarModalEstado(); });

    document.getElementById('modalCancelar')
        .addEventListener('click', e => { if (e.target === e.currentTarget) cerrarModalCancelar(); });
}

// ═══════════════════════════════════════════════════════════
// UTILIDADES
// ═══════════════════════════════════════════════════════════
function formatCurrency(value) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency', currency: 'COP', minimumFractionDigits: 0
    }).format(value);
}

function setupLogout() {
    const logoutBtn = document.querySelector('.logout-btn');
    if (!logoutBtn) return;
    logoutBtn.addEventListener('click', e => {
        e.preventDefault();
        Swal.fire({
            title: '¿Cerrar sesión?',
            text: 'Tu acceso a HotelApp se cerrará.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Salir',
            cancelButtonText: 'Volver',
            confirmButtonColor: '#ef4444'
        }).then(result => {
            if (result.isConfirmed)
                window.location.href = logoutBtn.dataset.logoutUrl || '/Home/Login';
        });
    });
}