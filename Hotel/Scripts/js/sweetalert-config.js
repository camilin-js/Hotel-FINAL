/**
 * sweetalert-config.js
 * Configuración global de SweetAlert2 para HotelApp
 * Implementa Minimalismo Audaz + Diseño 3D + Microinteracciones Inmersivas
 */

/**
 * Alerta base con el Design System de HotelApp
 */
const showAlert = (config = {}) => {
    return Swal.fire({
        background: 'var(--color-bg-light, #ffffff)',
        color: 'var(--color-text, #1e293b)',
        confirmButtonColor: 'var(--color-primary, #0b5fa5)',
        cancelButtonColor: 'var(--color-border, #e2e8f0)',
        borderRadius: '1.5rem',
        allowOutsideClick: false,
        customClass: {
            popup: 'alert-popup-glass',
            title: 'alert-title',
            htmlContainer: 'alert-content',
            confirmButton: 'alert-confirm-btn',
            cancelButton: 'alert-cancel-btn'
        },
        showClass: {
            popup: 'animate__animated animate__fadeInScale'
        },
        hideClass: {
            popup: 'animate__animated animate__fadeOutScale'
        },
        ...config
    });
};

/**
 * Mensajes de Éxito adaptados al flujo de gestión
 */
const showSuccess = (title = '\u00A1\u00C9xito!', text = '', timer = 1500) => {
    return showAlert({
        icon: 'success',
        title,
        text,
        timer: timer || undefined,
        timerProgressBar: timer ? true : false,
        showConfirmButton: !timer
    });
};

/**
 * Alerta de Error con soporte para tildes
 */
const showError = (title = 'Error de Sistema', text = '') => {
    return showAlert({
        icon: 'error',
        title,
        text,
        confirmButtonText: 'Entendido'
    });
};

/**
 * Alerta de Advertencia/Validación
 */
const showWarning = (title = 'Atenci\u00F3n', text = '') => {
    return showAlert({
        icon: 'warning',
        title,
        text,
        confirmButtonText: 'Revisar'
    });
};

/**
 * Alerta de Información HUD
 */
const showInfo = (title = 'Informaci\u00F3n', text = '') => {
    return showAlert({
        icon: 'info',
        title,
        text,
        confirmButtonText: 'Cerrar'
    });
};

/**
 * Diálogo de Confirmación para acciones administrativas
 */
const showConfirm = (
    title = '\u00BFConfirmar acci\u00F3n?',
    text = 'Esta operaci\u00F3n afectar\u00E1 los registros del hotel.',
    confirmText = 'S\u00ED, proceder',
    cancelText = 'Cancelar'
) => {
    return showAlert({
        title,
        text,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: confirmText,
        cancelButtonText: cancelText,
        reverseButtons: true
    }).then(result => result.isConfirmed);
};

/**
 * Confirmación de eliminación crítica
 */
const showDeleteConfirm = (elementName = 'este registro') => {
    return showAlert({
        title: '\u00BFEliminar permanentemente?',
        html: `
            <div style="text-align: center;">
                <p>Est\u00E1s a punto de eliminar: <strong>${elementName}</strong></p>
                <div style="background: #fff1f2; color: #e11d48; padding: 10px; border-radius: 8px; margin-top: 15px; font-size: 0.9rem;">
                    \u26A0\uFE0F Esta acci\u00F3n es irreversible en la base de datos de HotelApp.
                </div>
            </div>
        `,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        confirmButtonText: 'Eliminar Registro',
        cancelButtonText: 'Mantener',
        reverseButtons: true
    }).then(result => result.isConfirmed);
};

/**
 * Notificación rápida (Toast) en la esquina superior
 */
const showToast = (message = '', type = 'success', timer = 3000) => {
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: timer,
        timerProgressBar: true,
        background: 'var(--color-primary, #0b5fa5)',
        color: '#ffffff',
        customClass: {
            popup: 'alert-toast'
        }
    });

    Toast.fire({
        icon: type,
        title: message
    });
};

/**
 * Inyectar estilos dinámicos para el diseño 3D e Inmersivo
 */
if (!document.querySelector('#hotelapp-swal-styles')) {
    const style = document.createElement('style');
    style.id = 'hotelapp-swal-styles';
    style.textContent = `
        .alert-popup-glass {
            background: rgba(255, 255, 255, 0.98) !important;
            backdrop-filter: blur(12px) saturate(180%);
            border: 1px solid rgba(11, 95, 165, 0.1);
            box-shadow: 0 25px 50px -12px rgba(11, 95, 165, 0.25) !important;
        }

        .alert-title {
            font-family: 'Poppins', sans-serif !important;
            font-weight: 700 !important;
            letter-spacing: -0.02em !important;
        }

        .alert-confirm-btn {
            padding: 0.8rem 2.5rem !important;
            font-size: 0.9rem !important;
            text-transform: uppercase !important;
            letter-spacing: 0.05em !important;
            box-shadow: 0 4px 15px rgba(11, 95, 165, 0.2) !important;
        }

        .alert-toast {
            font-family: 'Inter', sans-serif !important;
            font-weight: 600 !important;
            border-left: 5px solid rgba(255,255,255,0.3) !important;
        }

        @keyframes animate__fadeInScale {
            from { opacity: 0; transform: scale(0.85) translateY(30px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
        }

        .animate__animated.animate__fadeInScale {
            animation: animate__fadeInScale 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) !important;
        }
    `;
    document.head.appendChild(style);
}