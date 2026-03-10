/**
 * recovery_flow.js - HotelApp
 * Flujo optimizado de recuperaci\u00f3n de contrase\u00f1a.
 */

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
 * PASO 1: Env\u00edo de correo
 */
function handleSendCode() {
    const email = document.getElementById('recovery-email').value.trim();

    if (!email.includes('@') || email.length < 5) {
        HotelAlert.fire({
            icon: 'warning',
            title: 'Correo inv\u00e1lido',
            text: 'Ingrese un correo v\u00e1lido.'
        });
        return;
    }

    HotelAlert.fire({
        title: 'Enviando c\u00f3digo...',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    fetch('/Recuperacion/SolicitarToken', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `correo=${encodeURIComponent(email)}`
    })
        .then(r => r.json())
        .then(data => {
            if (data.success) {
                HotelAlert.close();
                stepEmail.classList.add('blocked');
                stepToken.classList.remove('blocked');
                start30sTimer();
                setTimeout(() => inputs[0].focus(), 500);
            } else {
                HotelAlert.fire({
                    icon: 'error',
                    title: 'Error',
                    text: data.message
                });
            }
        })
        .catch(() => HotelAlert.fire({
            icon: 'error',
            title: 'Error de conexi\u00f3n'
        }));
}

/**
 * PASO 2: Validaci\u00f3n de Token
 */
function validateFinalToken(code) {
    HotelAlert.fire({
        title: 'Verificando...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    fetch('/Recuperacion/ValidarToken', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `token=${code}`
    })
        .then(r => r.json())
        .then(data => {
            if (data.success) {
                window.location.href = window.HotelRoutes.cambioPass;
            } else {
                HotelAlert.fire({
                    icon: 'error',
                    title: 'C\u00f3digo inv\u00e1lido',
                    text: data.message
                });
                inputs.forEach(i => i.value = '');
                inputs[0].focus();
            }
        });
}

/**
 * UI: Temporizador y Bloqueos
 */
function start30sTimer() {
    let timeLeft = 30;
    btnEditEmail.disabled = true;
    btnEditEmail.classList.add('btn-disabled');
    timerMsg.style.display = 'block';
    resendBtn.style.display = 'none';

    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        countdownText.textContent = --timeLeft;
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            btnEditEmail.disabled = false;
            btnEditEmail.classList.remove('btn-disabled');
            timerMsg.style.display = 'none';
            resendBtn.style.display = 'inline-block';
        }
    }, 1000);
}

/**
 * Eventos de los Inputs (L\u00f3gica unificada)
 */
inputs.forEach((input, index) => {
    // Pegar c\u00f3digo completo
    input.addEventListener('paste', (e) => {
        const data = e.clipboardData.getData('text').trim();
        if (!/^\d+$/.test(data)) return e.preventDefault();

        data.split('').forEach((digit, i) => {
            if (inputs[index + i]) inputs[index + i].value = digit;
        });
        checkFullCode();
    });

    // Escribir y saltar
    input.addEventListener('input', () => {
        input.value = input.value.replace(/[^0-9]/g, '');
        if (input.value && inputs[index + 1]) inputs[index + 1].focus();
        checkFullCode();
    });

    // Borrar y retroceder
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !input.value && inputs[index - 1]) {
            inputs[index - 1].focus();
        }
    });
});

function checkFullCode() {
    const code = Array.from(inputs).map(i => i.value).join('');
    if (code.length === 5) validateFinalToken(code);
}

function goBackToEmail() {
    stepEmail.classList.remove('blocked');
    stepToken.classList.add('blocked');
    clearInterval(timerInterval);
}

function resendToken() { handleSendCode(); }