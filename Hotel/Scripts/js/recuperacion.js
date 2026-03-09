/**
 * recovery_flow.js - HotelApp
 * Maneja el flujo real de recuperación de contrase\u00f1a conectando con el servidor.
 */

// Configuraci\u00f3n de Alertas Globales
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
 * PASO 1: Env\u00edo de correo electr\u00f3nico al servidor
 */
function handleSendCode() {
    const emailInput = document.getElementById('recovery-email');
    const email = emailInput.value.trim();

    // Validaci\u00f3n de formato
    if (!email.includes('@') || email.length < 5) {
        HotelAlert.fire({ icon: 'warning', title: 'Correo inv\u00e1lido', text: 'Ingrese un correo v\u00e1lido.' });
        return;
    }

    // Mostrar estado de carga
    HotelAlert.fire({
        title: 'Enviando c\u00f3digo...',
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
            // Ahora s\u00ed validamos correctamente la respuesta del controlador
            if (data.success === true) {
                HotelAlert.fire({
                    icon: 'success',
                    title: '\u00a1C\u00f3digo Enviado!',
                    text: 'Revisa tu bandeja de entrada o spam.',
                    timer: 1500,
                    showConfirmButton: false
                });

                stepEmail.classList.add('blocked');
                stepToken.classList.remove('blocked');
                start30sTimer();
                setTimeout(() => { inputs[0].focus(); }, 500);
            } else {
                HotelAlert.fire({
                    icon: 'error',
                    title: 'Error de Env\u00edo',
                    text: data.message
                });
            }
        })
        .catch(() => {
            HotelAlert.fire({
                icon: 'error',
                title: 'Error de conexi\u00f3n',
                text: 'No se pudo contactar con el servidor.'
            });
        });
}

/**
 * PASO 2: Validaci\u00f3n del Token de 5 d\u00edgitos
 */
function validateFinalToken(code) {
    HotelAlert.fire({
        title: 'Verificando identidad...',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    // Llamada REAL para validar el c\u00f3digo ingresado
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
                    text: 'Acceso autorizado. Redirigiendo al cambio de contrase\u00f1a...',
                    timer: 2000,
                    showConfirmButton: false
                }).then(() => {
                    // Redirecci\u00f3n a la ruta inyectada por el servidor
                    window.location.href = window.HotelRoutes.cambioPass;
                });
            } else {
                HotelAlert.fire({
                    icon: 'error',
                    title: 'C\u00f3digo inv\u00e1lido',
                    text: data.message || 'El c\u00f3digo es incorrecto o ya ha expirado.'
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
                text: 'Error al validar el c\u00f3digo.'
            });
        });
}

/**
 * L\u00f3gica de UI: Temporizador de reenv\u00edo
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
    handleSendCode(); // Reutiliza la funci\u00f3n de env\u00edo
}