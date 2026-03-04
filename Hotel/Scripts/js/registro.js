/**
 * registro.js
 * Maneja el registro con diseño Bold Minimalism y microinteracciones.
 */

document.addEventListener('DOMContentLoaded', () => {
    const registroForm = document.querySelector('.register-form');

    // Función de alerta personalizada que rige el diseño global
    const customAlert = (config) => {
        return Swal.fire({
            ...config,
            background: 'var(--card)',
            color: 'var(--foreground)',
            confirmButtonColor: 'var(--primary)',
            borderRadius: '15px',
            customClass: {
                popup: '3d-shadow-class',
                title: 'font-poppins-bold'
            },
            // Animación de entrada inmersiva
            showClass: {
                popup: 'animate__animated animate__fadeInDown'
            }
        });
    };

    registroForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const nombre_usuario = document.getElementById('nombre_usuario').value.trim();
        const contrasena_usuario = document.getElementById('contrasena_usuario').value;
        const confirmar_contrasena = document.getElementById('confirmar_contrasena').value;

        // 1. Validación de contraseñas iguales
        if (contrasena_usuario !== confirmar_contrasena) {
            customAlert({
                icon: 'warning',
                title: '¡Ups!',
                text: 'Las contraseñas no coinciden. Por favor, verifica.',
            });
            return;
        }

        // 2. Validación de longitud mínima
        if (contrasena_usuario.length < 6) {
            customAlert({
                icon: 'info',
                title: 'Seguridad',
                text: 'La contraseña debe tener al menos 6 caracteres para proteger tu cuenta.',
            });
            return;
        }

        const datosRegistro = {
            nombre_usuario,
            apellido_usuario: document.getElementById('apellido_usuario').value.trim(),
            tipo_id_usuario: document.getElementById('tipo_id_usuario').value,
            numero_id_usuario: document.getElementById('numero_id_usuario').value.trim(),
            correo_usuario: document.getElementById('correo_usuario').value.trim(),
            telefono_usuario: document.getElementById('telefono_usuario').value.trim(),
            direccion_usuario: document.getElementById('direccion_usuario').value.trim(),
            contrasena_usuario,
            rol_usuario: 'CLIENTE',
            foto_perfil: null
        };

        try {
            // Mostrar un pequeño loader inmersivo mientras procesa
            Swal.showLoading();

            const response = await fetch('/api/usuarios/registrar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosRegistro)
            });

            const result = await response.json();

            if (response.ok) {
                // Éxito: Registro completado
                customAlert({
                    icon: 'success',
                    title: '¡A VOLAR!',
                    text: 'Tu cuenta de viajero está lista. ¡Bienvenido a la aventura!',
                    confirmButtonText: 'Comenzar ahora'
                }).then(() => {
                    window.location.href = '/';
                });
            } else {
                // Error devuelto por el servidor (ej: correo duplicado)
                customAlert({
                    icon: 'error',
                    title: 'Error en el registro',
                    text: result.detalle || result.error || 'No pudimos crear tu cuenta.',
                });
            }

        } catch (error) {
            console.error('Error de conexión:', error);
            customAlert({
                icon: 'error',
                title: 'Sin conexión',
                text: 'Parece que el servidor está descansando. Inténtalo de nuevo más tarde.',
            });
        }
    });
});