/**
 * registro.js - Versi�n con Unicode y manejo amigable de errores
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

        const nombre = document.getElementById('nombre_usuario')?.value.trim();
        const apellido = document.getElementById('apellido_usuario')?.value.trim();
        const tipoId = document.getElementById('tipo_id_usuario')?.value;
        const numeroId = document.getElementById('numero_id_usuario')?.value.trim();
        const correo = document.getElementById('correo_usuario')?.value.trim();
        const telefono = document.getElementById('telefono_usuario')?.value.trim();
        const contrasena = document.getElementById('contrasena_usuario')?.value;
        const confirmarContrasena = document.getElementById('confirmar_contrasena')?.value;

        // Validar nombre (máx 50 caracteres, solo letras)
        if (!nombre) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'Ingrese su nombre.' });
            return;
        }
        if (nombre.length > 50) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'El nombre no puede exceder 50 caracteres.' });
            return;
        }
        if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/.test(nombre)) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'El nombre debe contener solo letras.' });
            return;
        }

        // Validar apellido (máx 50 caracteres, solo letras)
        if (!apellido) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'Ingrese su apellido.' });
            return;
        }
        if (apellido.length > 50) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'El apellido no puede exceder 50 caracteres.' });
            return;
        }
        if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/.test(apellido)) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'El apellido debe contener solo letras.' });
            return;
        }

        // Validar número de ID (7-10 dígitos numéricos)
        if (!numeroId) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'Ingrese su número de identificación.' });
            return;
        }
        if (numeroId.length < 7 || numeroId.length > 10) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'El número de ID debe tener entre 7 y 10 dígitos.' });
            return;
        }
        if (!/^\d+$/.test(numeroId)) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'El número de ID debe contener solo dígitos numéricos.' });
            return;
        }

        // Validar correo (máx 50 caracteres)
        if (!correo) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'Ingrese su correo electrónico.' });
            return;
        }
        if (correo.length > 50) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'El correo no puede exceder 50 caracteres.' });
            return;
        }
        if (!correo.includes('@')) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'Ingrese un correo electrónico válido.' });
            return;
        }

        // Validar teléfono (máx 15 dígitos numéricos)
        if (!telefono) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'Ingrese su número de teléfono.' });
            return;
        }
        if (telefono.length > 15) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'El teléfono no puede exceder 15 dígitos.' });
            return;
        }
        if (!/^\d+$/.test(telefono)) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'El teléfono debe contener solo dígitos numéricos.' });
            return;
        }

        // Validar contraseña (mín 8, máx 25)
        if (!contrasena) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'Ingrese una contraseña.' });
            return;
        }
        if (contrasena.length < 8 || contrasena.length > 25) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'La contraseña debe tener entre 8 y 25 caracteres.' });
            return;
        }

        // Validar contraseña (letras + números + caracteres especiales)
        const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,25}$/;
        if (!passwordRegex.test(contrasena)) {
            customAlert({ icon: 'warning', title: 'Contraseña Inválida', text: 'La contraseña debe contener al menos una letra, un número y un carácter especial (@$!%*#?&).' });
            return;
        }

        // Validar que contraseñas coincidan
        if (contrasena !== confirmarContrasena) {
            customAlert({ icon: 'warning', title: 'Validación', text: 'Las contraseñas no coinciden.' });
            return;
        }

        const datosRegistro = {
            nombre_usuario: nombre,
            apellido_usuario: apellido,
            tipo_id_usuario: tipoId,
            numero_id_usuario: numeroId,
            correo_usuario: correo,
            telefono_usuario: telefono,
            contrasena_usuario: contrasena,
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
                // Caso espec�fico para correos ya registrados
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