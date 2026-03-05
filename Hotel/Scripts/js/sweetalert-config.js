/**
 * sweetalert-config.js
 * Configuración global de SweetAlert2 para TurismoApp
 * Implementa Minimalismo Audaz + Diseño 3D + Microinteracciones
 */

/**
 * Alerta personalizada aplicando todas las tendencias de diseño
 * @param {Object} config - Configuración de SweetAlert2
 * @returns {Promise}
 */
const showAlert = (config = {}) => {
    return Swal.fire({
        background: 'var(--color-bg-light)',
        color: 'var(--color-text)',
        confirmButtonColor: 'var(--color-primary)',
        cancelButtonColor: 'var(--color-border)',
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
 * Alerta de éxito con animación y feedback
 * @param {String} title - Título del mensaje
 * @param {String} text - Texto del mensaje
 * @param {Number} timer - Tiempo en ms (sin timer si es 0)
 * @returns {Promise}
 */
const showSuccess = (title = '¡Éxito!', text = '', timer = 1500) => {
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
 * Alerta de error
 * @param {String} title - Título del mensaje
 * @param {String} text - Texto del mensaje
 * @returns {Promise}
 */
const showError = (title = 'Error', text = '') => {
    return showAlert({
        icon: 'error',
        title,
        text,
        confirmButtonText: 'Entendido'
    });
};

/**
 * Alerta de advertencia
 * @param {String} title - Título del mensaje
 * @param {String} text - Texto del mensaje
 * @returns {Promise}
 */
const showWarning = (title = 'Advertencia', text = '') => {
    return showAlert({
        icon: 'warning',
        title,
        text,
        confirmButtonText: 'Aceptar'
    });
};

/**
 * Alerta de información
 * @param {String} title - Título del mensaje
 * @param {String} text - Texto del mensaje
 * @returns {Promise}
 */
const showInfo = (title = 'Información', text = '') => {
    return showAlert({
        icon: 'info',
        title,
        text,
        confirmButtonText: 'Ok'
    });
};

/**
 * Diálogo de confirmación (Reemplaza confirm())
 * @param {String} title - Título del diálogo
 * @param {String} text - Texto del diálogo
 * @param {String} confirmText - Texto del botón confirmar
 * @param {String} cancelText - Texto del botón cancelar
 * @returns {Promise<Boolean>}
 */
const showConfirm = (
    title = '¿Confirmar?',
    text = '',
    confirmText = 'Sí, continuar',
    cancelText = 'Cancelar'
) => {
    return showAlert({
        title,
        text,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: confirmText,
        cancelButtonText: cancelText
    }).then(result => result.isConfirmed);
};

/**
 * Diálogo de eliminación (con animación de riesgo)
 * @param {String} elementName - Nombre del elemento a eliminar
 * @returns {Promise<Boolean>}
 */
const showDeleteConfirm = (elementName = 'este elemento') => {
    return showAlert({
        title: '¿Eliminar permanentemente?',
        html: `<p>Estás a punto de eliminar <strong>${elementName}</strong>.</p><p class="text-warning" style="color: #ef4444; margin-top: 10px;">⚠️ Esta acción <strong>NO se puede deshacer</strong></p>`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar',
        reverseButtons: true
    }).then(result => result.isConfirmed);
};

/**
 * Mostrar un cargador/loader
 */
const showLoading = () => {
    Swal.showLoading();
};

/**
 * Ocultar/cerrar el alert actual
 */
const closeAlert = () => {
    Swal.close();
};

/**
 * Toast (notificación tipo toast en la esquina)
 * @param {String} message - Mensaje a mostrar
 * @param {String} type - 'success' | 'error' | 'warning' | 'info'
 * @param {Number} timer - Duración en ms
 */
const showToast = (message = '', type = 'success', timer = 3000) => {
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: timer,
        timerProgressBar: true,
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
 * Modal de paso a paso (para múltiples pasos)
 * @param {Array} steps - Array de pasos
 * @param {Function} onComplete - Callback al completar
 */
const showStepModal = (steps = [], onComplete = null) => {
    let currentStep = 0;

    const showStep = () => {
        if (currentStep >= steps.length) {
            if (onComplete) onComplete();
            return;
        }

        const step = steps[currentStep];
        showAlert({
            title: step.title,
            html: step.html || step.text,
            icon: step.icon || 'info',
            showCancelButton: currentStep > 0,
            showConfirmButton: true,
            confirmButtonText: currentStep === steps.length - 1 ? 'Finalizar' : 'Siguiente',
            cancelButtonText: 'Anterior'
        }).then(result => {
            if (result.isConfirmed) {
                currentStep++;
                showStep();
            } else if (result.dismiss) {
                currentStep--;
                showStep();
            }
        });
    };

    showStep();
};

/**
 * Agregar estilos CSS personalizados para animaciones
 */
if (!document.querySelector('#swal-animations-style')) {
    const style = document.createElement('style');
    style.id = 'swal-animations-style';
    style.textContent = `
        /* Estilos personalizados para SweetAlert2 */
        .alert-popup-glass {
            background: linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(230, 249, 255, 0.8) 100%) !important;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.8);
            box-shadow: 0 20px 40px rgba(11, 95, 165, 0.12), 0 5px 15px rgba(0, 0, 0, 0.05) !important;
        }

        .alert-title {
            font-family: 'Poppins', sans-serif !important;
            font-size: 1.5rem !important;
            font-weight: 700 !important;
            color: var(--color-text) !important;
            margin-bottom: 12px !important;
        }

        .alert-content {
            color: var(--color-text-light) !important;
            line-height: 1.6;
        }

        .alert-confirm-btn,
        .alert-cancel-btn {
            border-radius: 0.75rem !important;
            padding: 0.75rem 2rem !important;
            font-weight: 600 !important;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
            border: none !important;
        }

        .alert-confirm-btn {
            background: var(--gradient-primary) !important;
            color: white !important;
            box-shadow: 0 4px 20px rgba(11, 95, 165, 0.08) !important;
        }

        .alert-confirm-btn:hover {
            transform: translateY(-2px) !important;
            box-shadow: 0 10px 30px rgba(11, 95, 165, 0.12) !important;
        }

        .alert-confirm-btn:active {
            transform: translateY(0) !important;
        }

        .alert-cancel-btn {
            background: var(--color-border) !important;
            color: var(--color-text) !important;
            margin-left: 10px !important;
        }

        .alert-cancel-btn:hover {
            background: #e5e7eb !important;
        }

        .alert-toast {
            background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-secondary) 100%) !important;
            color: white !important;
            border-radius: 0.75rem !important;
            box-shadow: var(--shadow-lg) !important;
        }

        .text-warning {
            color: #f59e0b !important;
        }

        @keyframes animate__fadeInScale {
            from {
                opacity: 0;
                transform: scale(0.9) translateY(-20px);
            }
            to {
                opacity: 1;
                transform: scale(1) translateY(0);
            }
        }

        @keyframes animate__fadeOutScale {
            from {
                opacity: 1;
                transform: scale(1) translateY(0);
            }
            to {
                opacity: 0;
                transform: scale(0.9) translateY(-20px);
            }
        }

        .animate__animated.animate__fadeInScale {
            animation: animate__fadeInScale 0.3s ease-out !important;
        }

        .animate__animated.animate__fadeOutScale {
            animation: animate__fadeOutScale 0.2s ease-in !important;
        }
    `;
    document.head.appendChild(style);
}
