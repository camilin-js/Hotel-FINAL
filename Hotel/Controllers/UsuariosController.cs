using System;
using System.Linq;
using System.Net;
using System.Web;
using System.Web.Http;

namespace Hotel.Controllers
{
    /// <summary>
    /// Controlador de API para la gestión de usuarios, autenticación y registro.
    /// </summary>
    [RoutePrefix("api/usuarios")]
    public class UsuariosController : ApiController
    {
        // --- DATA TRANSFER OBJECTS (DTOs) ---

        public class LoginRequest
        {
            public string correo_usuario { get; set; }
            public string contrasena_usuario { get; set; }
        }

        public class RegistroRequest
        {
            public string nombre_usuario { get; set; }
            public string apellido_usuario { get; set; }
            public string tipo_id_usuario { get; set; }
            public string numero_id_usuario { get; set; }
            public string correo_usuario { get; set; }
            public string telefono_usuario { get; set; }
            public string contrasena_usuario { get; set; }
        }

        // --- ENDPOINTS ---

        /// <summary>
        /// Registra un nuevo cliente en el sistema.
        /// </summary>
        [HttpPost]
        [Route("registrar")]
        public IHttpActionResult Registrar([FromBody] RegistroRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.correo_usuario))
                return BadRequest("Los datos de registro son incompletos.");

            try
            {
                using (var db = new HOTEL0Entities())
                {
                    string emailNormalizado = request.correo_usuario.Trim().ToLower();

                    if (db.Usuario.Any(u => u.correo_usuario.ToLower() == emailNormalizado))
                    {
                        return Content(HttpStatusCode.Conflict, new { error = "El correo electrónico ya se encuentra registrado." });
                    }

                    var nuevoUsuario = new Usuario
                    {
                        nombre_usuario = request.nombre_usuario.Trim(),
                        apellido_usuario = request.apellido_usuario.Trim(),
                        tipo_id_usuario = request.tipo_id_usuario,
                        numero_id_usuario = request.numero_id_usuario,
                        correo_usuario = emailNormalizado,
                        telefono_usuario = request.telefono_usuario,
                        rol_usuario = "Cliente", // Por seguridad, siempre registramos como Cliente
                        estado_usuario = true,
                        contrasena_usuario = Restablecer.HashPasswordPublic(request.contrasena_usuario)
                    };

                    db.Usuario.Add(nuevoUsuario);
                    db.SaveChanges();

                    return Ok(new { mensaje = "Cuenta creada exitosamente." });
                }
            }
            catch (Exception ex)
            {
                // En producción, loguear 'ex' en un archivo o base de datos de errores
                return Content(HttpStatusCode.InternalServerError, new { error = "No se pudo completar el registro.", detalle = ex.Message });
            }
        }

        /// <summary>
        /// Autentica a un usuario y gestiona la sesión en el servidor.
        /// </summary>
        [HttpPost]
        [Route("login")]
        public IHttpActionResult Login([FromBody] LoginRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.correo_usuario) || string.IsNullOrWhiteSpace(request.contrasena_usuario))
            {
                return BadRequest("Correo y contraseña son requeridos.");
            }

            var seguridad = new Seguridad();
            string rol;
            int id;

            EstadoAuth estado = seguridad.Autenticar(request.correo_usuario, request.contrasena_usuario, out rol, out id);

            switch (estado)
            {
                case EstadoAuth.Exitoso:
                    return ManejarLoginExitoso(id, rol);

                case EstadoAuth.CredencialesInvalidas:
                    return Content(HttpStatusCode.Unauthorized, new { error = "Las credenciales ingresadas son incorrectas." });

                case EstadoAuth.Bloqueado:
                    return Content(HttpStatusCode.Forbidden, new { error = "Cuenta bloqueada temporalmente por seguridad." });

                case EstadoAuth.Ambiguo:
                    return Content(HttpStatusCode.Conflict, new { error = "Error de integridad: múltiples cuentas detectadas." });

                default:
                    return Content(HttpStatusCode.InternalServerError, new { error = "Error interno al procesar el inicio de sesión." });
            }
        }

        // --- MÉTODOS PRIVADOS DE APOYO ---

        private IHttpActionResult ManejarLoginExitoso(int userId, string userRole)
        {
            using (var db = new HOTEL0Entities())
            {
                var user = db.Usuario.FirstOrDefault(u => u.id_usuario == userId);
                if (user == null) return NotFound();

                // 1. Persistencia de Sesión (Importante para AdminController)
                if (HttpContext.Current?.Session != null)
                {
                    HttpContext.Current.Session["UsuarioId"] = user.id_usuario;
                    HttpContext.Current.Session["UsuarioRol"] = user.rol_usuario.Trim();
                    HttpContext.Current.Session["UsuarioNombre"] = user.nombre_usuario;
                }

                // 2. Respuesta al Frontend
                return Ok(new
                {
                    token = Guid.NewGuid().ToString(), // Token temporal
                    user = new
                    {
                        id = user.id_usuario,
                        nombre = user.nombre_usuario,
                        rol = user.rol_usuario.Trim()
                    }
                });
            }
        }
    }
}