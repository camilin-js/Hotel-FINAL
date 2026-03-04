/**
 * registro.js - Adaptado para HotelApp
 * Maneja el registro de nuevos usuarios con validación y diseño 3D.
 */

document.addEventListener('DOMContentLoaded', () => {
    const registroForm = document.querySelector('.register-form');

    // Función de alerta personalizada (Design System HotelApp)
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
                title: '\u00A1Ups!', // ¡Ups!
                text: 'Las contrase\u00F1as no coinciden. Por favor, verifique.', // contraseñas
            });
            return;
        }

        // 2. Validación de longitud mínima (Seguridad HotelApp)
        if (contrasena_usuario.length < 6) {
            customAlert({
                icon: 'info',
                title: 'Seguridad',
                text: 'La contrase\u00F1a debe tener al menos 6 caracteres para proteger su perfil.',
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
            // Loader inmersivo mientras se sincroniza con el servidor
            Swal.showLoading();

            const response = await fetch('/api/usuarios/registrar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosRegistro)
            });

            const result = await response.json();

            if (response.ok) {
                // Éxito: Registro completado en HotelApp
                customAlert({
                    icon: 'success',
                    title: '\u00A1REGISTRO EXITOSO!', // ¡REGISTRO EXITOSO!
                    text: 'Su perfil en HotelApp ha sido creado. Bienvenido al sistema.',
                    confirmButtonText: 'Acceder ahora'
                }).then(() => {
                    // Redirección al Home de la aplicación
                    window.location.href = '/Home/Index';
                });
            } else {
                // Error devuelto por el servidor
                customAlert({
                    icon: 'error',
                    title: 'Error en el registro',
                    text: result.detalle || result.error || 'No pudimos procesar su solicitud en este momento.',
                });
            }

        } catch (error) {
            console.error('Error de conexión:', error);
            customAlert({
                icon: 'error',
                title: 'Sin conexi\u00F3n', // conexión
                text: 'No logramos conectar con los servidores de HotelApp. Intente m\u00E1s tarde.',
            });
        }
    });
});