/**
 * recovery_flow.js - Adaptado para HotelApp
 * Maneja el flujo de envío de correo y validación de token de 5 dígitos.
 */

// Configuración de Alertas para HotelApp
const HotelAlert = Swal.mixin({
    customClass: { confirmButton: 'btn-action' },
    buttonsStyling: false,
    background: '#ffffff',
    backdrop: `rgba(11, 95, 165, 0.15)`
});

let timerInterval;
const inputs = document.querySelectorAll('.token-box');
const stepEmail = document.getElementById('step-email');
const stepToken = document.getElementById('step-token');
const btnEditEmail = document.getElementById('btn-edit-email');
const countdownText = document.getElementById('countdown');
const timerMsg = document.getElementById('timer-msg');
const resendBtn = document.getElementById('resend-btn');

/**
 * Maneja el envío del correo y la transición al Paso 2
 */
function handleSendCode() {
    const email = document.getElementById('recovery-email').value.trim();

    // Validación básica de correo
    if (!email.includes('@') || email.length < 5) {
        HotelAlert.fire({
            icon: 'error',
            title: 'Correo inv\u00E1lido', // inválido
            text: 'Por favor, ingrese un correo electr\u00F3nico corporativo v\u00E1lido.' // electrónico válido
        });
        return;
    }

    // Aplicar Blur al Paso 1 y Activar Paso 2 (Efecto inmersivo)
    stepEmail.classList.add('blocked');
    stepToken.classList.remove('blocked');

    // Iniciar el temporizador de seguridad de 30s
    start30sTimer();

    // Foco automático en el primer cuadro del token
    setTimeout(() => { inputs[0].focus(); }, 100);
}

/**
 * Lógica del temporizador de 30 segundos
 */
function start30sTimer() {
    let timeLeft = 30;

    // Bloquear edición para evitar spam de correos
    btnEditEmail.disabled = true;
    timerMsg.style.display = 'block';
    resendBtn.style.display = 'none';
    countdownText.textContent = timeLeft;

    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        timeLeft--;
        countdownText.textContent = timeLeft;

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            // Habilitar reenvío y edición al terminar el tiempo
            btnEditEmail.disabled = false;
            timerMsg.style.display = 'none';
            resendBtn.style.display = 'inline-block';
        }
    }, 1000);
}

/**
 * Regresar al Paso 1 para corregir el correo
 */
function goBackToEmail() {
    stepEmail.classList.remove('blocked');
    stepToken.classList.add('blocked');

    // Limpiar cuadros de token por seguridad
    inputs.forEach(i => i.value = '');
    clearInterval(timerInterval);
}

/**
 * Reenviar el token de acceso
 */
function resendToken() {
    HotelAlert.fire({
        icon: 'success',
        title: 'C\u00F3digo reenviado', // Código
        text: 'Revise su bandeja de entrada de HotelApp.',
        timer: 2000,
        showConfirmButton: false
    });
    start30sTimer();
}

/**
 * Navegación inteligente y autocompletado del Token (5 dígitos)
 */
inputs.forEach((input, index) => {
    // Solo permitir entrada numérica
    input.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^0-9]/g, '');
    });

    input.addEventListener('keyup', (e) => {
        // Al escribir número, saltar al siguiente cuadro
        if (e.key >= 0 && e.key <= 9) {
            if (index < inputs.length - 1 && e.target.value !== '') {
                inputs[index + 1].focus();
            }
        }
        // Al borrar, regresar al cuadro anterior
        else if (e.key === 'Backspace') {
            if (index > 0) {
                inputs[index - 1].focus();
            }
        }

        // Si se completan los 5 dígitos, validar automáticamente
        const code = Array.from(inputs).map(i => i.value).join('');
        if (code.length === 5) {
            validateFinalToken(code);
        }
    });
});

function validateFinalToken(code) {
    HotelAlert.fire({
        title: 'Verificando...',
        text: 'Validando identidad en el sistema',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    // Simulación de validación de API
    setTimeout(() => {
        // CÓDIGO DE PRUEBA: 12345
        if (code === "12345") {
            HotelAlert.fire({
                icon: 'success',
                title: 'IDENTIDAD CONFIRMADA',
                text: 'Acceso concedido. Redirigiendo al cambio de clave...',
                timer: 1500,
                showConfirmButton: false
            }).then(() => {
                // USAMOS LA RUTA INYECTADA DESDE EL SERVIDOR
                window.location.href = window.HotelRoutes.cambioPass;
            });
        } else {
            HotelAlert.fire({
                icon: 'error',
                title: 'C\u00F3digo incorrecto',
                text: 'El token ingresado no es v\u00E1lido o ha expirado.'
            });
            // Limpiar y resetear el foco
            inputs.forEach(i => i.value = '');
            inputs[0].focus();
        }
    }, 1500);
}