document.addEventListener('DOMContentLoaded', function () {
    initTabs();
    initGallery();
    initFavorite();
    initExtraServices(); // Maneja checkboxes y suma de servicios extra
    initReserveModal();  // Botón Reservar → modal dinámico → controlador → pago
    initNavDropdowns();  // Dropdowns de navbar (notificaciones, perfil)
    initLucide();
});

function initLucide() {
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', function () {
            const targetTab = this.dataset.tab;

            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanels.forEach(p => p.classList.remove('active'));

            this.classList.add('active');
            document.getElementById(targetTab).classList.add('active');
        });
    });
}

function initGallery() {
    const thumbnails = document.querySelectorAll('.thumbnail');
    const mainImage = document.getElementById('detalle-main-image');

    thumbnails.forEach(thumb => {
        thumb.addEventListener('click', function () {
            const newSrc = this.dataset.src;
            const newAlt = this.querySelector('img').alt;

            mainImage.src = newSrc;
            mainImage.alt = newAlt;

            thumbnails.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

function initFavorite() {
    const favoriteBtn = document.getElementById('btn-favorite');

    if (favoriteBtn) {
        favoriteBtn.addEventListener('click', function () {
            this.classList.toggle('active');
            const icon = this.querySelector('i');

            if (this.classList.contains('active')) {
                icon.setAttribute('data-lucide', 'heart');
                showNotification('Agregado a favoritos', 'success');
            } else {
                icon.setAttribute('data-lucide', 'heart');
                showNotification('Eliminado de favoritos', 'info');
            }

            initLucide();
        });
    }
}

/* ═════════════════════════════════════════════════=
   BOTÓN RESERVAR → MODAL → CONTROLADOR → PAGO
   ══════════════════════════════════════════════════ */

function initReserveModal() {
    const reserveBtn = document.getElementById('reserve-btn');
    if (!reserveBtn) return;

    reserveBtn.addEventListener('click', function () {
        abrirModalReserva();
    });
}

/**
 * Abre el modal de reserva con campos de fechas y huéspedes.
 * Los datos de habitación se leen del DOM de la página detalle.
 */
function abrirModalReserva() {
    // Extraer info de la habitación desde el DOM
    const nombreHab = document.getElementById('hero-title')?.textContent.trim() || 'Habitación';
    const catHab = document.getElementById('hero-cat')?.textContent.trim() || 'Habitación';
    const ratingHab = document.getElementById('hero-rating')?.textContent.trim() || '5.0';
    const imgHab = document.getElementById('hero-img')?.src || '';
    const precioText = document.getElementById('reserve-price')?.textContent || '$0';
    const precioNum = parseFloat(precioText.replace(/[$,]/g, '')) || 0;

    // Precio base (sin los extras que ya pudieron haberse sumado)
    // Se toma el precio original de la habitación del data attribute si existe,
    // o intentamos usar el valor del DOM sin extras.
    const basePriceAttr = document.getElementById('reserve-price')?.dataset.basePrice;
    const precioBase = basePriceAttr ? parseFloat(basePriceAttr) : precioNum;

    // Servicios extra seleccionados
    const serviciosExtra = obtenerServiciosExtra();

    // Capacidad de la habitación
    const capacidadHab = parseInt(document.getElementById('reserve-btn')?.dataset.capacidad) || 2;

    // Fecha mínima = hoy
    const hoy = new Date().toISOString().split('T')[0];

    // Fecha máxima = hoy + 60 días
    const maxDias = 60;
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + maxDias);
    const fechaMax = maxDate.toISOString().split('T')[0];

    const overlay = document.createElement('div');
    overlay.id = 'reserva-modal-overlay';
    overlay.innerHTML = `
        <div class="reserva-modal-backdrop" id="reserva-modal-backdrop"></div>
        <div class="reserva-modal-box" id="reserva-modal-box" role="dialog" aria-modal="true">
            <!-- Cerrar -->
            <button class="reserva-modal-close" id="reserva-modal-close" aria-label="Cerrar">
                <i data-lucide="x"></i>
            </button>

            <!-- Encabezado -->
            <div class="reserva-modal-header">
                <div class="reserva-modal-icon">
                    <i data-lucide="calendar-check"></i>
                </div>
                <div>
                    <h2 class="reserva-modal-title">Completa tu Reserva</h2>
                    <p class="reserva-modal-sub">${nombreHab}</p>
                </div>
            </div>

            <!-- Formulario -->
            <form id="form-reserva-modal">

                <!-- Fechas -->
                <div class="reserva-form-grid">
                    <div class="reserva-form-field">
                        <label class="reserva-label">
                            <i data-lucide="calendar-check"></i> Fecha de entrada
                        </label>
                        <input type="date" id="modal-checkin" class="reserva-input"
                               min="${hoy}" max="${fechaMax}" required>
                        <span class="reserva-error-msg" id="checkin-error"></span>
                    </div>
                    <div class="reserva-form-field">
                        <label class="reserva-label">
                            <i data-lucide="calendar-x"></i> Fecha de salida
                        </label>
                        <input type="date" id="modal-checkout" class="reserva-input"
                               min="${hoy}" max="${fechaMax}" required>
                        <span class="reserva-error-msg" id="checkout-error"></span>
                    </div>
                </div>

                <!-- Huéspedes -->
                <div class="reserva-form-field" style="margin-bottom:1rem">
                    <label class="reserva-label">
                        <i data-lucide="users"></i> Número de huéspedes
                    </label>
                    <select id="modal-huespedes" class="reserva-input">
                        ${generarOpcionesHuespedes(capacidadHab)}
                    </select>
                </div>

                <!-- Resumen de precio dinámico -->
                <div class="reserva-precio-resumen" id="reserva-precio-resumen">
                    <div class="reserva-precio-row">
                        <span class="reserva-precio-label">Precio por noche</span>
                        <span class="reserva-precio-value">${formatPrecio(precioBase)}</span>
                    </div>
                    <div class="reserva-precio-row" id="modal-extras-row"
                         style="${serviciosExtra.length > 0 ? '' : 'display:none'}">
                        <span class="reserva-precio-label">Servicios adicionales</span>
                        <span class="reserva-precio-value">${formatPrecio(serviciosExtra.reduce((a, s) => a + s.precio, 0))}</span>
                    </div>
                    <div class="reserva-precio-row" id="modal-noches-row" style="display:none">
                        <span class="reserva-precio-label">Subtotal habitación</span>
                        <span class="reserva-precio-value" id="modal-subtotal-hab">—</span>
                    </div>
                    <div class="reserva-precio-divider"></div>
                    <div class="reserva-precio-row reserva-precio-total">
                        <span>Total estimado (sin IVA)</span>
                        <span id="modal-total-estimado">Selecciona fechas</span>
                    </div>
                </div>

                <!-- Botón ir a pagar -->
                <button type="submit" class="reserva-btn-pagar" id="reserva-btn-pagar">
                    <i data-lucide="credit-card"></i>
                    Ir a Pagar
                </button>

                <p class="reserva-modal-note">
                    <i data-lucide="shield-check"></i>
                    El cobro se realizará en el proceso de pago de forma segura.
                </p>
            </form>
        </div>
    `;

    // Inyectar estilos del modal (inline para no requerir archivo extra)
    injectModalStyles();

    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';
    initLucide();

    // Cerrar al hacer clic en backdrop
    document.getElementById('reserva-modal-backdrop').addEventListener('click', cerrarModalReserva);
    document.getElementById('reserva-modal-close').addEventListener('click', cerrarModalReserva);

    // Actualizar resumen cuando cambian las fechas
    const checkinInput = document.getElementById('modal-checkin');
    const checkoutInput = document.getElementById('modal-checkout');

    function actualizarResumen() {
        const ci = checkinInput.value;
        const co = checkoutInput.value;
        if (!ci || !co || co <= ci) {
            setElText('modal-total-estimado', 'Selecciona fechas válidas');
            const nr = document.getElementById('modal-noches-row');
            if (nr) nr.style.display = 'none';
            return;
        }
        const noches = Math.round((new Date(co) - new Date(ci)) / 86400000);
        const subtotalHab = precioBase * noches;
        const extrasSum = serviciosExtra.reduce((a, s) => a + s.precio, 0);
        const totalSinIVA = subtotalHab + extrasSum;

        const nr = document.getElementById('modal-noches-row');
        if (nr) nr.style.display = 'flex';

        setElText('modal-subtotal-hab', `${formatPrecio(precioBase)} × ${noches} noche${noches !== 1 ? 's' : ''}  =  ${formatPrecio(subtotalHab)}`);
        setElText('modal-total-estimado', formatPrecio(totalSinIVA));
    }

    checkinInput.addEventListener('change', function () {
        clearAllDateErrors();
        
        if (checkoutInput.value && checkoutInput.value <= this.value) {
            checkoutInput.value = '';
            setInputError('modal-checkout', 'checkout-error', 'La salida debe ser posterior a la entrada');
        }
        checkoutInput.min = this.value;
        actualizarResumen();
    });

    checkoutInput.addEventListener('change', function () {
        clearAllDateErrors();
        
        if (checkinInput.value && this.value <= checkinInput.value) {
            setInputError('modal-checkout', 'checkout-error', 'La salida debe ser posterior a la entrada');
        }
        actualizarResumen();
    });

    // Submit del formulario → guardar en sessionStorage y redirigir
    document.getElementById('form-reserva-modal').addEventListener('submit', function (e) {
        e.preventDefault();

        const ci = checkinInput.value;
        const co = checkoutInput.value;

        let hasError = false;

        if (!ci) {
            setInputError('modal-checkin', 'checkin-error', 'Selecciona una fecha de entrada');
            hasError = true;
        } else {
            clearInputError('modal-checkin', 'checkin-error');
        }

        if (!co) {
            setInputError('modal-checkout', 'checkout-error', 'Selecciona una fecha de salida');
            hasError = true;
        } else {
            clearInputError('modal-checkout', 'checkout-error');
        }

        if (ci && co && co <= ci) {
            setInputError('modal-checkin', 'checkin-error', '');
            setInputError('modal-checkout', 'checkout-error', 'La salida debe ser posterior a la entrada');
            hasError = true;
        }

        if (hasError) {
            return;
        }

        const noches = Math.round((new Date(co) - new Date(ci)) / 86400000);
        const huespedesNum = document.getElementById('modal-huespedes').value;
        const capacidadMax = parseInt(document.getElementById('reserve-btn')?.dataset.capacidad) || 2;

        if (parseInt(huespedesNum) > capacidadMax) {
            mostrarToastDetalle(`Esta habitación solo acepta máximo ${capacidadMax} huéspedes`, 'error');
            return;
        }

        const huespedes = huespedesNum + ' huésped' + (parseInt(huespedesNum) > 1 ? 'es' : '');
        const serviciosExtra = obtenerServiciosExtra();

        const btnPagar = document.getElementById('reserva-btn-pagar');
        btnPagar.disabled = true;
        btnPagar.innerHTML = '<i data-lucide="loader-2" class="spin"></i> Procesando...';
        initLucide();

        // AJAX para guardar en TempData (Servidor)
        const formData = {
            id_habitacion: parseInt(document.getElementById('id_habitacion').value),
            fecha_entrada: ci,
            fecha_salida: co
        };

        $.ajax({
            url: '/habitaciones/ConfirmarReserva',
            type: 'POST',
            data: formData,
            success: function (response) {
                if (response.success) {
                    // Guardar para UI (Cliente)
                    const reserva = {
                        habitacionId: formData.id_habitacion,
                        habitacionNombre: nombreHab,
                        habitacionCat: catHab,
                        habitacionImg: imgHab,
                        habitacionRating: ratingHab,
                        precioPorNoche: precioBase,
                        checkin: ci,
                        checkout: co,
                        noches: noches,
                        huespedes: huespedes,
                        serviciosExtra: serviciosExtra,
                    };
                    sessionStorage.setItem('hotelapp_reserva', JSON.stringify(reserva));
                    
                    window.location.href = response.redirectUrl;
                } else {
                    showError('Error', response.message || 'Error al procesar la reserva');
                    btnPagar.disabled = false;
                    btnPagar.innerHTML = '<i data-lucide="credit-card"></i> Ir a Pagar';
                    initLucide();
                }
            },
            error: function () {
                showError('Error de conexión', 'No se pudo conectar con el servidor. Verifica tu conexión a internet.');
                btnPagar.disabled = false;
                btnPagar.innerHTML = '<i data-lucide="credit-card"></i> Ir a Pagar';
                initLucide();
            }
        });
    });
}

/** Lee los servicios extra actualmente seleccionados de los checkboxes */
function obtenerServiciosExtra() {
    const checkboxes = document.querySelectorAll('.service-checkbox:checked');
    const extras = [];
    checkboxes.forEach(cb => {
        extras.push({
            nombre: cb.dataset.name || 'Servicio adicional',
            precio: parseFloat(cb.dataset.price) || 0,
        });
    });
    return extras;
}

function formatPrecio(num) {
    return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 0 });
}

function setElText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

function generarOpcionesHuespedes(capacidad) {
    let opciones = '';
    for (let i = 1; i <= capacidad; i++) {
        const selected = i === 2 ? 'selected' : '';
        opciones += `<option value="${i}" ${selected}>${i} huésped${i > 1 ? 'es' : ''}</option>`;
    }
    return opciones;
}

function setInputError(inputId, msgId, message) {
    const input = document.getElementById(inputId);
    const msg = document.getElementById(msgId);
    if (input && msg) {
        input.classList.add('error');
        msg.textContent = message;
        msg.classList.add('show');
    }
}

function clearInputError(inputId, msgId) {
    const input = document.getElementById(inputId);
    const msg = document.getElementById(msgId);
    if (input && msg) {
        input.classList.remove('error');
        msg.classList.remove('show');
    }
}

function clearAllDateErrors() {
    clearInputError('modal-checkin', 'checkin-error');
    clearInputError('modal-checkout', 'checkout-error');
}

function cerrarModalReserva() {
    const overlay = document.getElementById('reserva-modal-overlay');
    if (overlay) overlay.remove();
    document.body.style.overflow = '';
    clearAllDateErrors();
}

/** Inyecta los estilos del modal de reserva una sola vez */
function injectModalStyles() {
    if (document.getElementById('reserva-modal-styles')) return;
    const style = document.createElement('style');
    style.id = 'reserva-modal-styles';
    style.textContent = `
        #reserva-modal-overlay {
            position: fixed;
            inset: 0;
            z-index: 9999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 1rem;
        }
        .reserva-modal-backdrop {
            position: absolute;
            inset: 0;
            background: rgba(15,23,42,0.65);
            backdrop-filter: blur(6px);
        }
        .reserva-modal-box {
            position: relative;
            background: white;
            border-radius: 20px;
            padding: 2rem;
            width: 100%;
            max-width: 520px;
            box-shadow: 0 25px 50px rgba(0,0,0,0.25);
            animation: slideUpModal 0.35s cubic-bezier(.34,1.56,.64,1);
            max-height: 90vh;
            overflow-y: auto;
        }
        @keyframes slideUpModal {
            from { transform: translateY(40px); opacity: 0; }
            to   { transform: translateY(0);    opacity: 1; }
        }
        .reserva-modal-close {
            position: absolute;
            top: 1rem;
            right: 1rem;
            width: 36px;
            height: 36px;
            border: 1.5px solid var(--gray-200);
            border-radius: 50%;
            background: white;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            color: var(--gray-500);
            transition: all 0.2s;
        }
        .reserva-modal-close:hover { background: var(--gray-100); color: var(--danger); }
        .reserva-modal-close i { width: 16px; height: 16px; }
        .reserva-modal-header {
            display: flex;
            align-items: center;
            gap: 1rem;
            margin-bottom: 1.5rem;
        }
        .reserva-modal-icon {
            width: 52px; height: 52px;
            background: linear-gradient(135deg, var(--primary), var(--primary-light));
            border-radius: 14px;
            display: flex; align-items: center; justify-content: center;
            color: white; flex-shrink: 0;
        }
        .reserva-modal-icon i { width: 24px; height: 24px; }
        .reserva-modal-title {
            font-family: 'Poppins', sans-serif;
            font-size: 1.25rem;
            font-weight: 700;
            color: var(--gray-900);
            margin: 0 0 0.25rem;
        }
        .reserva-modal-sub {
            font-size: 0.875rem;
            color: var(--gray-500);
            margin: 0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 280px;
        }
        .reserva-form-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 0.875rem;
            margin-bottom: 1rem;
        }
        .reserva-form-field {
            display: flex;
            flex-direction: column;
            gap: 0.375rem;
        }
        .reserva-label {
            font-size: 0.8125rem;
            font-weight: 600;
            color: var(--gray-600);
            display: flex;
            align-items: center;
            gap: 0.375rem;
        }
        .reserva-label i { width: 13px; height: 13px; color: var(--primary); }
        .reserva-input {
            padding: 0.75rem 1rem;
            border: 1.5px solid var(--gray-200);
            border-radius: 10px;
            font-size: 0.9375rem;
            font-family: 'Inter', sans-serif;
            color: var(--gray-800);
            background: var(--gray-50);
            outline: none;
            transition: all 0.2s;
            width: 100%;
        }
        .reserva-input:focus {
            border-color: var(--primary);
            background: white;
            box-shadow: 0 0 0 3px rgba(11,95,165,0.1);
        }
        .reserva-input.error {
            border-color: #EF4444 !important;
            background: #FEF2F2 !important;
            box-shadow: 0 0 0 3px rgba(239,68,68,0.1) !important;
        }
        .reserva-error-msg {
            color: #EF4444;
            font-size: 0.75rem;
            margin-top: 0.25rem;
            display: none;
            font-weight: 500;
        }
        .reserva-error-msg.show {
            display: block;
            animation: fadeInError 0.2s ease;
        }
        @keyframes fadeInError {
            from { opacity: 0; transform: translateY(-4px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .reserva-precio-resumen {
            background: linear-gradient(135deg, #f0f9ff, #e0f2fe);
            border: 1.5px solid rgba(11,95,165,0.15);
            border-radius: 12px;
            padding: 1rem 1.25rem;
            margin-bottom: 1.25rem;
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
        }
        .reserva-precio-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 0.875rem;
        }
        .reserva-precio-label { color: var(--gray-500); }
        .reserva-precio-value { font-weight: 600; color: var(--gray-700); }
        .reserva-precio-divider {
            border-top: 1px solid rgba(11,95,165,0.15);
            margin: 0.25rem 0;
        }
        .reserva-precio-total {
            font-weight: 700;
            font-size: 1rem;
            color: var(--primary);
        }
        .reserva-precio-total span:last-child {
            font-family: 'Poppins', sans-serif;
            font-size: 1.125rem;
        }
        .reserva-btn-pagar {
            width: 100%;
            padding: 0.9rem;
            background: linear-gradient(135deg, var(--primary), #1a7fd4);
            color: white;
            border: none;
            border-radius: 12px;
            font-size: 1rem;
            font-weight: 700;
            font-family: 'Inter', sans-serif;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.625rem;
            transition: all 0.25s;
            margin-bottom: 0.875rem;
        }
        .reserva-btn-pagar:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px rgba(11,95,165,0.35);
        }
        .reserva-btn-pagar i { width: 18px; height: 18px; }
        .reserva-modal-note {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.375rem;
            font-size: 0.8125rem;
            color: var(--gray-400);
            margin: 0;
        }
        .reserva-modal-note i { width: 13px; height: 13px; color: var(--success); }
        @media (max-width: 480px) {
            .reserva-modal-box {
                padding: 1.25rem;
                border-radius: 16px 16px 0 0;
                max-height: 85vh;
                margin-top: auto;
            }
            .reserva-form-grid {
                grid-template-columns: 1fr;
            }
            .reserva-modal-header {
                flex-direction: column;
                text-align: center;
            }
            .reserva-modal-sub {
                max-width: 100%;
            }
            .reserva-precio-resumen {
                padding: 0.875rem 1rem;
            }
            .reserva-btn-pagar {
                padding: 0.875rem;
            }
        }
    `;
    document.head.appendChild(style);
}

/** Toast ligero para la página de detalle */
function mostrarToastDetalle(mensaje, tipo) {
    const iconos = { error: 'alert-triangle', success: 'check-circle', info: 'info' };
    const colors = { error: '#ef4444', success: '#22c55e', info: '#3b82f6' };
    const t = document.createElement('div');
    t.style.cssText = `
        position:fixed;top:90px;right:1.5rem;
        background:white;padding:0.875rem 1.25rem;
        border-radius:12px;border-left:4px solid ${colors[tipo] || colors.info};
        box-shadow:0 10px 30px rgba(0,0,0,0.15);
        display:flex;align-items:center;gap:0.625rem;
        z-index:99999;font-size:0.875rem;
        font-family:'Inter',sans-serif;
        animation:slideInRight2 0.35s ease;
    `;
    t.innerHTML = `<i data-lucide="${iconos[tipo] || 'info'}" style="width:18px;height:18px;color:${colors[tipo] || colors.info}"></i><span style="color:#334155;font-weight:500">${mensaje}</span>`;
    document.body.appendChild(t);
    if (typeof lucide !== 'undefined') lucide.createIcons();
    setTimeout(() => t.remove(), 3500);
}

/** Muestra notificación inline pequeña */
function showNotification(message, type = 'info') {
    mostrarToastDetalle(message, type);
}

function initExtraServices() {
    const checkboxes = document.querySelectorAll('.service-checkbox');
    const reservePriceEl = document.getElementById('reserve-price');
    const itineraryContent = document.getElementById('itinerary-content');
    const itinerarySummary = document.getElementById('itinerary-summary');

    // Precio base inicial (del atributo data-base-price)
    const basePrice = parseFloat(reservePriceEl.dataset.basePrice);

    checkboxes.forEach(checkbox => {
        checkbox.addEventListener('change', function () {
            updateTotal();
        });
    });

    function updateTotal() {
        let extraTotal = 0;
        let selectedServicesHtml = '';
        let count = 0;

        checkboxes.forEach(cb => {
            if (cb.checked) {
                const price = parseFloat(cb.dataset.price);
                const name = cb.dataset.name;
                extraTotal += price;
                count++;

                selectedServicesHtml += `
                    <div class="itinerary-item" style="animation: slideIn 0.3s ease;">
                        <div class="itinerary-item-info">
                            <p class="itinerary-item-name">${name}</p>
                            <p class="itinerary-item-price">+$${price} USD</p>
                        </div>
                    </div>
                `;
            }
        });

        // Actualizar precio total en sidebar
        const finalTotal = basePrice + extraTotal;
        reservePriceEl.textContent = `$${finalTotal.toLocaleString()}`;

        // Actualizar lista en el "itinerario"
        if (count > 0) {
            itineraryContent.innerHTML = selectedServicesHtml;
            itinerarySummary.textContent = `${count} ${count === 1 ? 'servicio' : 'servicios'} adicionales`;
        } else {
            itineraryContent.innerHTML = `
                <p class="itinerary-empty">
                    <i data-lucide="inbox"></i>
                    No has seleccionado servicios adicionales.
                </p>
            `;
            itinerarySummary.textContent = '0 servicios';
            initLucide();
        }
    }
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    @keyframes slideInRight2 {
        from { transform: translateX(calc(100% + 1.5rem)); opacity: 0; }
        to   { transform: translateX(0); opacity: 1; }
    }
`;
document.head.appendChild(style);

/* ══════════════════════════════════════════════════
   DROPDOWNS NAVBAR (Notificaciones y Perfil)
   ══════════════════════════════════════════════════ */

function initNavDropdowns() {
    const wrappers = document.querySelectorAll('.nav-icon-wrapper');
    wrappers.forEach(wrapper => {
        const trigger = wrapper.querySelector('button');
        const dropdown = wrapper.querySelector('.dropdown');
        if (!trigger || !dropdown) return;

        trigger.addEventListener('click', function (e) {
            e.stopPropagation();
            const isOpen = dropdown.classList.contains('show');
            // Cerrar todos
            document.querySelectorAll('.dropdown.show').forEach(d => d.classList.remove('show'));
            if (!isOpen) dropdown.classList.add('show');
        });
    });

    // Hamburger
    const hamburger = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobile-menu');
    if (hamburger && mobileMenu) {
        hamburger.addEventListener('click', function () {
            mobileMenu.style.display = mobileMenu.style.display === 'flex' ? 'none' : 'flex';
        });
    }

    // Cerrar dropdowns al hacer clic fuera
    document.addEventListener('click', function () {
        document.querySelectorAll('.dropdown.show').forEach(d => d.classList.remove('show'));
    });
}

