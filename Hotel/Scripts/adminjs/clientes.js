document.addEventListener('DOMContentLoaded', () => {
    const tableBody = document.getElementById('clients-body');
    const dateElement = document.getElementById('current-date');
    const searchInput = document.querySelector('.search-input-wrapper input');

    // === 1. INICIALIZACI�N DE UI ===
    if (dateElement) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateElement.textContent = new Date().toLocaleDateString('es-ES', options);
    }

    // Crear Contenedor de Toasts y Modal si no existen
    if (!document.querySelector('.toast-container')) {
        const container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    createConfirmationModal();

    // === 2. CARGA DE DATOS (FETCH) ===
    fetch('/api/usuarios/listarHuespedes')
        .then(response => {
            if (!response.ok) throw new Error("Error en la respuesta");
            return response.json();
        })
        .then(data => {
            window.clientesFullData = data.Lista; // Guardar para filtros y b�squeda
            renderTable(data.Lista);
            updateDashboardStats(data);
        })
        .catch(err => {
            showToast("Error al conectar con el servidor", "error");
            console.error(err);
        });

    // === 3. FUNCIONES PRINCIPALES ===

    function updateDashboardStats(stats) {
        const values = document.querySelectorAll('.summary-card .summary-value');
        if (values.length >= 4) {
            values[0].textContent = stats.Total;
            values[1].textContent = stats.Activos;
            values[2].textContent = stats.Inactivos;
            values[3].textContent = stats.IngresosTotales;
        }
        const countLabel = document.querySelector('.results-count');
        if (countLabel) countLabel.textContent = `${stats.Total} clientes`;
    }

    const renderTable = (data) => {
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 40px;">No hay clientes registrados</td></tr>';
            return;
        }

        tableBody.innerHTML = data.map(c => {
            const hasReservations = c.res > 0;
            const disabledClass = hasReservations ? 'disabled-btn' : '';
            const disabledAttr = hasReservations ? 'disabled' : '';
            const reservationsMessage = hasReservations ? `No disponible: ${c.res} reserva(s) activa(s)` : '';
            const toggleTitle = hasReservations 
                ? reservationsMessage 
                : (c.estado === 'Activo' ? 'Desactivar' : 'Activar');
            const deleteTitle = hasReservations ? reservationsMessage : 'Eliminar';

            return `
            <tr data-email="${c.email}" data-reservations="${c.res}">
                <td>
                    <div class="client-cell">
                        <div class="client-avatar" style="background: ${c.color}">${c.initials}</div>
                        <span class="client-name">${c.nombre}</span>
                    </div>
                </td>
                <td>
                    <div class="contact-info">
                        <span class="email">${c.email}</span>
                        <span class="phone">${c.telf || 'Sin teléfono'}</span>
                    </div>
                </td>
                <td>
                    <span class="bookings-count ${hasReservations ? 'has-reservations' : ''}">${c.res}</span>
                    ${hasReservations ? '<i class="fas fa-lock reservations-lock" title="Tiene reservas activas"></i>' : ''}
                </td>
                <td><span class="total-spent">${c.gasto}</span></td>
                <td><span class="status-badge ${c.estado.toLowerCase()}">${c.estado}</span></td>
                <td>
                    <div class="action-btns">
                        <button class="btn-view" title="Ver detalles"><i class="far fa-eye"></i></button>
                        <button class="btn-toggle ${disabledClass}" ${disabledAttr} title="${toggleTitle}"><i class="fas ${c.estado === 'Activo' ? 'fa-toggle-on' : 'fa-toggle-off'}"></i></button>
                        <button class="btn-delete ${disabledClass}" ${disabledAttr} title="${deleteTitle}"><i class="far fa-trash-can"></i></button>
                    </div>
                </td>
            </tr>
        `}).join('');

        attachActionEvents();
    };

    // Funci�n para manejar los clics en los botones de la tabla
    function attachActionEvents() {
        // --- L�GICA DE ALTERNAR ESTADO ---
        document.querySelectorAll('.btn-toggle:not(.disabled-btn)').forEach(btn => {
            btn.onclick = (e) => {
                const row = e.target.closest('tr');
                const email = row.querySelector('.email').textContent;
                const nombre = row.querySelector('.client-name').textContent;
                const badge = row.querySelector('.status-badge');
                const icon = btn.querySelector('i');

                const estadoActual = badge.textContent.trim();
                const accion = estadoActual === 'Activo' ? 'desactivar' : 'activar';

                const tituloUnicode = `\u00BFEst\u00E1s seguro?`;
                const mensajeUnicode = `\u00BFEst\u00E1s seguro de que deseas ${accion} al usuario ${nombre}?`;

                confirmAction(mensajeUnicode, () => {
                    fetch('/api/usuarios/cambiarEstado', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email: email })
                    })
                        .then(response => {
                            if (!response.ok) throw new Error("Error");
                            return response.json();
                        })
                        .then(res => {
                            const nuevoEstado = res.nuevoEstado;
                            badge.className = `status-badge ${nuevoEstado.toLowerCase()}`;
                            badge.textContent = nuevoEstado;
                            icon.className = `fas ${nuevoEstado === 'Activo' ? 'fa-toggle-on' : 'fa-toggle-off'}`;

                            const clienteData = window.clientesFullData.find(c => c.email === email);
                            if (clienteData) clienteData.estado = nuevoEstado;

                            recalculateDashboardStats();
                            showToast(`Usuario ${nuevoEstado}`, "success");
                        })
                        .catch(() => showToast("Error en el proceso", "error"));
                }, tituloUnicode);
            };
        });

        // --- L�GICA DE ELIMINAR ---
        document.querySelectorAll('.btn-delete:not(.disabled-btn)').forEach(btn => {
            btn.onclick = (e) => {
                const row = e.target.closest('tr');
                const email = row.querySelector('.email').textContent;
                const nombre = row.querySelector('.client-name').textContent;

                // T�tulos y mensajes con Unicode para evitar los rombos negros
                const tituloEliminar = `\u00BFEst\u00E1s seguro?`;
                const mensajeEliminar = `\u00BFEst\u00E1s seguro de que deseas eliminar permanentemente a ${nombre}?`;

                confirmAction(mensajeEliminar, () => {
                    // Petici�n al endpoint que creamos en el controlador
                    fetch(`/api/usuarios/eliminarUsuario?email=${email}`, {
                        method: 'DELETE'
                    })
                        .then(response => {
                            if (!response.ok) throw new Error("Error al eliminar");

                            // Animaci�n de salida: la fila se desliza y desaparece
                            row.style.transition = 'all 0.4s ease';
                            row.style.opacity = '0';
                            row.style.transform = 'translateX(20px)';

                            setTimeout(() => {
                                // 1. Remover f�sicamente de la tabla
                                row.remove();

                                // 2. Actualizar la fuente de datos local (importante para filtros/b�squeda)
                                window.clientesFullData = window.clientesFullData.filter(c => c.email !== email);

                                // 3. Actualizar contadores del Dashboard
                                updateDashboardAfterDelete();

                                showToast("Usuario eliminado correctamente", "success");
                            }, 400);
                        })
                        .catch(err => {
                            showToast("No se pudo eliminar el usuario", "error");
                            console.error(err);
                        });
                }, tituloEliminar);
            };
        });

        document.querySelectorAll('.btn-view').forEach(btn => {
            btn.onclick = (e) => {
                const row = e.target.closest('tr');
                const email = row.querySelector('.email').textContent;
                const cliente = window.clientesFullData.find(c => c.email === email);
                if (cliente) {
                    abrirModalDetalles(cliente);
                }
            };
        });

    }

    // === 4. FILTROS Y B�SQUEDA ===
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const filtered = window.clientesFullData.filter(c =>
                c.nombre.toLowerCase().includes(term) || 
                c.email.toLowerCase().includes(term) ||
                (c.telf && c.telf.toLowerCase().includes(term))
            );
            renderTable(filtered);
        });
    }

    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const filter = btn.dataset.filter;
            const filtered = filter === 'todos'
                ? window.clientesFullData
                : window.clientesFullData.filter(c => c.estado.toLowerCase() === filter);
            renderTable(filtered);
        });
    });

    // === 5. FUNCIONES AUXILIARES (Toast, Modal, etc.) ===
    function showToast(message, type = 'success') {
        const container = document.querySelector('.toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<i class="fas fa-info-circle"></i><span>${message}</span>`;
        container.appendChild(toast);
        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3000);
    }

    function createConfirmationModal() {
        if (document.getElementById('delete-modal')) return;

        // T�tulo inicial con Unicode para evitar errores de renderizado
        const tituloPorDefecto = `\u00BFEst\u00E1s seguro?`;

        document.body.insertAdjacentHTML('beforeend', `
        <div class="modal-overlay" id="delete-modal">
            <div class="modal-content">
                <h3 id="modal-title">${tituloPorDefecto}</h3>
                <p id="modal-message"></p>
                <div class="modal-actions">
                    <button class="modal-btn btn-cancel" id="btn-modal-cancel">Cancelar</button>
                    <button class="modal-btn btn-confirm-delete" id="btn-modal-confirm">Confirmar</button>
                </div>
            </div>
        </div>`);

        document.getElementById('btn-modal-cancel').onclick = () =>
            document.getElementById('delete-modal').classList.remove('active');
    }

    function confirmAction(message, onConfirm, customTitle = null, isDelete = false) {
        const modal = document.getElementById('delete-modal');
        const titleElement = document.getElementById('modal-title');
        const confirmBtn = document.getElementById('btn-modal-confirm');
        const messageBox = document.getElementById('modal-message');

        // 1. Resetear el t�tulo (si no hay custom, usa el gen�rico)
        titleElement.textContent = customTitle || `\u00BFEst\u00E1s seguro?`;

        // 2. Limpiar el contenido (Crucial para que no se queden restos del formulario de detalles)
        messageBox.innerHTML = `<p>${message}</p>`;

        // 3. Forzar el color del bot�n seg�n la acci�n
        // Si isDelete es true -> Rojo. Si es false -> Verde.
        if (isDelete) {
            confirmBtn.className = "modal-btn btn-confirm-delete";
        } else {
            confirmBtn.className = "modal-btn btn-save";
        }

        confirmBtn.textContent = "Confirmar";
        modal.classList.add('active');

        // 4. Asignar el evento de confirmaci�n
        confirmBtn.onclick = () => {
            modal.classList.remove('active');
            onConfirm();
        };
    }

    function recalculateDashboardStats() {
        const activos = window.clientesFullData.filter(c => c.estado === 'Activo').length;
        const inactivos = window.clientesFullData.filter(c => c.estado === 'Inactivo').length;
        const values = document.querySelectorAll('.summary-card .summary-value');
        if (values.length >= 4) {
            values[0].textContent = window.clientesFullData.length;
            values[1].textContent = activos;
            values[2].textContent = inactivos;
        }
    }

    function updateDashboardAfterDelete() {
        const values = document.querySelectorAll('.summary-card .summary-value');
        if (values.length > 0) {
            values[0].textContent = window.clientesFullData.length;
            recalculateDashboardStats();
        }

        const countLabel = document.querySelector('.results-count');
        if (countLabel) countLabel.textContent = `${window.clientesFullData.length} clientes`;
    }

    function abrirModalDetalles(cliente) {
        const modal = document.getElementById('delete-modal');
        const confirmBtn = document.getElementById('btn-modal-confirm');
        const messageBox = document.getElementById('modal-message');
        const titleElement = document.getElementById('modal-title');

        // "Detalles del Cliente"
        titleElement.textContent = `Detalles del Cliente`;

        messageBox.innerHTML = `
    <div class="modal-form-grid">
        <div class="form-group">
            <label style="color: #6b7280 !important; font-weight: 600;">Nombre Completo</label>
            <input type="text" value="${cliente.nombre}" 
                disabled tabindex="-1" 
                style="pointer-events: none !important; user-select: none !important; cursor: default !important; background-color: #f3f4f6 !important; color: #4b5563 !important; border: 1px solid #d1d5db !important; opacity: 1 !important; -webkit-text-fill-color: #4b5563 !important;">
        </div>
        <div class="form-group">
            <label style="color: #6b7280 !important; font-weight: 600;">Correo Electr\u00F3nico</label>
            <input type="text" value="${cliente.email}" 
                disabled tabindex="-1" 
                style="pointer-events: none !important; user-select: none !important; cursor: default !important; background-color: #f3f4f6 !important; color: #4b5563 !important; border: 1px solid #d1d5db !important; opacity: 1 !important; -webkit-text-fill-color: #4b5563 !important;">
        </div>
        <div class="form-divider" style="grid-column: 1 / -1; border-top: 1px solid #e5e7eb; margin: 15px 0;"></div>
        
        <div class="form-group editable-field">
            <label style="color: #111827 !important; font-weight: 700;">Tipo de Documento</label>
            <select id="edit-tipo-id" 
                style="border: 2px solid #ef4444 !important; background-color: white !important; border-radius: 6px !important; padding: 5px !important; transition: border-color 0.3s ease;">
                <option value="CC" ${cliente.tipo_id === 'CC' ? 'selected' : ''}>C\u00E9dula de Ciudadan\u00EDa</option>
                <option value="CE" ${cliente.tipo_id === 'CE' ? 'selected' : ''}>C\u00E9dula de Extranjer\u00EDa</option>
                <option value="Pasaporte" ${cliente.tipo_id === 'Pasaporte' ? 'selected' : ''}>Pasaporte</option>
            </select>
        </div>
        <div class="form-group editable-field">
            <label style="color: #111827 !important; font-weight: 700;">N\u00FAmero de Identificaci\u00F3n</label>
            <input type="text" id="edit-numero-id" value="${cliente.numero_id || ''}" 
                style="border: 2px solid #ef4444 !important; background-color: white !important; border-radius: 6px !important; padding: 5px !important; transition: border-color 0.3s ease;">
        </div>

        <div class="form-group" style="grid-column: 1 / -1;">
            <label style="color: #6b7280 !important; font-weight: 600;">Rol en Sistema</label>
            <input type="text" value="${cliente.rol}" 
                disabled tabindex="-1" 
                style="pointer-events: none !important; user-select: none !important; cursor: default !important; background-color: #f3f4f6 !important; color: #4b5563 !important; border: 1px solid #d1d5db !important; opacity: 1 !important; -webkit-text-fill-color: #4b5563 !important;">
        </div>
    </div>
`;

        // --- L�GICA DE CAMBIO DE COLOR ---
        const inputsEditables = [
            { el: document.getElementById('edit-tipo-id'), original: cliente.tipo_id },
            { el: document.getElementById('edit-numero-id'), original: cliente.numero_id || '' }
        ];

        inputsEditables.forEach(item => {
            item.el.addEventListener('input', () => {
                // Si el valor actual es distinto al original, ponemos borde verde, si no, rojo.
                if (item.el.value !== item.original) {
                    item.el.style.setProperty('border-color', '#10b981', 'important'); // Verde
                } else {
                    item.el.style.setProperty('border-color', '#ef4444', 'important'); // Rojo
                }
            });
        });

        // Botones con colores actualizados (Verde para Guardar, Rojo para Cancelar)
        confirmBtn.textContent = "Confirmar";
        confirmBtn.className = "modal-btn btn-save";

        const cancelBtn = document.getElementById('btn-modal-cancel');
        cancelBtn.className = "modal-btn btn-cancel";

        modal.classList.add('active');

        confirmBtn.onclick = () => {
            // 1. Obtener los elementos para asegurar que existen
            const tipoIdElement = document.getElementById('edit-tipo-id');
            const numeroIdElement = document.getElementById('edit-numero-id');

            if (!tipoIdElement || !numeroIdElement) {
                showToast("Error: No se pudieron encontrar los campos de edici�n.", "error");
                return;
            }

            // 2. Construir el objeto validando nombres (IMPORTANTE: email vs correo_usuario)
            const updatedData = {
                email: cliente.email || cliente.correo_usuario,
                tipo_id: tipoIdElement.value,
                numero_id: numeroIdElement.value
            };

            // 3. Validaci�n de seguridad antes de enviar (Evita el Error 400/500)
            if (!updatedData.email || updatedData.email === "undefined") {
                showToast("Error: No se pudo identificar el correo del usuario.", "error");
                console.error("El objeto cliente no tiene email:", cliente);
                return;
            }

            // 4. Petici�n al servidor
            fetch('/api/usuarios/actualizarDetalles', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedData)
            })
                .then(res => {
                    if (!res.ok) throw new Error("Error en el servidor");
                    return res.json();
                })
                .then(() => {
                    showToast("Cliente actualizado con \u00E9xito", "success");
                    modal.classList.remove('active');

                    // Actualizar datos locales para que si vuelves a abrir el modal, ya no sea 'undefined'
                    cliente.tipo_id = updatedData.tipo_id;
                    cliente.numero_id = updatedData.numero_id;

                    // Actualizar visualmente la tabla si fuera necesario (opcional)
                    // renderTable(window.clientesFullData); 
                })
                .catch((err) => {
                    console.error(err);
                    showToast("Error al actualizar los datos en el servidor", "error");
                });
        };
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