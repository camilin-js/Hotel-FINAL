/**
 * cambio_contrasena.js - HotelApp
 * Maneja la lógica de actualización de seguridad con diseño HUD y 3D.
 */

// 1. Configuración de Alerta Global (SweetAlert2)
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

    btn.addEventListener('mousedown', showPass);
    btn.addEventListener('mouseup', hidePass);
    btn.addEventListener('mouseleave', hidePass);
    btn.addEventListener('touchstart', (e) => { e.preventDefault(); showPass(); });
    btn.addEventListener('touchend', (e) => { e.preventDefault(); hidePass(); });
}

// Inicialización de campos
initEyeHUD('eye-new', 'new-password');
initEyeHUD('eye-confirm', 'confirm-password');

/**
 * Validación y envío de la nueva contraseña al servidor
 */
function validatePasswords() {
    const p1 = document.getElementById('new-password').value;
    const p2 = document.getElementById('confirm-password').value;

    // --- VALIDACIONES FRONTEND ---
    if (p1.length < 8) {
        HotelAlert.fire({
            icon: 'warning',
            title: 'SEGURIDAD D\u00C9BIL',
            text: 'La clave debe contener al menos 8 caracteres.'
        });
        return;
    }

    if (p1 !== p2) {
        HotelAlert.fire({
            icon: 'error',
            title: 'ERROR DE VALIDACI\u00D3N',
            text: 'Las contrase\u00F1as ingresadas no coinciden.'
        });
        return;
    }

    // --- EFECTO HUD LOADING ---
    HotelAlert.fire({
        title: 'ACTUALIZANDO...',
        text: 'Sincronizando nueva configuraci\u00F3n de seguridad...',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    // --- LLAMADA AJAX (Sincronizada con JSON) ---
    fetch('/Recuperacion/GuardarNuevaClave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `nuevaClave=${encodeURIComponent(p1)}`
    })
        .then(response => {
            // Primero convertimos a JSON, sin importar si el status es 200 o 500
            // ya que el controlador ahora siempre envía un objeto JSON.
            return response.json();
        })
        .then(data => {
            if (data.success) {
                // ÉXITO: Animación final y redirección
                HotelAlert.fire({
                    icon: 'success',
                    title: '\u00A1ACTUALIZADA!',
                    text: 'Su acceso ha sido restaurado correctamente.',
                    timer: 2000,
                    showConfirmButton: false
                }).then(() => {
                    window.location.href = '/Home/Login';
                });
            } else {
                // ERROR LÓGICO: Muestra el mensaje enviado desde C# (ej: "Sesión expirada")
                HotelAlert.fire({
                    icon: 'error',
                    title: 'ERROR DE SISTEMA',
                    text: data.message || 'No se pudo procesar el cambio.'
                });
            }
        })
        .catch(error => {
            // ERROR DE RED/PARSING: Si el servidor falla catastróficamente
            console.error('Error Crítico:', error);
            HotelAlert.fire({
                icon: 'error',
                title: 'ERROR DE CONEXI\u00D3N',
                text: 'Hubo un fallo al comunicar con el servidor de HotelApp.'
            });
        });
}