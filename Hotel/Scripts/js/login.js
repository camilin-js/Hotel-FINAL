/**
 * login.js - HotelApp
 * Maneja la autenticación, validaciones y redirecciones dinámicas.
 * Endpoint: POST /Home/ProcesarLogin (MVC con sesión de servidor)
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
        
        // Validar que no esté vacío
        if (!emailValue) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'Ingrese su correo electrónico.' });
            return;
        }
        
        // Validar longitud máxima del email (50 caracteres)
        if (emailValue.length > 50) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'El correo no puede exceder 50 caracteres.' });
            return;
        }
        
        // Validar formato de email
        if (!emailValue.includes('@')) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'Ingrese un correo válido.' });
            return;
        }
        
        const passwordValue = passwordInput.value;
        
        // Validar longitud mínima de contraseña (8 caracteres)
        if (passwordValue.length < 8) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'La contraseña debe tener al menos 8 caracteres.' });
            return;
        }
        
        // Validar longitud máxima de contraseña (25 caracteres)
        if (passwordValue.length > 25) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'La contraseña no puede exceder 25 caracteres.' });
            return;
        }

        // Estado de carga inicial
        Swal.fire({
            title: 'AUTENTICANDO...',
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        try {
            // Llamamos al endpoint MVC que sí gestiona sesiones de servidor correctamente
            const response = await fetch('/Home/ProcesarLogin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    correo_usuario: emailValue,
                    contrasena_usuario: passwordInput.value
                })
            });

            const result = await response.json();

            if (response.ok && result.success) {
                // La sesión ya fue guardada en el servidor.
                // Usamos la URL de redirección que el propio servidor nos indica.
                customAlert({
                    icon: 'success',
                    title: `¡Bienvenido, ${result.nombre}!`,
                    text: 'Redirigiendo al sistema...',
                    timer: 1500,
                    showConfirmButton: false
                }).then(() => {
                    window.location.href = result.redirect;
                });

            } else {
                // ERROR CONTROLADO: El servidor responde con error (400, 401, 403, 409)
                customAlert({
                    icon: 'error',
                    title: 'Acceso Denegado',
                    text: result.error || 'Credenciales inválidas.'
                });
            }
        } catch (error) {
            // ERROR DE RED: Fallo de conexión
            customAlert({
                icon: 'warning',
                title: 'Error de Conexión',
                text: 'No logramos conectar con el servidor de HotelApp.'
            });
        }
    });
});
