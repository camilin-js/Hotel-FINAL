
const TurismoAlert = Swal.mixin({
    customClass: { popup: 'turismo-popup', confirmButton: 'main-action' },
    buttonsStyling: false,
    background: 'rgba(255, 255, 255, 0.95)',
    backdrop: `rgba(11, 95, 165, 0.15) blur(10px)`
});

function initEyeHUD(btnId, inputId) {
    const btn = document.getElementById(btnId);
    const input = document.getElementById(inputId);
    const showPass = () => { input.type = 'text'; };
    const hidePass = () => { input.type = 'password'; };

    btn.addEventListener('mousedown', showPass);
    btn.addEventListener('mouseup', hidePass);
    btn.addEventListener('mouseleave', hidePass);
    btn.addEventListener('touchstart', (e) => { e.preventDefault(); showPass(); });
    btn.addEventListener('touchend', hidePass);
}

initEyeHUD('eye-new', 'new-password');
initEyeHUD('eye-confirm', 'confirm-password');

function validatePasswords() {
    const p1 = document.getElementById('new-password').value;
    const p2 = document.getElementById('confirm-password').value;

    if (p1.length < 8) {
        TurismoAlert.fire({ icon: 'warning', title: 'SEGURIDAD DÉBIL', text: 'Mínimo 8 caracteres.' });
        return;
    }

    if (p1 !== p2) {
        TurismoAlert.fire({ icon: 'error', title: 'ERROR', text: 'Las contraseñas no coinciden.' });
        return;
    }

    TurismoAlert.fire({
        title: 'ACTUALIZANDO...',
        text: 'Guardando nueva configuración de seguridad',
        didOpen: () => { Swal.showLoading(); }
    });

    setTimeout(() => {
        TurismoAlert.fire({ icon: 'success', title: '¡ÉXITO!', showConfirmButton: false, timer: 1500 })
            .then(() => { window.location.href = 'login.html'; });
    }, 1500);
}