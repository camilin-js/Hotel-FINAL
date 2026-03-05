/**
 * cambio_contrasena.js - Adaptado para HotelApp
 * Maneja la lógica de actualización de seguridad con diseño HUD y 3D.
 */

// Configuración de Alerta Global para HotelApp
const HotelAlert = Swal.mixin({
    customClass: {
        popup: 'hotelapp-popup-3d', // Clase personalizada para el diseño 3D
        confirmButton: 'main-action'
    },
    buttonsStyling: false,
    background: 'rgba(255, 255, 255, 0.98)',
    backdrop: `rgba(11, 95, 165, 0.2) blur(8px)`
});

/**
 * Inicializa el comportamiento del ojo (HUD Eye) para mostrar/ocultar contraseña
 */
function initEyeHUD(btnId, inputId) {
    const btn = document.getElementById(btnId);
    const input = document.getElementById(inputId);

    if (!btn || !input) return;

    const showPass = () => { input.type = 'text'; btn.classList.add('active'); };
    const hidePass = () => { input.type = 'password'; btn.classList.remove('active'); };

    // Eventos Mouse
    btn.addEventListener('mousedown', showPass);
    btn.addEventListener('mouseup', hidePass);
    btn.addEventListener('mouseleave', hidePass);

    // Eventos Touch (Móvil)
    btn.addEventListener('touchstart', (e) => { e.preventDefault(); showPass(); });
    btn.addEventListener('touchend', (e) => { e.preventDefault(); hidePass(); });
}

// Inicialización de los campos
initEyeHUD('eye-new', 'new-password');
initEyeHUD('eye-confirm', 'confirm-password');

/**
 * Validación y envío de la nueva contraseña
 */
function validatePasswords() {
    const p1 = document.getElementById('new-password').value;
    const p2 = document.getElementById('confirm-password').value;

    // Validación de longitud (Políticas de seguridad de HotelApp)
    if (p1.length < 8) {
        HotelAlert.fire({
            icon: 'warning',
            title: 'SEGURIDAD D\u00C9BIL', // DÉBIL
            text: 'La clave debe contener al menos 8 caracteres para proteger su cuenta.'
        });
        return;
    }

    // Validación de coincidencia
    if (p1 !== p2) {
        HotelAlert.fire({
            icon: 'error',
            title: 'ERROR DE VALIDACI\u00D3N', // VALIDACIÓN
            text: 'Las contrase\u00F1as ingresadas no coinciden.' // contraseñas
        });
        return;
    }

    // Proceso de guardado (Simulación de API)
    HotelAlert.fire({
        title: 'ACTUALIZANDO...',
        text: 'Sincronizando nueva configuraci\u00F3n de seguridad en HotelApp',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    // Simulación de respuesta del servidor
    setTimeout(() => {
        HotelAlert.fire({
            icon: 'success',
            title: '\u00A1ACTUALIZADA!', // ¡ACTUALIZADA!
            text: 'Su acceso ha sido restaurado correctamente.',
            showConfirmButton: false,
            timer: 2000
        })
            .then(() => {
                // No uses @Url.Action aquí si es un archivo .js externo
                window.location.href = '/Home/Login';
            });
    }, 2000);
}