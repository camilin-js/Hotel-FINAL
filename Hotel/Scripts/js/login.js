/**
 * login.js - Versión final optimizada para HotelApp
 * Maneja la autenticación, validaciones y redirecciones dinámicas.
 */
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.querySelector('.login-form');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');

    // Alerta estilizada con diseño HUD
    const customAlert = (config) => {
        return Swal.fire({
            ...config,
            background: 'var(--card)',
            color: 'var(--foreground)',
            confirmButtonColor: 'var(--primary)',
            customClass: { popup: '3d-shadow-popup', title: 'font-poppins-bold' },
            showClass: { popup: 'animate__animated animate__fadeIn' }
        });
    };

    if (!loginForm) return;

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Validación básica de formato antes de enviar
        const emailValue = emailInput.value.trim();
        if (!emailValue.includes('@')) {
            customAlert({ icon: 'warning', title: 'Validaci\u00F3n', text: 'Ingrese un correo v\u00E1lido.' });
            return;
        }

        const loginData = {
            correo_usuario: emailValue,
            contrasena_usuario: passwordInput.value
        };

        // Estado de carga inicial
        Swal.fire({
            title: 'AUTENTICANDO...',
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        try {
            const response = await fetch('/api/usuarios/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(loginData)
            });

            // Intentamos parsear la respuesta del servidor
            const result = await response.json();

            if (response.ok) {
                // ÉXITO: Guardamos sesión y redirigimos
                localStorage.setItem('token', result.token);
                localStorage.setItem('user', JSON.stringify(result.user));

                // Mapeo dinámico de rutas basado en roles
                const roleMap = {
                    'Administrador': '/Admin/Dashboard',
                    'Cliente': '/Cliente/habitaciones'
                };
                const finalRedirect = roleMap[result.user.rol.trim()] || '/Home/Login';

                customAlert({
                    icon: 'success',
                    title: `\u00A1Bienvenido, ${result.user.nombre}!`,
                    text: 'Redirigiendo al sistema...',
                    timer: 1500,
                    showConfirmButton: false
                }).then(() => {
                    window.location.href = finalRedirect;
                });

            } else {
                // ERROR CONTROLADO: El servidor responde con error (401, 403, 409)
                customAlert({
                    icon: 'error',
                    title: 'Acceso Denegado',
                    text: result.error || 'Credenciales inv\u00E1lidas.'
                });
            }
        } catch (error) {
            // ERROR DE RED: Fallo de conexión
            customAlert({
                icon: 'warning',
                title: 'Error de Conexi\u00F3n',
                text: 'No logramos conectar con el servidor de HotelApp.'
            });
        }
    });
});

