/*
 * pago.js  –  Lógica del flujo de Pago y Factura
 * Hotelapp | 2026
 *
 * Responsabilidades:
 *  1. Leer los datos de reserva guardados en sessionStorage
 *  2. Poblar el resumen de reserva en la página de pago
 *  3. Manejar tabs de método de pago
 *  4. Formatear y actualizar el preview de la tarjeta en tiempo real
 *  5. Validar y enviar el formulario → simular procesamiento
 *  6. Redirigir a /cliente/factura y luego poblar la factura
 */

document.addEventListener('DOMContentLoaded', function () {
    console.log('pago.js cargado');
    
    // Inicializar lucide icons
    if (typeof lucide !== 'undefined') lucide.createIcons();

    // Detectar en qué página estamos
    const esPagina = document.body.classList.contains('pago-body') ? 'pago' :
        document.body.classList.contains('factura-body') ? 'factura' : null;
    
    console.log('Página detectada:', esPagina);

    if (esPagina === 'pago') {
        console.log('Inicializando pago...');
        initPago();
    } else if (esPagina === 'factura') {
        initFactura();
    } else {
        console.log('No se detectó página de pago o factura');
    }
});

/* ══════════════════════════════════════════════════
   UTILIDADES
   ══════════════════════════════════════════════════ */

/**
 * Recupera los datos de reserva desde sessionStorage.
 * Si no existen, devuelve un objeto de demo para que la UI no quede vacía.
 */
function getDatosReserva() {
    try {
        const raw = sessionStorage.getItem('hotelapp_reserva');
        if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }

    // Datos demo por defecto
    return {
        habitacionId: '1',
        habitacionNombre: 'Suite Presidencial Deluxe',
        habitacionCat: 'Suite',
        habitacionImg: '/hotel_presidential_suite_1772641850467.png',
        habitacionRating: '5.0',
        precioPorNoche: 1200,
        checkin: '',
        checkout: '',
        noches: 3,
        huespedes: '2 huéspedes',
        serviciosExtra: [],   // [{ nombre, precio }]
    };
}

/** Formatea un número como moneda USD */
function fmt(num) {
    return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 0 });
}

/** Muestra una notificación tipo toast */
function showToastPago(mensaje, tipo = 'info') {
    const iconos = { info: 'info', success: 'check-circle', error: 'alert-triangle' };
    const toast = document.createElement('div');
    toast.className = `toast-pago toast-${tipo}`;
    toast.innerHTML = `<i data-lucide="${iconos[tipo] || 'info'}"></i><span>${mensaje}</span>`;
    document.body.appendChild(toast);
    if (typeof lucide !== 'undefined') lucide.createIcons();

    setTimeout(() => {
        toast.style.animation = 'slideInRight 0.35s ease reverse';
        setTimeout(() => toast.remove(), 350);
    }, 3500);
}

/** Formatea una fecha ISO (YYYY-MM-DD) a formato legible */
function formatFecha(iso) {
    if (!iso) return '—';
    const [y, m, d] = iso.split('-');
    const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    return `${parseInt(d)} ${meses[parseInt(m) - 1]} ${y}`;
}

/** Calcula noches entre dos fechas ISO */
function calcularNoches(checkin, checkout) {
    if (!checkin || !checkout) return 0;
    const ms = new Date(checkout) - new Date(checkin);
    return Math.max(0, Math.round(ms / (1000 * 60 * 60 * 24)));
}

/* ══════════════════════════════════════════════════
   PÁGINA DE PAGO
   ══════════════════════════════════════════════════ */

function initPago() {
    console.log('initPago llamado');
    const reserva = getDatosReserva();
    console.log('Reserva:', reserva);

    poblarResumen(reserva);
    initTabs();
    initCardPreview();
    initUploadZone();
    initTerminos();
    initFormularioPago(reserva);
    
    console.log('initPago completado');
}

/* ── Poblar el panel de resumen ── */
function poblarResumen(r) {
    // Foto y datos de la habitación
    setEl('summary-room-img', 'src', r.habitacionImg);
    setEl('summary-room-img', 'alt', r.habitacionNombre);
    setEl('summary-room-cat', 'textContent', r.habitacionCat || 'Habitación');
    setEl('summary-room-name', 'textContent', r.habitacionNombre);
    setEl('summary-room-rating', 'textContent', r.habitacionRating || '—');

    // Fechas
    setEl('summary-checkin', 'textContent', formatFecha(r.checkin));
    setEl('summary-checkout', 'textContent', formatFecha(r.checkout));

    let noches = r.noches || calcularNoches(r.checkin, r.checkout) || 1;
    setEl('summary-noches', 'textContent', noches + ' ' + (noches === 1 ? 'noche' : 'noches'));
    setEl('summary-huespedes', 'textContent', r.huespedes || '—');

    // Servicios extra
    const extras = r.serviciosExtra || [];
    const extrasContainer = document.getElementById('summary-extra-services-container');
    const extrasList = document.getElementById('summary-extra-services-list');

    if (extras.length > 0 && extrasContainer && extrasList) {
        extrasContainer.style.display = 'block';
        extrasList.innerHTML = extras.map(s => `
            <div class="summary-extra-item">
                <span>${s.nombre}</span>
                <span>${fmt(s.precio)}</span>
            </div>
        `).join('');
    }

    // Cálculo de precios
    const precioNoche = r.precioPorNoche || 0;
    const baseTotal = precioNoche * noches;
    const extrasTotal = extras.reduce((acc, s) => acc + (s.precio || 0), 0);
    const subtotal = baseTotal + extrasTotal;
    const iva = Math.round(subtotal * 0.19);
    const total = subtotal + iva;

    // Etiqueta "X × N noches"
    setEl('price-noche-label', 'textContent', `${fmt(precioNoche)} × ${noches} noche${noches !== 1 ? 's' : ''}`);
    setEl('price-base', 'textContent', fmt(baseTotal));
    setEl('price-subtotal', 'textContent', fmt(subtotal));
    setEl('price-tax', 'textContent', fmt(iva));
    setEl('summary-total', 'textContent', fmt(total));

    if (extrasTotal > 0) {
        const extrasRow = document.getElementById('price-extras-row');
        const extrasVal = document.getElementById('price-extras');
        if (extrasRow) extrasRow.style.display = 'flex';
        if (extrasVal) setEl('price-extras', 'textContent', fmt(extrasTotal));
    }

    // Guardar totales calculados en sessionStorage para la factura
    const datosCalc = { ...r, noches, baseTotal, extrasTotal, subtotal, iva, total };
    sessionStorage.setItem('hotelapp_reserva_calc', JSON.stringify(datosCalc));
}

/* ── Tabs de método de pago ── */
function initTabs() {
    console.log('initTabs llamado');
    const tabs = document.querySelectorAll('.method-tab');
    const panels = document.querySelectorAll('.method-panel');
    
    console.log('Tabs encontrados:', tabs.length);
    console.log('Panels encontrados:', panels.length);

    tabs.forEach(tab => {
        tab.addEventListener('click', function () {
            const method = this.dataset.method;

            tabs.forEach(t => t.classList.remove('active'));
            panels.forEach(p => p.classList.remove('active'));

            this.classList.add('active');
            const panel = document.getElementById(`panel-${method}`);
            if (panel) panel.classList.add('active');

            if (typeof lucide !== 'undefined') lucide.createIcons();
        });
    });
}

/* ── Preview de la tarjeta ── */
function initCardPreview() {
    const numInput = document.getElementById('card-number');
    const nameInput = document.getElementById('card-name');
    const expiryInput = document.getElementById('card-expiry');

    const numDisplay = document.getElementById('card-number-display');
    const nameDisplay = document.getElementById('card-name-display');
    const expiryDisplay = document.getElementById('card-expiry-display');
    const brandDisplay = document.getElementById('card-brand-icon');
    const typeBadge = document.getElementById('card-type-badge');

    if (!numInput) return;

    // Formatear número de tarjeta en grupos de 4
    numInput.addEventListener('input', function () {
        let val = this.value.replace(/\D/g, '').slice(0, 16);
        this.value = val.replace(/(.{4})/g, '$1 ').trim();

        const display = val.padEnd(16, '•').replace(/(.{4})/g, '$1 ').trim();
        if (numDisplay) numDisplay.textContent = display;

        // Detectar tipo de tarjeta
        const brand = detectarMarca(val);
        if (brandDisplay) brandDisplay.textContent = brand;
        if (typeBadge) typeBadge.textContent = brand !== 'CARD' ? brand : '';
    });

    if (nameInput && nameDisplay) {
        nameInput.addEventListener('input', function () {
            nameDisplay.textContent = this.value.toUpperCase() || 'NOMBRE APELLIDO';
        });
    }

    if (expiryInput && expiryDisplay) {
        expiryInput.addEventListener('input', function () {
            let val = this.value.replace(/\D/g, '').slice(0, 4);
            if (val.length >= 3) val = val.slice(0, 2) + '/' + val.slice(2);
            this.value = val;
            expiryDisplay.textContent = val || 'MM/AA';
        });
    }
}

function detectarMarca(num) {
    if (/^4/.test(num)) return 'VISA';
    if (/^5[1-5]/.test(num)) return 'MASTERCARD';
    if (/^3[47]/.test(num)) return 'AMEX';
    if (/^6(?:011|5)/.test(num)) return 'DISCOVER';
    return 'CARD';
}

/* ── Upload zone  ── */
function initUploadZone() {
    const zone = document.getElementById('upload-zone');
    const input = document.getElementById('comprobante-upload');

    if (!zone || !input) return;

    zone.addEventListener('click', () => input.click());
    input.addEventListener('change', function () {
        if (this.files.length > 0) {
            zone.querySelector('p').innerHTML =
                `<strong>${this.files[0].name}</strong> listo para subir`;
            zone.style.borderColor = 'var(--success)';
            zone.style.color = 'var(--success)';
        }
    });

    // Drag & drop
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.style.borderColor = 'var(--primary)'; });
    zone.addEventListener('dragleave', () => zone.style.borderColor = '');
    zone.addEventListener('drop', e => {
        e.preventDefault();
        zone.style.borderColor = '';
        const file = e.dataTransfer.files[0];
        if (file) {
            input.files = e.dataTransfer.files;
            zone.querySelector('p').innerHTML = `<strong>${file.name}</strong> listo para subir`;
            zone.style.borderColor = 'var(--success)';
            zone.style.color = 'var(--success)';
        }
    });
}

/* ── Habilitar botón cuando se aceptan términos ── */
function initTerminos() {
    console.log('initTerminos llamado');
    const checkbox = document.getElementById('acepto-terminos');
    const btnPagar = document.getElementById('btn-confirmar-pago');
    
    console.log('Checkbox encontrado:', checkbox);
    console.log('Botón de pago encontrado:', btnPagar);

    if (!checkbox || !btnPagar) return;

    checkbox.addEventListener('change', function () {
        console.log('Checkbox cambiado, habilitado:', this.checked);
        btnPagar.disabled = !this.checked;
    });
}

/* ── Formulario y procesamiento de pago ── */
function initFormularioPago(reserva) {
    console.log('initFormularioPago llamado');
    const btn = document.getElementById('btn-confirmar-pago');
    console.log('Botón encontrado:', btn);
    if (!btn) return;

    btn.addEventListener('click', function () {
        console.log('Click en botón de pago');
        // Validar campos obligatorios del huésped
        const nombre = document.getElementById('pago-nombre')?.value.trim();
        const email = document.getElementById('pago-email')?.value.trim();
        const documento = document.getElementById('pago-documento')?.value.trim();

        if (!nombre) {
            showToastPago('Por favor ingresa tu nombre completo.', 'error');
            document.getElementById('pago-nombre')?.focus();
            return;
        }
        if (!email || !email.includes('@')) {
            showToastPago('Por favor ingresa un correo electrónico válido.', 'error');
            document.getElementById('pago-email')?.focus();
            return;
        }

        // Validar método activo: tarjeta
        const metodoActivo = document.querySelector('.method-tab.active')?.dataset.method;
        if (metodoActivo === 'tarjeta') {
            const cardNum = document.getElementById('card-number')?.value.replace(/\s/g, '');
            const cardName = document.getElementById('card-name')?.value.trim();
            const expiry = document.getElementById('card-expiry')?.value;
            const cvv = document.getElementById('card-cvv')?.value;

            if (!cardNum || cardNum.length < 16) {
                showToastPago('Ingresa un número de tarjeta válido (16 dígitos).', 'error');
                return;
            }
            if (!cardName) {
                showToastPago('Ingresa el nombre del titular de la tarjeta.', 'error');
                return;
            }
            if (!expiry || expiry.length < 5) {
                showToastPago('Ingresa la fecha de vencimiento (MM/AA).', 'error');
                return;
            }
            const resultadoCVV = Validador.validarCVV(cvv);
            if (!resultadoCVV.valido) {
                showToastPago(resultadoCVV.mensaje, 'error');
                return;
            }
        }

        // Guardar datos del huésped para la factura
        const datosPago = {
            huesped: {
                nombre: nombre,
                email: email,
                telefono: document.getElementById('pago-telefono')?.value.trim() || '',
                documento: documento || '',
            },
            metodo: metodoActivo,
            metodoBonito: formatMetodo(metodoActivo),
        };
        sessionStorage.setItem('hotelapp_pago', JSON.stringify(datosPago));

        // Mostrar overlay de procesamiento
        iniciarProcesamiento();
    });
}

function formatMetodo(m) {
    const map = {
        tarjeta: 'Tarjeta de Crédito/Débito',
    };
    return map[m] || m;
}

/* ── Overlay animado de procesamiento ── */
function iniciarProcesamiento() {
    const btnInner = document.getElementById('btn-confirm-inner');
    const btnLoading = document.getElementById('btn-loading');
    const btn = document.getElementById('btn-confirmar-pago');
    const overlay = document.getElementById('processing-overlay');

    if (btnInner) btnInner.style.display = 'none';
    if (btnLoading) btnLoading.style.display = 'flex';
    if (btn) btn.disabled = true;

    if (overlay) overlay.style.display = 'flex';
    if (typeof lucide !== 'undefined') lucide.createIcons();

    const pasos = ['mini-step-1', 'mini-step-2', 'mini-step-3'];
    let paso = 0;

    function avanzarPaso() {
        if (paso > 0) {
            const anterior = document.getElementById(pasos[paso - 1]);
            if (anterior) {
                anterior.classList.remove('active');
                anterior.classList.add('done');
            }
        }
        if (paso < pasos.length) {
            const actual = document.getElementById(pasos[paso]);
            if (actual) actual.classList.add('active');
            paso++;
            setTimeout(avanzarPaso, 1200);
        } else {
            setTimeout(() => {
                procesarPagoReal();
            }, 800);
        }
    }

    avanzarPaso();
}

function procesarPagoReal() {
    const form = document.getElementById('pago-form');
    if (!form) {
        window.location.href = '/Cliente/Factura';
        return;
    }

    // Obtener datos del huésped desde el formulario
    const nombreHuesped = document.getElementById('pago-nombre')?.value?.trim() || '';
    const emailHuesped = document.getElementById('pago-email')?.value?.trim() || '';
    const telefonoHuesped = document.getElementById('pago-telefono')?.value?.trim() || '';
    const documentoHuesped = document.getElementById('pago-documento')?.value?.trim() || '';
    const observaciones = document.getElementById('pago-solicitudes')?.value?.trim() || '';
    
    // Obtener método de pago activo
    const metodoActivo = document.querySelector('.method-tab.active')?.dataset.method || 'tarjeta';
    
    // Obtener datos de tarjeta si es método de tarjeta
    let numeroTarjeta = '';
    let mesExpiracion = '';
    let anoExpiracion = '';
    let cvv = '';
    let nombreTitular = '';
    
    if (metodoActivo === 'tarjeta') {
        const cardNumber = document.getElementById('card-number');
        const cardExpiry = document.getElementById('card-expiry');
        const cardCvv = document.getElementById('card-cvv');
        const cardName = document.getElementById('card-name');
        
        numeroTarjeta = cardNumber ? cardNumber.value.replace(/\s/g, '') : '';
        const expiryParts = cardExpiry ? cardExpiry.value.split('/') : [];
        mesExpiracion = expiryParts[0] || '';
        anoExpiracion = expiryParts.length > 1 ? '20' + expiryParts[1] : '';
        cvv = cardCvv ? cardCvv.value : '';
        nombreTitular = cardName ? cardName.value : '';
    }

    // Obtener datos de reserva desde sessionStorage
    const reservaData = getDatosReserva();
    const idHabitacion = parseInt(reservaData.habitacionId) || parseInt(document.getElementById('pago_id_habitacion').value);
    const fechaEntrada = reservaData.checkin || document.getElementById('pago_fecha_entrada').value;
    const fechaSalida = reservaData.checkout || document.getElementById('pago_fecha_salida').value;

    // Validar datos básicos
    if (!idHabitacion || !fechaEntrada || !fechaSalida) {
        alert('Error: Faltan datos de la reserva.');
        return;
    }

    if (!nombreHuesped || !emailHuesped) {
        alert('Por favor complete los datos del huésped.');
        return;
    }

    if (observaciones.length > 100) {
        showToastPago('Las solicitudes especiales no pueden exceder 100 caracteres.', 'error');
        return;
    }

    // Calcular noches
    let noches = reservaData.noches;
    if (!noches && fechaEntrada && fechaSalida) {
        noches = calcularNoches(fechaEntrada, fechaSalida);
    }
    noches = noches || 1;

    // Calcular totales
    const precioNoche = reservaData.precioPorNoche || 0;
    const baseTotal = precioNoche * noches;
    const subtotal = baseTotal;
    const iva = Math.round(subtotal * 0.19);
    const total = subtotal + iva;

    // Enviar todos los datos al servidor para que él haga los cálculos
    const pagoData = {
        id_habitacion: idHabitacion,
        fecha_entrada: fechaEntrada,
        fecha_salida: fechaSalida,
        nombre_huesped: nombreHuesped,
        email_huesped: emailHuesped,
        telefono_huesped: telefonoHuesped,
        documento_huesped: documentoHuesped,
        metodo_pago: metodoActivo,
        observaciones: observaciones,
        numero_tarjeta: numeroTarjeta,
        mes_expiracion: mesExpiracion,
        ano_expiracion: anoExpiracion,
        cvv: cvv,
        nombre_titular: nombreTitular,
        noches: noches,
        precio_noche: precioNoche,
        subtotal: subtotal,
        iva: iva,
        descuento: 0,
        total: total,
        servicios: reservaData.serviciosExtra || []
    };

    console.log('Enviando pago con datos:', pagoData);

    $.ajax({
        url: '/ClienteReserva/ProcesarPago',
        type: 'POST',
        data: pagoData,
        dataType: 'json',
        success: function(response) {
            console.log('Respuesta del servidor:', response);
            if (response.success) {
                window.location.href = response.redirectUrl;
            } else {
                alert('Error: ' + (response.message || 'Error desconocido'));
            }
        },
        error: function(xhr, status, error) {
            console.log('Error AJAX:', status, error);
            console.log('Status code:', xhr.status);
            console.log('Response text:', xhr.responseText);
            
            let msg = 'Error al procesar el pago';
            if (xhr.status === 0) {
                msg = 'No se pudo conectar con el servidor';
            } else if (xhr.status === 404) {
                msg = 'Ruta no encontrada';
            } else if (xhr.status === 500) {
                msg = 'Error interno del servidor (500)';
            } else {
                msg = 'Error: ' + error + ' (Status: ' + xhr.status + ')';
            }
            alert(msg);
        }
    });
}

/* ══════════════════════════════════════════════════
   PÁGINA DE FACTURA
   ══════════════════════════════════════════════════ */

function initFactura() {
    // Primero intentar usar datos del servidor (más confiable)
    if (typeof datosPagoServidor !== 'undefined' && datosPagoServidor) {
        const reserva = {
            habitacionNombre: datosPagoServidor.nombre_habitacion || 'Habitación',
            noches: datosPagoServidor.noches || 1,
            precioPorNoche: datosPagoServidor.precio_noche || 0,
            baseTotal: datosPagoServidor.subtotal || 0,
            subtotal: datosPagoServidor.subtotal || 0,
            iva: datosPagoServidor.iva || 0,
            total: datosPagoServidor.total || 0,
            checkin: datosReservaServidor ? datosReservaServidor.fecha_ini_reserva : null,
            checkout: datosReservaServidor ? datosReservaServidor.fecha_fin_reserva : null,
            serviciosExtra: []
        };
        
        const pago = {
            huesped: {
                nombre: datosPagoServidor.nombre_huesped || '—',
                email: datosPagoServidor.email_huesped || '—',
                telefono: datosPagoServidor.telefono_huesped || '—',
                documento: datosPagoServidor.documento_huesped || '—'
            },
            metodo: datosPagoServidor.metodo_pago || 'tarjeta',
            metodoBonito: formatMetodo(datosPagoServidor.metodo_pago || 'tarjeta')
        };
        
        poblarFactura(reserva, pago);
        return;
    }
    
    // Fallback a sessionStorage
    const reserva = getCalc();
    const pago = getPago();

    if (!reserva || !pago) {
        cargarDemoFactura();
        return;
    }

    poblarFactura(reserva, pago);
}

function getCalc() {
    try {
        const raw = sessionStorage.getItem('hotelapp_reserva_calc');
        return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
}

function getPago() {
    try {
        const raw = sessionStorage.getItem('hotelapp_pago');
        return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
}

function poblarFactura(r, p) {
    // Número de factura aleatorio
    const num = 'FAC-2026-' + String(Math.floor(Math.random() * 90000) + 10000);
    const code = 'RES-' + String(Math.floor(Math.random() * 900000) + 100000);
    const hoy = new Date();
    const fechaHoy = formatFechaLarga(hoy);

    setEl('factura-numero', 'textContent', num);
    setEl('factura-codigo', 'textContent', code);
    setEl('factura-fecha-emision', 'textContent', fechaHoy);
    setEl('factura-metodo', 'textContent', p.metodoBonito || '—');

    // Datos del huésped
    const h = p.huesped || {};
    setEl('fact-huesped-nombre', 'textContent', h.nombre || '—');
    setEl('fact-huesped-doc', 'textContent', 'Doc: ' + (h.documento || '—'));
    setEl('fact-huesped-email', 'textContent', h.email || '—');
    setEl('fact-huesped-tel', 'textContent', h.telefono || '—');

    // Tabla de servicios
    const tbody = document.getElementById('factura-table-body');
    if (tbody) {
        const noches = r.noches || 1;
        const precioPorN = r.precioPorNoche || 0;
        const baseTotal = r.baseTotal || precioPorN * noches;

        let rows = `
            <tr>
                <td>
                    <div class="td-desc">${r.habitacionNombre || 'Habitación'}</div>
                    <div class="td-sub">
                        Check-in: ${formatFecha(r.checkin)} &nbsp;|&nbsp; Check-out: ${formatFecha(r.checkout)}
                    </div>
                </td>
                <td>${noches} noche${noches !== 1 ? 's' : ''}</td>
                <td>${fmt(precioPorN)}/noche</td>
                <td>${fmt(baseTotal)}</td>
            </tr>
        `;

        const extras = r.serviciosExtra || [];
        extras.forEach(s => {
            rows += `
                <tr>
                    <td>
                        <div class="td-desc">${s.nombre}</div>
                        <div class="td-sub">Servicio adicional</div>
                    </td>
                    <td>1</td>
                    <td>${fmt(s.precio)}</td>
                    <td>${fmt(s.precio)}</td>
                </tr>
            `;
        });

        tbody.innerHTML = rows;
    }

    // Totales
    const subtotal = r.subtotal || 0;
    const iva = r.iva || Math.round(subtotal * 0.19);
    const total = r.total || (subtotal + iva);

    setEl('fact-subtotal', 'textContent', fmt(subtotal));
    setEl('fact-iva', 'textContent', fmt(iva));
    setEl('fact-total', 'textContent', fmt(total));
    
    // Botón descargar PDF
    const btnDescargar = document.getElementById('btn-descargar');
    if (btnDescargar) {
        btnDescargar.addEventListener('click', function (e) {
            e.preventDefault();
            const urlParams = new URLSearchParams(window.location.search);
            const reservaId = urlParams.get('id');
            
            console.log('Reserva ID:', reservaId);
            
            if (reservaId) {
                window.location.href = '/ClienteReserva/DescargarFacturaPDF?id=' + reservaId;
            } else {
                // Intentar obtener de otras fuentes
                const pathParts = window.location.pathname.split('/');
                const possibleId = pathParts[pathParts.length - 1];
                console.log('Possible ID from URL:', possibleId);
                
                if (possibleId && !isNaN(possibleId)) {
                    window.location.href = '/ClienteReserva/DescargarFacturaPDF?id=' + possibleId;
                } else {
                    showToastPago('No se pudo obtener el ID de la factura', 'error');
                }
            }
        });
    }

    // Limpiar sessionStorage tras mostrar la factura
    // (comentado para permitir recarga sin perder datos durante demo)
    // sessionStorage.removeItem('hotelapp_reserva');
    // sessionStorage.removeItem('hotelapp_reserva_calc');
    // sessionStorage.removeItem('hotelapp_pago');
}

function cargarDemoFactura() {
    // Datos de demostración cuando se accede directamente a la URL
    const demoR = {
        habitacionNombre: 'Suite Presidencial Deluxe',
        habitacionImg: '/hotel_presidential_suite_1772641850467.png',
        precioPorNoche: 1200,
        checkin: '2026-03-10',
        checkout: '2026-03-13',
        noches: 3,
        serviciosExtra: [{ nombre: 'Desayuno Buffet Premium', precio: 35 }],
        baseTotal: 3600,
        extrasTotal: 35,
        subtotal: 3635,
        iva: 690,
        total: 4325,
    };
    const demoP = {
        huesped: {
            nombre: 'Ronald García',
            email: 'ronald@email.com',
            telefono: '+57 300 000 0000',
            documento: 'CC 1.234.567',
        },
        metodoBonito: 'Tarjeta de Crédito/Débito',
    };
    poblarFactura(demoR, demoP);
}

function formatFechaLarga(date) {
    const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    return `${date.getDate()} de ${meses[date.getMonth()]} de ${date.getFullYear()}`;
}

/* ══════════════════════════════════════════════════
   HELPER
   ══════════════════════════════════════════════════ */

/** Establece una propiedad en un elemento de forma segura */
function setEl(id, prop, value) {
    const el = document.getElementById(id);
    if (el) el[prop] = value;
}
