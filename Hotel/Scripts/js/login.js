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

    // Definición de rutas (Movida aquí para que sea accesible en el scope)
    const ROUTES = {
        Admin: '/Admin/Dashboard',
        Cliente: '/cliente/habitaciones',
        Default: '/Home/Bienvenido'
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
                // Mantengo el doble check solicitado
                if (response.ok) {
                    localStorage.setItem('token', result.token);
                    localStorage.setItem('user', JSON.stringify(result.user));

                    const userRole = result.user.rol; // "Admin" o "Cliente"
                    let redirectUrl = '';

                    // Lógica de redirección basada en el rol
                    if (userRole === 'Admin') {
                        redirectUrl = ROUTES.Admin;
                    } else if (userRole === 'Cliente') {
                        redirectUrl = ROUTES.Cliente;
                    } else {
                        redirectUrl = ROUTES.Default; // Ruta de seguridad por defecto
                    }

                    // Se aplica la lógica de redirección dinámica que tenías repetida
                    const finalRedirect = ROUTES[result.user.rol] || ROUTES.Default;

                    customAlert({
                        icon: 'success',
                        title: `\u00A1Bienvenido, ${result.user.nombre}!`,
                        text: 'Preparando acceso al sistema...',
                        timer: 1500,
                        showConfirmButton: false,
                        timerProgressBar: true
                    }).then(() => {
                        // Corregido: Ahora usa la variable dinámica en lugar de la ruta estática
                        window.location.href = finalRedirect;
                    });
                }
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