document.addEventListener('DOMContentLoaded', () => {
    // Logout
    setupLogout();

    // Actualizar fecha
    const dateElement = document.getElementById('current-date');
    if (dateElement) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateElement.textContent = new Date().toLocaleDateString('es-ES', options);
    }

    // Datos de la tabla seg
    const reservas = [
        { id: 'RES-001', cliente: 'Maria Garcia', destino: 'Isla del Rosario', servicio: 'Tour + Hotel', fecha: '14/3/2026', personas: 2, monto: '$560', estado: 'confirmada' },
        { id: 'RES-002', cliente: 'Carlos Martinez', destino: 'Sierra Nevada', servicio: 'Trekking Guiado', fecha: '21/3/2026', personas: 4, monto: '$2.160', estado: 'pendiente' },
        { id: 'RES-003', cliente: 'Ana L�pez', destino: 'Cartagena Colonial', servicio: 'City Tour', fecha: '4/3/2026', personas: 1, monto: '$180', estado: 'confirmada' },
        { id: 'RES-004', cliente: 'Jorge P�rez', destino: 'Cascada Tequendama', servicio: 'Excursi�n', fecha: '27/2/2026', personas: 3, monto: '$285', estado: 'cancelada' },
        { id: 'RES-005', cliente: 'Laura Rodriguez', destino: 'Valle del Cocora', servicio: 'Cabalgata + Senderismo', fecha: '31/3/2026', personas: 2, monto: '$420', estado: 'pendiente' },
        { id: 'RES-006', cliente: 'Diego S�nchez', destino: 'Nuqu� y Bah�a Solano', servicio: 'Paquete Ecoturismo', fecha: '9/4/2026', personas: 2, monto: '$760', estado: 'confirmada' },
        { id: 'RES-007', cliente: 'Valentina Torres', destino: 'San Gil', servicio: 'Rafting + Parapente', fecha: '17/3/2026', personas: 3, monto: '$585', estado: 'confirmada' }
    ];

    const tbody = document.getElementById('reservas-body');

    const renderReservas = (data) => {
        tbody.innerHTML = data.map(res => `
            <tr>
                <td class="text-id">${res.id}</td>
                <td>${res.cliente}</td>
                <td class="text-destino"><i class="fas fa-map-marker-alt"></i> ${res.destino}</td>
                <td>${res.servicio}</td>
                <td>${res.fecha}</td>
                <td><span class="circle-num">${res.personas}</span></td>
                <td class="text-monto">${res.monto}</td>
                <td><span class="badge-status ${res.estado}">${res.estado.charAt(0).toUpperCase() + res.estado.slice(1)}</span></td>
                <td>
                    <div class="action-icons">
                        <i class="far fa-eye btn-view"></i>
                        <i class="far fa-edit btn-edit"></i>
                        <i class="far fa-trash-alt btn-delete"></i>
                    </div>
                </td>
            </tr>
        `).join('');
    };

    renderReservas(reservas);

    // Inicializaci�n del Gr�fico de Barras
    const ctx = document.getElementById('reservasChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Oct', 'Nov', 'Dic', 'Ene', 'Feb'],
            datasets: [{
                label: 'Reservas',
                data: [12, 19, 22, 18, 25], // Valores aproximados de la imagen
                backgroundColor: '#0B5FA5',
                borderRadius: 5,
                barThickness: 25
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, grid: { drawBorder: false, color: '#f0f0f0' }, ticks: { stepSize: 8 } },
                x: { grid: { display: false } }
            }
        }
    });

    // Filtros de tabla
    const buttons = document.querySelectorAll('.tab-btn');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const filter = btn.dataset.filter;
            const filtered = filter === 'todas' ? reservas : reservas.filter(r => r.estado === filter);
            renderReservas(filtered);
            document.getElementById('reserva-count').textContent = `${filtered.length} reservas`;
        });
    });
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