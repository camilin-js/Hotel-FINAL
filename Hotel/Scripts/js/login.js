/**
 * login.js - Versión final con Unicode y manejo de estados
 */
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.querySelector('.login-form');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');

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

        const loginData = {
            correo_usuario: emailInput.value.trim(),
            contrasena_usuario: passwordInput.value
        };

        try {
            Swal.fire({ title: 'Procesando...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

            const response = await fetch('/api/usuarios/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(loginData)
            });

            const result = await response.json();

            if (response.ok) {
                localStorage.setItem('token', result.token);
                localStorage.setItem('user', JSON.stringify(result.user));

                customAlert({
                    icon: 'success',
                    title: `\u00A1Bienvenido, ${result.user.nombre}!`,
                    text: 'Accediendo al panel de gesti\u00F3n...',
                    timer: 1800,
                    showConfirmButton: false,
                    timerProgressBar: true
                }).then(() => {
                    window.location.href = '/cliente/detalle';
                });
            } else {
                // Manejo de errores basado en el código HTTP del controlador
                const tituloError = response.status === 401 ? 'Acceso Denegado' : 'Atenci\u00F3n';
                customAlert({
                    icon: response.status === 403 ? 'warning' : 'error',
                    title: tituloError,
                    text: result.error || 'Ocurri\u00F3 un error al intentar iniciar sesi\u00F3n.'
                });
            }
        } catch (error) {
            customAlert({
                icon: 'warning',
                title: 'Error de Red',
                text: 'No logramos conectar con el servidor de HotelApp.'
            });
        }
    });
});