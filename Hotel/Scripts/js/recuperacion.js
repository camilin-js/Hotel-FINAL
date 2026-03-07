/**
 * recovery_flow.js - HotelApp
 * Maneja el flujo real de recuperación de contraseña conectando con el servidor.
 */

// Configuración de Alertas Globales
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
 * PASO 1: Envío de correo electrónico al servidor
 */
function handleSendCode() {
    const emailInput = document.getElementById('recovery-email');
    const email = emailInput.value.trim();

    // Validación de formato
    if (!email.includes('@') || email.length < 5) {
        HotelAlert.fire({
            icon: 'warning',
            title: 'Correo inválido',
            text: 'Por favor, ingrese un correo electrónico válido para continuar.'
        });
        return;
    }

    // Mostrar estado de carga
    HotelAlert.fire({
        title: 'Enviando código...',
        text: 'Estamos generando su acceso seguro',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    // Llamada REAL al controlador de C#
    fetch('/Recuperacion/SolicitarToken', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `correo=${encodeURIComponent(email)}`
    })
        .then(r => r.json())
        .then(data => {
            if (data.success) {
                HotelAlert.fire({
                    icon: 'success',
                    title: 'Código Enviado',
                    text: 'Revisa tu bandeja de entrada o carpeta de spam.',
                    timer: 2500,
                    showConfirmButton: false
                });

                // Transición visual a Paso 2
                stepEmail.classList.add('blocked');
                stepToken.classList.remove('blocked');
                start30sTimer();
                setTimeout(() => { inputs[0].focus(); }, 500);
            } else {
                // Error desde el servidor (Ej: correo no existe)
                HotelAlert.fire({
                    icon: 'error',
                    title: 'No se pudo enviar',
                    text: data.message
                });
            }
        })
        .catch(error => {
            console.error('Error:', error);
            HotelAlert.fire({
                icon: 'error',
                title: 'Error de conexión',
                text: 'Hubo un problema al contactar con el servidor del hotel.'
            });
        });
}

/**
 * PASO 2: Validación del Token de 5 dígitos
 */
function validateFinalToken(code) {
    HotelAlert.fire({
        title: 'Verificando identidad...',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    // Llamada REAL para validar el código ingresado
    fetch('/Recuperacion/ValidarToken', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `token=${code}`
    })
        .then(r => r.json())
        .then(data => {
            if (data.success) {
                HotelAlert.fire({
                    icon: 'success',
                    title: 'IDENTIDAD CONFIRMADA',
                    text: 'Acceso autorizado. Redirigiendo al cambio de contraseña...',
                    timer: 2000,
                    showConfirmButton: false
                }).then(() => {
                    // Redirección a la ruta inyectada por el servidor
                    window.location.href = window.HotelRoutes.cambioPass;
                });
            } else {
                HotelAlert.fire({
                    icon: 'error',
                    title: 'Código inválido',
                    text: data.message || 'El código es incorrecto o ya ha expirado.'
                });
                // Limpiar cajas y resetear foco
                inputs.forEach(i => i.value = '');
                inputs[0].focus();
            }
        })
        .catch(() => {
            HotelAlert.fire({
                icon: 'error',
                title: 'Error',
                text: 'Error al validar el código.'
            });
        });
}

/**
 * Lógica de UI: Temporizador de reenvío
 */
function start30sTimer() {
    let timeLeft = 30;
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
            btnEditEmail.disabled = false;
            timerMsg.style.display = 'none';
            resendBtn.style.display = 'inline-block';
        }
    }, 1000);
}

/**
 * Eventos de teclado para las cajas del token
 */
inputs.forEach((input, index) => {
    input.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^0-9]/g, '');
    });

    input.addEventListener('keyup', (e) => {
        if (e.key >= 0 && e.key <= 9) {
            if (index < inputs.length - 1 && e.target.value !== '') {
                inputs[index + 1].focus();
            }
        } else if (e.key === 'Backspace') {
            if (index > 0) {
                inputs[index - 1].focus();
            }
        }

        const code = Array.from(inputs).map(i => i.value).join('');
        if (code.length === 5) {
            validateFinalToken(code);
        }
    });
});

function goBackToEmail() {
    stepEmail.classList.remove('blocked');
    stepToken.classList.add('blocked');
    inputs.forEach(i => i.value = '');
    clearInterval(timerInterval);
}

function resendToken() {
    handleSendCode(); // Reutiliza la función de envío
}