document.addEventListener('DOMContentLoaded', () => {
    // Actualizar fecha
    const dateElement = document.getElementById('current-date');
    if (dateElement) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateElement.textContent = new Date().toLocaleDateString('es-ES', options);
    }

    // Referencias al DOM
    const tbody = document.getElementById('services-body');
    const searchInput = document.getElementById('service-search');
    let allServices = []; // Almac�n para los datos de la BD

    // 1. Funci�n para obtener datos de la Base de Datos
    const fetchServices = async () => {
        try {
            const response = await fetch('/Servicios/GetServiciosData');
            const result = await response.json();

            if (result.success) {
                allServices = result.data;
                renderTable(allServices);

                document.getElementById('stat-total-servicios').textContent = result.stats.TotalServicios;
                document.getElementById('stat-categorias').textContent = result.stats.CategoriasUnicas;
                document.getElementById('stat-costo-promedio').textContent = `$ ${result.stats.CostoPromedio.toFixed(2)}`;
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error("Error:", error);
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:red;">${error.message}</td></tr>`;
        }
    };

    // 2. Renderizado de la tabla
    const renderTable = (data) => {
        if (data.length === 0) {
            // Unicode: "No se encontraron servicios registrados."
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:30px; opacity:0.6;">No se encontraron servicios registrados.</td></tr>`;
            return;
        }

        tbody.innerHTML = data.map(item => `
            <tr>
                <td style="color: var(--color-text-muted); font-size: 0.85rem;">#${item.idServicio || item.id}</td>
                <td><strong style="color: var(--color-text-main);">${item.nombre}</strong></td>
                <td><span class="badge-cat ${item.tipo.toLowerCase()}">${item.tipo}</span></td>
                <td class="text-truncate" title="${item.descripcion}">${item.descripcion}</td>
                <td class="text-price">$ ${parseFloat(item.coste).toFixed(2)}</td>
                <td>
                    <div class="action-icons" style="justify-content: center;">
                        <i class="far fa-edit btn-edit" onclick="openEditModal(${item.idServicio || item.id})" title="Editar"></i>
                        <i class="far fa-trash-alt btn-delete" onclick="deleteService(${item.idServicio || item.id})" title="Eliminar"></i>
                    </div>
                </td>
            </tr>
        `).join('');

        updateStats(data);
    };

    // 3. Actualizar estad�sticas din�micamente
    const updateStats = (data) => {
        const total = data.length;
        const categorias = [...new Set(data.map(s => s.tipo))].length;
        const sumaCoste = data.reduce((acc, curr) => acc + parseFloat(curr.coste), 0);
        const promedio = total > 0 ? sumaCoste / total : 0;

        document.getElementById('stat-total-servicios').textContent = total;
        document.getElementById('stat-categorias').textContent = categorias;
        document.getElementById('stat-costo-promedio').textContent = `$ ${promedio.toFixed(2)}`;
    };

    // 4. Filtro de b�squeda en tiempo real
    searchInput.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = allServices.filter(s =>
            s.nombre.toLowerCase().includes(term) ||
            s.tipo.toLowerCase().includes(term)
        );
        renderTable(filtered);
    });

    // Sidebar logic
    const toggleBtn = document.getElementById('toggleBtn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            document.getElementById('sidebar').classList.toggle('collapsed');
        });
    }

    // Carga inicial
    fetchServices();
});

// 5. Funciones Globales para Acciones (Con Unicode en Mensajes)
async function deleteService(id) {
    const result = await Swal.fire({
        // "�Eliminar servicio?" -> \u00bfEliminar servicio\u003f
        title: '\u00bfEliminar servicio\u003f',
        // "Esta acci�n no se puede deshacer." -> Esta acci\u00f3n no se puede deshacer.
        text: "Esta acci\u00f3n no se puede deshacer.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        // "S�, borrarlo" -> S\u00ed, borrarlo
        confirmButtonText: 'S\u00ed, borrarlo'
    });

    if (result.isConfirmed) {
        try {
            // Nota: Ajustada la ruta a /Servicios/ para coincidir con el controlador creado anteriormente
            const response = await fetch(`/Servicios/EliminarServicio/${id}`, { method: 'POST' });
            const data = await response.json();

            if (data.success) {
                // "Eliminado" -> Eliminado, "El servicio ha sido removido." -> El servicio ha sido removido.
                Swal.fire('Eliminado', 'El servicio ha sido removido.', 'success');
                location.reload();
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            // "Error" -> Error, "No se pudo eliminar el servicio." -> No se pudo eliminar el servicio.
            Swal.fire('Error', 'No se pudo eliminar el servicio.', 'error');
        }
    }
}