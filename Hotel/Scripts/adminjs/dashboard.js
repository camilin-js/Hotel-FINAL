// Gráfico de Reservas Mensuales
function initMonthlyReservesChart() {
    const canvas = document.getElementById('monthlyReservesChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Ago', 'Sep', 'Oct', 'Nov', 'Dic', 'Ene', 'Feb'],
            datasets: [{
                label: 'Reservas',
                data: [40, 55, 65, 45, 90, 75, 85],
                backgroundColor: '#3FB3FF',
                borderColor: '#3FB3FF',
                borderRadius: 6,
                borderWidth: 0,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: '#0B5FA5',
                    padding: 12,
                    titleFont: { size: 13, weight: 'bold' },
                    bodyFont: { size: 12 },
                    cornerRadius: 6,
                    displayColors: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    grid: {
                        color: '#f0f0f0',
                        drawBorder: false
                    },
                    ticks: {
                        font: { size: 12 },
                        color: '#667085',
                        stepSize: 25
                    }
                },
                x: {
                    grid: {
                        display: false,
                        drawBorder: false
                    },
                    ticks: {
                        font: { size: 12 },
                        color: '#667085'
                    }
                }
            }
        }
    });
}

// Gráfico de Destinos por Tipo
function initDestinosTipoChart() {
    const canvas = document.getElementById('destinosTipoChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Playa', 'Montaña', 'Ciudad', 'Naturaleza', 'Cultural'],
            datasets: [{
                data: [35, 25, 20, 15, 5],
                backgroundColor: [
                    '#0B5FA5',
                    '#3FB3FF',
                    '#10b981',
                    '#f59e0b',
                    '#ef4444'
                ],
                borderColor: '#ffffff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        font: { size: 12 },
                        color: '#374151',
                        padding: 15,
                        usePointStyle: true,
                        pointStyle: 'circle',
                        boxes: 6
                    }
                },
                tooltip: {
                    backgroundColor: '#0B5FA5',
                    padding: 12,
                    titleFont: { size: 13, weight: 'bold' },
                    bodyFont: { size: 12 },
                    cornerRadius: 6,
                    displayColors: true
                }
            }
        }
    });
}

// Iniciar gráficos cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function () {
    initMonthlyReservesChart();
    initDestinosTipoChart();

    // Event listeners
    setupMenuToggle();
    setupLogout();
});

// Toggle del menú en dispositivos móviles
function setupMenuToggle() {
    const toggleBtn = document.querySelector('.hamburger-btn');
    const sidebar = document.querySelector('.sidebar');

    if (!toggleBtn || !sidebar) return;

    toggleBtn.addEventListener('click', function () {

        if (window.innerWidth <= 768) {
            sidebar.classList.toggle('active');   // Móvil → overlay
        } else {
            sidebar.classList.toggle('collapsed'); // Desktop → contrae
        }

    });
}

// Event para cerrar sesión
/**
 * Configura la funcionalidad de cierre de sesión.
 * Utiliza SweetAlert2 para mantener la coherencia estética del diseño inmersivo.
 */
function setupLogout() {
    const logoutBtn = document.querySelector('.logout-btn');

    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();

            // Usamos la configuración de alerta inmersiva ya definida en tu proyecto
            customAlert({
                title: '¿Finalizar sesión?',
                text: 'Tu aventura actual se guardará de forma segura.',
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Sí, salir',
                cancelButtonText: 'Continuar explorando',
                reverseButtons: true
            }).then((result) => {
                if (result.isConfirmed) {
                    // Limpieza de datos de sesión
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');

                    // Redirección inmediata al login
                    window.location.href = '../public/login.html';
                }
            });
        });
    }
}

// Actualizar fecha en tiempo real
function updateDate() {
    const dateElement = document.querySelector('.date');
    if (dateElement) {
        const today = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const formattedDate = today.toLocaleDateString('es-ES', options);
        dateElement.textContent = formattedDate;
    }
}

updateDate();

// Agregar interactividad a las tarjetas de destinos
document.addEventListener('DOMContentLoaded', function () {
    const destinoItems = document.querySelectorAll('.destino-item');

    destinoItems.forEach(item => {
        item.addEventListener('click', function () {
            // Aquí puedes agregar lógica para ir al detalle del destino
            // Destino clickeado
        });
    });
});

// Agregar interactividad a las filas de la tabla
document.addEventListener('DOMContentLoaded', function () {
    const tableRows = document.querySelectorAll('table tbody tr');

    tableRows.forEach(row => {
        row.addEventListener('hover', function () {
            this.style.cursor = 'pointer';
        });

        row.addEventListener('click', function () {
            // Aquí puedes agregar lógica para ver detalles de la reserva
            // Fila de reserva clickeada
        });
    });
});

// Función para formatear números de moneda
function formatCurrency(value) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP'
    }).format(value);
}

// Función para formatear en porcentajes
function formatPercentage(value) {
    return (value * 100).toFixed(1) + '%';
}

// Exportar funciones para uso externo
window.dashboardApp = {
    formatCurrency,
    formatPercentage
};
