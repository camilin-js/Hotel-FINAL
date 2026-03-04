/**
 * login.js - Adaptado para HotelApp
 * Gestión de acceso con diseño Bold Minimalism
 */

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.querySelector('.login-form');
    // Asegúrate de que los IDs en tu HTML coincidan: 'email' y 'password'
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');

    /**
     * Configuración de Alerta Personalizada (Design System HotelApp)
     */
    const customAlert = (config) => {
        return Swal.fire({
            ...config,
            background: 'var(--card)',
            color: 'var(--foreground)',
            confirmButtonColor: 'var(--primary)',
            borderRadius: '1.25rem',
            customClass: {
                popup: '3d-shadow-popup',
                title: 'font-poppins-bold'
            },
            showClass: {
                popup: 'animate__animated animate__fadeIn'
            }
        });
    };

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Estructura de datos según tu modelo de Usuario
        const loginData = {
            correo_usuario: emailInput.value.trim(),
            contrasena_usuario: passwordInput.value
        };

        try {
            // Loader inmersivo estilo HUD (Heads-Up Display)
            Swal.showLoading();

            const response = await fetch('/api/usuarios/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(loginData)
            });

            const result = await response.json();

            if (response.ok) {
                // Guardamos sesión
                localStorage.setItem('token', result.token);
                localStorage.setItem('user', JSON.stringify(result.user));

                // Mensaje de bienvenida adaptado a HotelApp
                customAlert({
                    icon: 'success',
                    title: `\u00A1Bienvenido, ${result.user.nombre}!`, // ¡Bienvenido!
                    text: 'Accediendo al panel de gesti\u00F3n...', // gestión
                    timer: 1800,
                    showConfirmButton: false,
                    timerProgressBar: true
                }).then(() => {
                    // Redirección según el rol o página principal del hotel
                    // Ajustado a tu ruta de ASP.NET (ej: Home o Dashboard)
                    window.location.href = '/Dashboard/Index';
                });
            } else {
                // Error de credenciales
                customAlert({
                    icon: 'error',
                    title: 'Acceso Denegado',
                    text: result.error || 'Correo o contrase\u00F1a incorrectos.', // contraseña
                });
            }
        } catch (error) {
            console.error('Error de red:', error);
            customAlert({
                icon: 'warning',
                title: 'Error de Red',
                text: 'No logramos conectar con el servidor de HotelApp.',
            });
        }
    });
});