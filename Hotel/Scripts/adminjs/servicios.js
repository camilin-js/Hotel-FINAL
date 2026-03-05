document.addEventListener('DOMContentLoaded', () => {
    const servicesData = [
        { name: 'Tour en Lancha por Islas', cat: 'acuatico', price: '$85', duration: '4 horas', capacity: '15 pers.', bookings: 156, rating: 4.8, status: 'Activo' },
        { name: 'Trekking Sierra Nevada', cat: 'aventura', price: '$120', duration: '8 horas', capacity: '12 pers.', bookings: 98, rating: 4.9, status: 'Activo' },
        { name: 'City Tour Cultural Cartagena', cat: 'cultural', price: '$45', duration: '3 horas', capacity: '20 pers.', bookings: 234, rating: 4.7, status: 'Activo' },
        { name: 'Observación de Aves - Eje Cafetero', cat: 'naturaleza', price: '$65', duration: '5 horas', capacity: '10 pers.', bookings: 67, rating: 4.6, status: 'Activo' },
        { name: 'Rafting Río Fonce', cat: 'aventura', price: '$55', duration: '3 horas', capacity: '8 pers.', bookings: 143, rating: 4.8, status: 'Activo' }
    ];

    const tbody = document.getElementById('services-body');

    const renderTable = (data) => {
        tbody.innerHTML = data.map(item => `
            <tr>
                <td style="font-weight: 500;">${item.name}</td>
                <td><span class="badge-cat ${item.cat}">${item.cat.charAt(0).toUpperCase() + item.cat.slice(1)}</span></td>
                <td class="text-price">${item.price}</td>
                <td><i class="far fa-clock"></i> ${item.duration}</td>
                <td>${item.capacity}</td>
                <td style="color: var(--color-primary); font-weight: 600;">${item.bookings}</td>
                <td><i class="fas fa-star rating-star"></i> ${item.rating}</td>
                <td><span class="status-active">${item.status}</span></td>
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

    renderTable(servicesData);

    // Sidebar Toggle
    const toggleBtn = document.getElementById('toggleBtn');
    const sidebar = document.getElementById('sidebar');

    toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('collapsed');
        // El CSS para .collapsed debe ocultar textos, similar a tu código inicial
    });
});