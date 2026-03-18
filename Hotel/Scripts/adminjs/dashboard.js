/**
 * HotelApp - Dashboard Management
 * Manejo de estadísticas, gráficos e interactividad de usuario.
 */

// Variables globales para instancias de gráficos
let monthlyChart = null;
let typeChart = null;

// 1. Inicialización principal
document.addEventListener('DOMContentLoaded', function () {
    // Ejecución inicial
    initDashboard();

    // Configuración de actualización automática cada 60 segundos
    setInterval(loadDashboardData, 60000);
});

function initDashboard() {
    loadDashboardData();   // Carga inicial de datos
    updateDate();          // Muestra fecha
    setupMenuToggle();     // Sidebar
    setupLogout();         // Cerrar sesión
}

// 2. Sincronización con el Servidor
async function loadDashboardData() {
    console.log("HotelApp: Actualizando centro de mando...");

    try {
        const response = await fetch('/Dashboard/GetDashboardData?t=' + new Date().getTime());

        // 1. Verificación de respuesta HTTP
        if (!response.ok) throw new Error(`Error de servidor: ${response.status}`);

        const data = await response.json();

        // 2. Lógica robusta: Si falla el 'success', mostramos el error técnico en consola 
        // pero NO necesariamente destruimos la UI si llegaron datos parciales
        if (data && data.success === false) {
            console.warn("Advertencia del servidor:", data.message);
            // Solo disparamos el error visual si los datos críticos faltan
            if (!data.stats) handleDashboardError();
            return;
        }

        // 3. Renderizado seguro
        if (data) {
            updateStatsCards(data.stats);
            renderMonthlyChart(data.mensual);
            renderTypeChart(data.porTipo);
            updateReservasTable(data.ultimasReservas);
            renderClientesFrecuentes(data.clientesFrecuentes);
            setupTableInteractivity();
        }
    } catch (error) {
        console.error("HotelApp Error crítico:", error);
        handleDashboardError();
    }
}

// 3. Componentes de UI: Estadísticas y Tablas
function updateStatsCards(stats) {
    if (!stats) return;

    const elements = {
        'total-hab': stats.TotalHabitaciones,
        'huespedes-act': stats.HuespedesActivos,
        'mantenimiento-count': stats.Mantenimiento
    };

    for (const [id, value] of Object.entries(elements)) {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = value ?? '0';
            el.classList.remove('loading-state');
        } else {
            // Esto te salvará la vida al depurar en el futuro
            console.error(`Error: El elemento con ID "${id}" no existe en el DOM.`);
        }
    }

    const ocupacion = document.getElementById('ocupacion-val');
    if (ocupacion) {
        ocupacion.textContent = `${stats.OcupacionActual || 0}% Ocupación actual`;
    }
}
function updateReservasTable(reservas) {
    const tableBody = document.getElementById('reservas-table-body');
    if (!tableBody) return;

    if (!reservas || reservas.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align:center; padding:30px; opacity:0.6;">
                    No hay movimientos registrados hoy.
                </td>
            </tr>`;
        return;
    }

    tableBody.innerHTML = '';

    reservas.forEach(reserva => {
        const estadoRaw = reserva.Estado || 'Pendiente';
        const badgeClass = estadoRaw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><span class="res-id">#${reserva.Id}</span></td> 
            <td><strong>${reserva.Huesped}</strong></td>
            <td><i class="fas fa-bed" style="margin-right:8px; opacity:0.5;"></i>${reserva.Habitacion}</td>
            <td><span class="badge ${badgeClass}">${estadoRaw}</span></td>
        `;
        tableBody.appendChild(tr);
    });
}
// 4. Lógica de Gráficos (Chart.js)
function renderMonthlyChart(mensualData) {
    const ctx = document.getElementById('monthlyReservesChart')?.getContext('2d');
    if (!ctx) return;

    const mesesLabels = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

    const labels = mensualData ? mensualData.map(d => mesesLabels[d.Mes - 1]) : [];
    const values = mensualData ? mensualData.map(d => d.Cantidad) : [];

    if (monthlyChart) monthlyChart.destroy();

    monthlyChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Reservas',
                data: values,
                backgroundColor: '#3FB3FF',
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, grid: { color: '#f0f0f0' } },
                x: { grid: { display: false } }
            }
        }
    });
}
function renderClientesFrecuentes(clientes) {
    const contenedor = document.getElementById('clientes-frecuentes-body');
    if (!contenedor) return;

    contenedor.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Cliente</th>
                    <th style="text-align: center;">Res.</th>
                    <th style="text-align: right;">Total</th>
                </tr>
            </thead>
            <tbody>
                ${clientes.map(c => `
                    <tr>
                        <td><strong>${c.Nombre}</strong></td>
                        <td style="text-align: center;">${c.TotalReservas}</td>
                        <td style="text-align: right; font-weight: 600; color: var(--color-primary);">
                            ${window.hotelApp.formatCOP(c.GastoTotal)}
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}
function renderTypeChart(porTipoData) {
    const ctx = document.getElementById('destinosTipoChart')?.getContext('2d');
    if (!ctx) return;

    const labels = porTipoData ? porTipoData.map(d => d.Tipo) : ['Sin datos'];
    const values = porTipoData ? porTipoData.map(d => d.Cantidad) : [1];

    // Función para generar colores únicos dinámicamente sin repetirlos
    const generarColoresUnicos = (cantidad) => {
        const colores = [];
        for (let i = 0; i < cantidad; i++) {
            // Usamos el círculo cromático (360 grados) para generar tonos distintos
            // El paso de 360/cantidad asegura una distribución uniforme de colores
            const hue = Math.floor((360 / cantidad) * i);
            colores.push(`hsl(${hue}, 70%, 50%)`);
        }
        return colores;
    };

    const backgroundColors = generarColoresUnicos(labels.length);

    if (typeChart) typeChart.destroy();

    typeChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: backgroundColors,
                borderWidth: 2,           // Diseño original solicitado
                borderColor: '#ffffff',    // Diseño original solicitado
                hoverOffset: 15            // Animación solicitada
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        usePointStyle: true,
                        font: { family: "'Inter', sans-serif" }
                    }
                }
            }
        }
    });
}

// 5. Utilidades y Control de Interfaz
function setupMenuToggle() {
    const toggleBtn = document.querySelector('.hamburger-btn');
    const sidebar = document.querySelector('.sidebar');
    const mainContent = document.querySelector('.main-content');

    if (!toggleBtn || !sidebar || !mainContent) return;

    toggleBtn.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
            // Móvil: mostrar/ocultar sidebar
            sidebar.classList.toggle('active');
        } else {
            // Escritorio: colapsar sidebar y expandir main-content
            sidebar.classList.toggle('collapsed');
            mainContent.classList.toggle('expanded');
        }
    });
}
function setupLogout() {
    const logoutBtn = document.querySelector('.logout-btn');
    if (!logoutBtn) return;

    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault(); // Evita navegación inmediata

        Swal.fire({
            title: '¿FINALIZAR SESIÓN?',
            text: "Tu acceso a HotelApp se cerrará.",
            icon: 'warning',
            iconColor: '#ef4444',
            showCancelButton: true,
            confirmButtonText: 'SÍ, SALIR',
            cancelButtonText: 'NO, VOLVER',
            buttonsStyling: false,
            customClass: {
                confirmButton: 'btn-danger', // Asegúrate que esta clase exista en tu CSS
                cancelButton: 'btn-success',
                popup: 'swal-custom-popup'
            }
        }).then((result) => {
            if (result.isConfirmed) {
                const logoutUrl = logoutBtn.dataset.logoutUrl;
                if (logoutUrl) {
                    window.location.href = logoutUrl;
                }
            }
        });
    });
}
function updateDate() {
    const dateEl = document.querySelector('.date');
    if (dateEl) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.textContent = new Date().toLocaleDateString('es-ES', options);
    }
}

function setupTableInteractivity() {
    const rows = document.querySelectorAll('#reservas-table-body tr');
    rows.forEach(row => {
        if (row.cells.length > 1) { // Evitar filas de "No hay datos"
            row.style.cursor = 'pointer';
            row.onclick = () => {
                const id = row.cells[0].innerText;
                console.log(`Abriendo detalle de reserva: ${id}`);
                // Aquí podrías abrir un modal o redirigir
            };
        }
    });
}

function handleDashboardError() {
    const ids = ['total-hab', 'huespedes-act', 'mantenimiento-count'];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '!';
    });

    const table = document.getElementById('reservas-table-body');
    if (table) {
        table.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#ef4444; padding:20px;">
            <i class="fas fa-wifi-slash"></i> Error de conexión con la base de datos.</td></tr>`;
    }
}

// 6. API Global del Dashboard
window.hotelApp = {
    refresh: loadDashboardData,
    formatCOP: (val) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(val)
};