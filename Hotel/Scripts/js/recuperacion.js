// Configuración de Alertas
const TurismoAlert = Swal.mixin({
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
    if (!email.includes('@') || email.length < 5) {
        TurismoAlert.fire({ icon: 'error', title: 'Correo inválido', text: 'Por favor ingresa un correo electrónico válido.' });
        return;
    }

    // Aplicar Blur al Paso 1 y Activar Paso 2
    stepEmail.classList.add('blocked');
    stepToken.classList.remove('blocked');

    // Iniciar el temporizador (bloquea el botón de editar)
    start30sTimer();

    // Foco en el primer input del token
    setTimeout(() => { inputs[0].focus(); }, 100);
}

/**
 * Lógica del temporizador de 30 segundos
 */
function start30sTimer() {
    let timeLeft = 30;

    // 1. Bloquear botón de editar y resetear UI del timer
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
            // 2. Desbloquear botón de editar y mostrar opción de reenvío
            btnEditEmail.disabled = false;
            timerMsg.style.display = 'none';
            resendBtn.style.display = 'inline-block';
        }
    }, 1000);
}

/**
 * Regresar al Paso 1 para editar el correo
 */
function goBackToEmail() {
    // Activar Paso 1, Aplicar Blur al Paso 2
    stepEmail.classList.remove('blocked');
    stepToken.classList.add('blocked');

    // Limpiar inputs del token
    inputs.forEach(i => i.value = '');

    // Detener timer en caso de que ocurra algún bug, aunque el botón debería estar deshabilitado
    clearInterval(timerInterval);
}

/**
 * Reenviar el token y reiniciar temporizador
 */
function resendToken() {
    TurismoAlert.fire({
        icon: 'success',
        title: 'Código reenviado',
        text: 'Revisa tu bandeja de entrada.',
        timer: 2000,
        showConfirmButton: false
    });
    start30sTimer();
}

/**
 * Navegación y autocompletado del Token
 */
inputs.forEach((input, index) => {
    // Solo permitir números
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

        // Verificar si los 5 inputs están llenos
        const code = Array.from(inputs).map(i => i.value).join('');
        if (code.length === 5) {
            validateFinalToken(code);
        }
    });
});

/**
 * Validación final del Token
 */
function validateFinalToken(code) {
    TurismoAlert.fire({
        title: 'Verificando...',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    setTimeout(() => {
        if (code === "12345") {
            window.location.href = 'js/cambio_contrasena.html';
        } else {
            TurismoAlert.fire({ icon: 'error', title: 'Código incorrecto', text: 'Intenta nuevamente.' });
            inputs.forEach(i => i.value = '');
            inputs[0].focus();
        }
    }, 1500);
}