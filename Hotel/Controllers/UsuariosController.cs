using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Web.Http;
using System.Web.Http.Results;

namespace Hotel.Controllers
{
    // ==========================================
    // CONTROLADOR DE USUARIOS Y LOGIN
    // ==========================================
    [RoutePrefix("api/usuarios")]
    public class UsuariosController : ApiController
    {
        // DTO (Data Transfer Object) para recibir el JSON
        public class LoginRequest
        {
            public string correo_usuario { get; set; }
            public string contrasena_usuario { get; set; }
        }
        // DTO para Registro - Asegúrate de que coincida con el objeto en registro.js
        public class RegistroRequest
        {
            public string nombre_usuario { get; set; }
            public string apellido_usuario { get; set; }
            public string tipo_id_usuario { get; set; }
            public string numero_id_usuario { get; set; }
            public string correo_usuario { get; set; }
            public string telefono_usuario { get; set; }
            public string contrasena_usuario { get; set; }
            public string rol_usuario { get; set; }
        }
        // --- ENDPOINT REGISTRO ---
        [HttpPost]
        [Route("registrar")]
        public IHttpActionResult Registrar([FromBody] RegistroRequest request)
        {
            if (request == null) return BadRequest("Datos inválidos.");

            try
            {
                using (var db = new HOTEL0Entities())
                {
                    // Validar si el correo ya existe
                    if (db.Usuario.Any(u => u.correo_usuario.ToLower() == request.correo_usuario.ToLower()))
                    {
                        return Content(HttpStatusCode.Conflict, new { error = "El correo ya está registrado." });
                    }

                    // Crear el objeto usuario
                    Usuario nuevoUsuario = new Usuario
                    {
                        nombre_usuario = request.nombre_usuario,
                        apellido_usuario = request.apellido_usuario,
                        tipo_id_usuario = request.tipo_id_usuario,
                        numero_id_usuario = request.numero_id_usuario,
                        correo_usuario = request.correo_usuario.Trim().ToLower(),
                        telefono_usuario = request.telefono_usuario,
                        rol_usuario = "Cliente", // Forzamos el rol por seguridad
                        estado_usuario = true,
                        // Hasheamos la contraseña antes de guardar
                        contrasena_usuario = Restablecer.HashPasswordPublic(request.contrasena_usuario)
                    };

                    db.Usuario.Add(nuevoUsuario);
                    db.SaveChanges();

                    return Ok(new { mensaje = "Registro exitoso." });
                }
            }
            catch (Exception ex)
            {
                // Loguear el error 'ex' en tu servidor si es necesario
                return Content(HttpStatusCode.InternalServerError, new { error = "Error al crear la cuenta.", detalle = ex.Message });
            }
        }
        [HttpPost]
        [Route("login")]
        public IHttpActionResult Login([FromBody] LoginRequest request)
        {
            // 1. Validar que lleguen los datos
            if (request == null || string.IsNullOrWhiteSpace(request.correo_usuario) || string.IsNullOrWhiteSpace(request.contrasena_usuario))
            {
                return Content(HttpStatusCode.BadRequest, new { error = "El correo y la contraseña son obligatorios." });
            }

            // 2. Instanciar tu clase de seguridad
            Seguridad seguridad = new Seguridad();
            string rol;
            int id;

            // 3. Ejecutar la autenticación
            EstadoAuth estado = seguridad.Autenticar(request.correo_usuario, request.contrasena_usuario, out rol, out id);

            // 4. Manejar los diferentes estados y devolver el JSON correspondiente
            switch (estado)
            {
                case EstadoAuth.Exitoso:
                    string nombreUsuario = "Usuario";
                    using (var db = new HOTEL0Entities())
                    {
                        var user = db.Usuario.Find(id);
                        if (user != null)
                        {
                            nombreUsuario = user.nombre_usuario;
                        }
                    }

                    // Generación de un token dummy temporal
                    string tokenGenerado = Guid.NewGuid().ToString();

                    return Ok(new
                    {
                        token = tokenGenerado,
                        user = new
                        {
                            id = id,
                            nombre = nombreUsuario,
                            rol = rol
                        }
                    });

                case EstadoAuth.CredencialesInvalidas:
                    return Content(HttpStatusCode.Unauthorized, new { error = "Correo o contraseña incorrectos." });

                case EstadoAuth.Bloqueado:
                    return Content(HttpStatusCode.Forbidden, new { error = "Tu cuenta ha sido bloqueada temporalmente por demasiados intentos fallidos. Intenta más tarde." });

                case EstadoAuth.Ambiguo:
                    return Content(HttpStatusCode.Conflict, new { error = "Inconsistencia en la base de datos (Correos duplicados). Contacta soporte." });

                case EstadoAuth.Error:
                default:
                    return Content(HttpStatusCode.InternalServerError, new { error = "Ocurrió un error en el servidor al intentar procesar tu solicitud." });
            }
        }
    }
}