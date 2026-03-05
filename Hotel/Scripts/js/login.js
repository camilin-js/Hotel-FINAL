document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.querySelector('.login-form');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');

    // Configuración de Alerta Bold Minimalism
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

        const loginData = {
            correo_usuario: emailInput.value.trim(),
            contrasena_usuario: passwordInput.value
        };

        try {
            // Loader inmersivo estilo HUD
            Swal.showLoading();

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
                    title: `¡Hola de nuevo, ${result.user.nombre}!`,
                    text: 'Estamos preparando tu próxima aventura...',
                    timer: 1800,
                    showConfirmButton: false,
                    timerProgressBar: true
                }).then(() => {
                    window.location.href = '/cliente/busqueda.html';
                });
            } else {
                customAlert({
                    icon: 'error',
                    title: 'Acceso Denegado',
                    text: result.error || 'Credenciales inválidas',
                });
            }
        } catch (error) {
            customAlert({
                icon: 'warning',
                title: 'Error de Red',
                text: 'No logramos conectar con el centro de datos.',
            });
        }
    });
});