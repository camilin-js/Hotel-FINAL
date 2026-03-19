// Variable global para almacenar datos y manejar eliminaciones
let allServices = [];
let serviceIdToDelete = null;

document.addEventListener('DOMContentLoaded', () => {
    // Referencias al DOM
    const tbody = document.getElementById('services-body');
    const searchInput = document.getElementById('service-search');
    const btnNewService = document.getElementById('btn-new-service');
    const formService = document.getElementById('form-service-data');

    // 1. Obtener datos de la Base de Datos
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
    };

    // 3. Filtro de búsqueda
    searchInput.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = allServices.filter(s =>
            s.nombre.toLowerCase().includes(term) ||
            s.tipo.toLowerCase().includes(term)
        );
        renderTable(filtered);
    });

    // 4. Lógica de Modal (Nuevo Registro)
    if (btnNewService) {
        btnNewService.addEventListener('click', () => {
            document.getElementById('modal-title').textContent = "Registrar Nuevo Servicio";
            formService.reset();
            document.getElementById('service-id').value = "";
            openModal();
        });
    }

    // 5. Envío de Formulario (Crear/Actualizar)
    formService.addEventListener('submit', async (e) => {
        e.preventDefault();

        // ✅ Validación de costo negativo
        const coste = parseFloat(document.getElementById('service-cost').value);
        if (coste < 0) {
            Swal.fire('Error', 'El costo del servicio no puede ser negativo.', 'error');
            return;
        }

        const serviceData = {
            id_servicio: document.getElementById('service-id').value,
            nombre_servicio: document.getElementById('service-name').value,
            tipo_servicio: document.getElementById('service-type').value,
            coste_servicio: document.getElementById('service-cost').value,
            descripcion_servicio: document.getElementById('service-description').value
        };

        try {
            const url = serviceData.id_servicio ? '/Servicios/ActualizarServicio' : '/Servicios/CrearServicio';
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(serviceData)
            });

            const result = await response.json();

            if (result.success) {
                Swal.fire({ title: '¡Éxito!', text: result.message, icon: 'success', confirmButtonColor: 'var(--color-primary)' })
                    .then(() => { closeModal(); location.reload(); });
            } else {
                Swal.fire('Error', result.message, 'error');
            }
        } catch (error) {
            Swal.fire('Error', 'No se pudo procesar la solicitud', 'error');
        }
    });

    // 6. Confirmar eliminación desde el modal personalizado
    document.getElementById('confirm-delete-btn').addEventListener('click', async () => {
        if (!serviceIdToDelete) return;

        try {
            const response = await fetch(`/Servicios/EliminarServicio/${serviceIdToDelete}`, { method: 'POST' });
            const data = await response.json();

            closeDeleteModal();

            if (data.success) {
                Swal.fire('Eliminado', 'El servicio ha sido removido.', 'success')
                    .then(() => location.reload());
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            closeDeleteModal();
            Swal.fire('Error', 'No se pudo eliminar el servicio.', 'error');
        }
    });

    // Sidebar logic
    const toggleBtn = document.getElementById('toggleBtn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            document.getElementById('sidebar').classList.toggle('collapsed');
        });
    }

    fetchServices();
});

/* --- FUNCIONES GLOBALES (ACCIONES) --- */

function openModal() {
    document.getElementById('modal-service').classList.add('active');
}

window.closeModal = () => {
    document.getElementById('modal-service').classList.remove('active');
};

window.openEditModal = (id) => {
    const service = allServices.find(s => (s.idServicio || s.id) == id);
    if (service) {
        document.getElementById('modal-title').textContent = "Editar Servicio";
        document.getElementById('service-id').value = service.idServicio || service.id;
        document.getElementById('service-name').value = service.nombre;
        document.getElementById('service-type').value = service.tipo;
        document.getElementById('service-cost').value = service.coste;
        document.getElementById('service-description').value = service.descripcion;
        openModal();
    }
};

// Eliminación con Modal Personalizado (reemplaza Swal.fire de confirmación)
window.deleteService = (id) => {
    serviceIdToDelete = id;
    document.getElementById('delete-confirm-modal').classList.add('active');
};

window.closeDeleteModal = () => {
    serviceIdToDelete = null;
    document.getElementById('delete-confirm-modal').classList.remove('active');
};