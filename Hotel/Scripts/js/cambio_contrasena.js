/**
 * cambio_contrasena.js - HotelApp
 * Maneja la l�gica de actualizaci�n de seguridad con dise�o HUD y 3D.
 */

// 1. Configuraci�n de Alerta Global (SweetAlert2)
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
 * Inicializa el comportamiento del ojo (HUD Eye) para mostrar/ocultar contrase�a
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

// Inicializaci�n de campos
initEyeHUD('eye-new', 'new-password');
initEyeHUD('eye-confirm', 'confirm-password');

/**
 * Validaci�n y env�o de la nueva contrase�a al servidor
 */
function validatePasswords() {
    const p1 = document.getElementById('new-password').value;
    const p2 = document.getElementById('confirm-password').value;

    // --- VALIDACIONES FRONTEND ---
    if (p1.length < 8) {
        HotelAlert.fire({
            icon: 'warning',
            title: 'SEGURIDAD DÉBIL',
            text: 'La clave debe contener al menos 8 caracteres.'
        });
        return;
    }

    if (p1.length > 25) {
        HotelAlert.fire({
            icon: 'warning',
            title: 'SEGURIDAD EXCESIVA',
            text: 'La clave no puede exceder 25 caracteres.'
        });
        return;
    }

    // Validar contraseña (letras + números + caracteres especiales)
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,25}$/;
    if (!passwordRegex.test(p1)) {
        HotelAlert.fire({
            icon: 'warning',
            title: 'CONTRASEÑA INVÁLIDA',
            text: 'La contraseña debe contener al menos una letra, un número y un carácter especial (@$!%*#?&).'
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
            // ya que el controlador ahora siempre env�a un objeto JSON.
            return response.json();
        })
        .then(data => {
            if (data.success) {
                // �XITO: Animaci�n final y redirecci�n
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
                // ERROR L�GICO: Muestra el mensaje enviado desde C# (ej: "Sesi�n expirada")
                HotelAlert.fire({
                    icon: 'error',
                    title: 'ERROR DE SISTEMA',
                    text: data.message || 'No se pudo procesar el cambio.'
                });
            }
        })
        .catch(error => {
            // ERROR DE RED/PARSING: Si el servidor falla catastr�ficamente
            console.error('Error Cr�tico:', error);
            HotelAlert.fire({
                icon: 'error',
                title: 'ERROR DE CONEXI\u00D3N',
                text: 'Hubo un fallo al comunicar con el servidor de HotelApp.'
            });
        });
}