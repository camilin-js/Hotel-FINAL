// Variable global para almacenar datos y manejar eliminaciones
let allServices = [];
let serviceIdToDelete = null;

// --- FUNCIONES DE APERTURA/CIERRE (DEBEN SER GLOBALES) ---

window.openModal = function () {
    const modal = document.getElementById('modal-service');
    if (modal) modal.classList.add('active');
};

window.closeModal = function () {
    const modal = document.getElementById('modal-service');
    if (modal) modal.classList.remove('active');
};

window.openEditModal = function (id) {
    const service = allServices.find(s => (s.idServicio || s.id) == id);
    if (service) {
        document.getElementById('modal-title').textContent = "Editar Servicio";
        document.getElementById('service-id').value = service.idServicio || service.id;
        document.getElementById('service-name').value = service.nombre;
        document.getElementById('service-type').value = service.tipo;
        document.getElementById('service-cost').value = service.coste;
        document.getElementById('service-description').value = service.descripcion || '';
        window.openModal();
    }
};

window.deleteService = function (id) {
    serviceIdToDelete = id;
    const modalDelete = document.getElementById('delete-confirm-modal');
    if (modalDelete) modalDelete.classList.add('active');
};

window.closeDeleteModal = function () {
    serviceIdToDelete = null;
    const modalDelete = document.getElementById('delete-confirm-modal');
    if (modalDelete) modalDelete.classList.remove('active');
};

// --- LÓGICA PRINCIPAL AL CARGAR EL DOM ---

document.addEventListener('DOMContentLoaded', () => {
    const dateElement = document.getElementById('current-date');
    const tbody = document.getElementById('services-body');
    const searchInput = document.getElementById('service-search');
    const btnNewService = document.getElementById('btn-new-service');
    const formService = document.getElementById('form-service-data');
    const confirmDeleteBtn = document.getElementById('confirm-delete-btn');

    // 0. Inicializar Fecha
    if (dateElement) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateElement.textContent = new Date().toLocaleDateString('es-ES', options);
    }

    // 1. Obtener datos
    const fetchServices = async () => {
        try {
            const response = await fetch('/Servicios/GetServiciosData');
            const result = await response.json();

            if (result.success) {
                allServices = result.data;
                renderTable(allServices);

                if (document.getElementById('stat-total-servicios'))
                    document.getElementById('stat-total-servicios').textContent = result.stats.TotalServicios;
                if (document.getElementById('stat-categorias'))
                    document.getElementById('stat-categorias').textContent = result.stats.CategoriasUnicas;
                if (document.getElementById('stat-costo-promedio'))
                    document.getElementById('stat-costo-promedio').textContent = `$ ${result.stats.CostoPromedio.toFixed(2)}`;
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: result.message || 'Error al cargar los datos',
                    confirmButtonColor: '#ef4444',
                    confirmButtonText: 'Aceptar',
                    allowOutsideClick: false
                });
            }
        } catch (error) {
            console.error("Error al cargar servicios:", error);
            Swal.fire({
                icon: 'error',
                title: 'Error de conexión',
                text: 'No se pudo conectar con el servidor',
                confirmButtonColor: '#ef4444',
                confirmButtonText: 'Aceptar',
                allowOutsideClick: false
            });
        }
    };

    // 2. Renderizar Tabla
    const renderTable = (data) => {
        if (!tbody) return;
        if (data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:40px; opacity:0.6;">No se encontraron servicios.</td></tr>`;
            return;
        }

        tbody.innerHTML = data.map(item => {
            const id = item.idServicio || item.id;
            const tipoClase = (item.tipo || 'otros').toLowerCase().replace(/\s+/g, '-');
            const reservasCount = item.reservasCount || 0;
            const hasReservas = reservasCount > 0;
            const disabledClass = hasReservas ? 'disabled-btn' : '';
            const deleteTitle = hasReservas 
                ? `No disponible: ${reservasCount} reserva(s) asociada(s)` 
                : 'Eliminar';
            const deleteOnClick = hasReservas ? '' : `onclick="deleteService(${id})"`;
            
            return `
            <tr>
                <td style="color: var(--color-text-muted); font-size: 0.85rem;">#${id}</td>
                <td><strong style="color: var(--color-text-main);">${item.nombre || ''}</strong></td>
                <td><span class="badge-cat ${tipoClase}">${item.tipo || 'Sin categoría'}</span></td>
                <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${item.descripcion || ''}">${item.descripcion || 'Sin descripción'}</td>
                <td class="text-price">$ ${parseFloat(item.coste || 0).toFixed(2)}</td>
                <td>
                    <div class="action-icons" style="justify-content: center; display: flex; gap: 8px;">
                        <i class="far fa-edit btn-edit" style="cursor:pointer;" onclick="openEditModal(${id})" title="Editar"></i>
                        <span class="btn-delete ${disabledClass}" style="cursor:${hasReservas ? 'not-allowed' : 'pointer'}; ${hasReservas ? 'opacity:0.4;' : ''}" ${deleteOnClick} title="${deleteTitle}">
                            <i class="far fa-trash-alt"></i>
                        </span>
                    </div>
                </td>
            </tr>`;
        }).join('');
    };

    // 3. Buscador
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const filtered = allServices.filter(s =>
                (s.nombre || '').toLowerCase().includes(term) ||
                (s.tipo || '').toLowerCase().includes(term)
            );
            renderTable(filtered);
        });
    }

    // 4. Botón Nuevo Servicio
    if (btnNewService) {
        btnNewService.addEventListener('click', () => {
            document.getElementById('modal-title').textContent = "Registrar Nuevo Servicio";
            formService.reset();
            document.getElementById('service-id').value = "";
            document.getElementById('service-name').value = "";
            document.getElementById('service-type').value = "";
            document.getElementById('service-cost').value = "";
            document.getElementById('service-description').value = "";
            window.openModal();
        });
    }

    // 5. Formulario Guardar/Actualizar
    if (formService) {
        formService.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const submitBtn = formService.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.innerHTML;
            
            // Deshabilitar botón para evitar doble clic
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';

            const coste = parseFloat(document.getElementById('service-cost').value);
            if (coste < 0 || isNaN(coste)) {
                Swal.fire('Error', 'El costo debe ser un número válido y no puede ser negativo.', 'error');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
                return;
            }

            const nombre = document.getElementById('service-name').value.trim();
            const tipo = document.getElementById('service-type').value;
            
            if (!nombre) {
                Swal.fire('Error', 'El nombre del servicio es obligatorio.', 'error');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
                return;
            }
            
            if (!tipo) {
                Swal.fire('Error', 'Debe seleccionar una categoría.', 'error');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
                return;
            }

            const serviceData = {
                id_servicio: document.getElementById('service-id').value || null,
                nombre_servicio: nombre,
                tipo_servicio: tipo,
                coste_servicio: coste,
                descripcion_servicio: document.getElementById('service-description').value.trim()
            };

            try {
                const isEdit = serviceData.id_servicio && serviceData.id_servicio !== '';
                const url = isEdit ? '/Servicios/ActualizarServicio' : '/Servicios/CrearServicio';
                
                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(serviceData)
                });
                
                const result = await response.json();
                
                // Cerrar modal del formulario primero
                window.closeModal();
                
                if (result.success) {
                    Swal.fire({
                        icon: 'success',
                        title: '¡Éxito!',
                        text: result.message || (isEdit ? 'Servicio actualizado correctamente' : 'Servicio creado exitosamente'),
                        confirmButtonColor: '#10b981',
                        confirmButtonText: 'Aceptar',
                        allowOutsideClick: false
                    }).then(() => {
                        fetchServices();
                    });
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: result.message || 'No se pudo completar la operación',
                        confirmButtonColor: '#ef4444',
                        confirmButtonText: 'Aceptar',
                        allowOutsideClick: false
                    });
                }
            } catch (error) {
                console.error("Error:", error);
                window.closeModal();
                Swal.fire({
                    icon: 'error',
                    title: 'Error de conexión',
                    text: 'No se pudo conectar con el servidor. Intente nuevamente.',
                    confirmButtonColor: '#ef4444',
                    confirmButtonText: 'Aceptar',
                    allowOutsideClick: false
                });
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
            }
        });
    }

    // 6. Confirmar Eliminación
    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', async () => {
            if (!serviceIdToDelete) return;

            const btn = confirmDeleteBtn;
            const originalText = btn.textContent;
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';

            try {
                const response = await fetch(`/Servicios/EliminarServicio/${serviceIdToDelete}`, { 
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                });
                const data = await response.json();
                
                // Siempre cerrar el modal de confirmación primero
                window.closeDeleteModal();
                
                if (data.success) {
                    Swal.fire({
                        icon: 'success',
                        title: '¡Eliminado!',
                        text: data.message || 'Servicio eliminado correctamente',
                        confirmButtonColor: '#10b981',
                        confirmButtonText: 'Aceptar',
                        allowOutsideClick: false
                    }).then(() => {
                        fetchServices();
                    });
                } else {
                    // Verificar si es un error de servicio enlazado
                    const esErrorEnlazado = data.message && data.message.includes('asociado');
                    
                    Swal.fire({
                        icon: esErrorEnlazado ? 'warning' : 'error',
                        title: esErrorEnlazado ? 'Servicio enlazado' : 'Error',
                        text: data.message || 'No se pudo eliminar el servicio',
                        confirmButtonColor: esErrorEnlazado ? '#f59e0b' : '#ef4444',
                        confirmButtonText: 'Entendido',
                        allowOutsideClick: false
                    });
                }
            } catch (error) {
                console.error("Error:", error);
                window.closeDeleteModal();
                Swal.fire({
                    icon: 'error',
                    title: 'Error de conexión',
                    text: 'No se pudo conectar con el servidor. Intente nuevamente.',
                    confirmButtonColor: '#ef4444',
                    confirmButtonText: 'Entendido',
                    allowOutsideClick: false
                });
            } finally {
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });
    }

    // Cerrar modal al hacer clic fuera
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });

    // Cerrar modal con Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay.active').forEach(modal => {
                modal.classList.remove('active');
            });
        }
    });

    // Inicializar datos
    fetchServices();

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
