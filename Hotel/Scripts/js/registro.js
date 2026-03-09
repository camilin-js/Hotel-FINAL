/**
 * registro.js - Versión con Unicode y manejo amigable de errores
 */
document.addEventListener('DOMContentLoaded', () => {
    const registroForm = document.querySelector('.register-form');

    const customAlert = (config) => {
        return Swal.fire({
            ...config,
            background: 'var(--card)',
            color: 'var(--foreground)',
            confirmButtonColor: 'var(--primary)',
            customClass: { popup: '3d-shadow-class', title: 'font-poppins-bold' },
            showClass: { popup: 'animate__animated animate__fadeInDown' },
            didOpen: (popup) => { popup.style.borderRadius = '15px'; }
        });
    };

    if (!registroForm) return;

    registroForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const datosRegistro = {
            nombre_usuario: document.getElementById('nombre_usuario')?.value.trim(),
            apellido_usuario: document.getElementById('apellido_usuario')?.value.trim(),
            tipo_id_usuario: document.getElementById('tipo_id_usuario')?.value,
            numero_id_usuario: document.getElementById('numero_id_usuario')?.value.trim(),
            correo_usuario: document.getElementById('correo_usuario')?.value.trim(),
            telefono_usuario: document.getElementById('telefono_usuario')?.value.trim(),
            contrasena_usuario: document.getElementById('contrasena_usuario')?.value,
            rol_usuario: 'Cliente'
        };

        try {
            Swal.fire({
                title: 'Procesando...',
                allowOutsideClick: false,
                didOpen: () => Swal.showLoading()
            });

            const response = await fetch('/api/usuarios/registrar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosRegistro)
            });

            const responseText = await response.text();

            if (responseText.trim().startsWith('<')) {
                console.error("Respuesta inesperada del servidor:", responseText);
                throw new Error("Error en la comunicaci\u00F3n con el servidor.");
            }

            const result = JSON.parse(responseText);

            if (response.ok) {
                customAlert({
                    icon: 'success',
                    title: '\u00A1Registro Exitoso!',
                    text: 'Bienvenido al sistema. Ya puedes iniciar sesi\u00F3n.',
                    timer: 1500,
                    showConfirmButton: false,
                    timerProgressBar: true
                }).then(() => {
                    window.location.href = '/Home/Login';
                });
            } else if (response.status === 409) {
                // Caso específico para correos ya registrados
                customAlert({
                    icon: 'warning',
                    title: 'Atenci\u00F3n',
                    text: result.error || 'Este correo electr\u00F3nico ya se encuentra registrado.'
                });
            } else {
                // Otros errores (400, 500, etc.)
                customAlert({
                    icon: 'error',
                    title: 'Error',
                    text: result.error || 'Ocurri\u00F3 un problema al procesar su solicitud.'
                });
            }
        } catch (error) {
            customAlert({
                icon: 'error',
                title: 'Error de Conexi\u00F3n',
                text: 'No fue posible conectar con el servidor. Por favor, int\u00E9ntelo m\u00E1s tarde.'
            });
        }
    });
});