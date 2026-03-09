/**
 * cambio_contrasena.js - HotelApp
 * Maneja la lógica de actualización de seguridad con diseño HUD y 3D.
 * Versión consolidada y codificada en Unicode.
 */

// Configuración de Alerta Global para HotelApp
const HotelAlert = Swal.mixin({
    customClass: {
        popup: 'hotelapp-popup-3d',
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

// Inicialización de los campos HUD
initEyeHUD('eye-new', 'new-password');
initEyeHUD('eye-confirm', 'confirm-password');

/**
 * Validación y envío de la nueva contraseña al servidor
 */
function validatePasswords() {
    const p1 = document.getElementById('new-password').value;
    const p2 = document.getElementById('confirm-password').value;

    // 1. Validaciones de Frontend
    if (p1.length < 8) {
        HotelAlert.fire({
            icon: 'warning',
            title: 'SEGURIDAD D\u00C9BIL', // DÉBIL
            text: 'La clave debe contener al menos 8 caracteres para proteger su cuenta.'
        });
        return;
    }

    if (p1 !== p2) {
        HotelAlert.fire({
            icon: 'error',
            title: 'ERROR DE VALIDACI\u00D3N', // VALIDACIÓN
            text: 'Las contrase\u00F1as ingresadas no coinciden.' // contraseñas
        });
        return;
    }

    // 2. Efecto de "Sincronización HUD" (Loading)
    HotelAlert.fire({
        title: 'ACTUALIZANDO...',
        text: 'Sincronizando nueva configuraci\u00F3n de seguridad en HotelApp', // configuración
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    // 3. Llamada AJAX al controlador
    fetch('/Recuperacion/GuardarNuevaClave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `nuevaClave=${encodeURIComponent(p1)}`
    })
        .then(response => {
            if (response.ok) {
                // Éxito: Animación final y redirección
                HotelAlert.fire({
                    icon: 'success',
                    title: '\u00A1ACTUALIZADA!', // ¡ACTUALIZADA!
                    text: 'Su acceso ha sido restaurado correctamente.',
                    timer: 2000,
                    showConfirmButton: false
                }).then(() => {
                    window.location.href = '/Home/Login';
                });
            } else {
                // Error de Servidor (Token expirado o error interno)
                HotelAlert.fire({
                    icon: 'error',
                    title: 'ERROR DE SISTEMA',
                    text: 'No se pudo procesar el cambio. Es posible que la sesi\u00F3n haya expirado.' // sesión
                });
            }
        })
        .catch(error => {
            console.error('Error:', error);
            HotelAlert.fire({
                icon: 'error',
                title: 'ERROR DE CONEXI\u00D3N', // CONEXIÓN
                text: 'Hubo un fallo al comunicar con el servidor de HotelApp.'
            });
        });
}