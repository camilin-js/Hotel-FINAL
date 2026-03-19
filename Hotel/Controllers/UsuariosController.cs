using System;
using System.Collections.Generic;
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

                var httpContext = HttpContext.Current;
                if (httpContext?.Session != null)
                {
                    httpContext.Session["UsuarioId"] = user.id_usuario;
                    httpContext.Session["UsuarioRol"] = user.rol_usuario.Trim();
                    httpContext.Session["UsuarioNombre"] = user.nombre_usuario;
                }

                return Ok(new
                {
                    token = Guid.NewGuid().ToString(),
                    user = new
                    {
                        id = user.id_usuario,
                        nombre = user.nombre_usuario,
                        rol = user.rol_usuario.Trim()
                    }
                });
            }
        }

        // --- Dentro de UsuariosController.cs ---

        public class HuespedTablaDTO
        {
            public string initials { get; set; }
            public string color { get; set; }
            public string nombre { get; set; }
            public string email { get; set; }
            public string telf { get; set; }
            public int res { get; set; }
            public string gasto { get; set; }
            public string estado { get; set; }
            public string numero_id { get; set; }
            public string tipo_id { get; set; }
            public string rol { get; set; }
        }

        [HttpGet]
        [Route("listarHuespedes")]
        public IHttpActionResult ListarHuespedes()
        {
            try
            {
                using (var db = new HOTEL0Entities())
                {
                    string[] palette = { "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#3B82F6", "#EC4899" };
                    Random rnd = new Random();

                    var usuarios = db.Usuario.Where(u => u.rol_usuario == "Cliente").ToList();

                    var listaHuespedes = usuarios.Select(u => new HuespedTablaDTO
                    {
                        nombre = $"{u.nombre_usuario} {u.apellido_usuario}",
                        initials = ((u.nombre_usuario?.Substring(0, 1) ?? "") + (u.apellido_usuario?.Substring(0, 1) ?? "")).ToUpper(),
                        color = palette[rnd.Next(palette.Length)],
                        email = u.correo_usuario,
                        telf = u.telefono_usuario ?? "Sin telefono",
                        estado = u.estado_usuario ? "Activo" : "Inactivo",
                        numero_id = u.numero_id_usuario ?? "",
                        tipo_id = u.tipo_id_usuario ?? "",
                        rol = u.rol_usuario.Trim(),
                        res = db.Reserva.Count(r => r.id_usuario == u.id_usuario),
                        gasto = "$" + (db.Factura.Where(f => f.Reserva.id_usuario == u.id_usuario)
                                                 .Sum(f => (decimal?)f.total_factura) ?? 0).ToString("N0")
                    }).ToList();

                    var stats = new DashboardClientesDTO
                    {
                        Lista = listaHuespedes,
                        Total = usuarios.Count,
                        Activos = usuarios.Count(u => u.estado_usuario),
                        Inactivos = usuarios.Count(u => !u.estado_usuario),
                        IngresosTotales = "$" + (db.Factura.Sum(f => (decimal?)f.total_factura) ?? 0).ToString("N0")
                    };

                    return Ok(stats);
                }
            }
            catch (Exception ex)
            {
                return InternalServerError(ex);
            }
        }

        public class DashboardClientesDTO
        {
            public List<HuespedTablaDTO> Lista { get; set; }
            public int Total { get; set; }
            public int Activos { get; set; }
            public int Inactivos { get; set; }
            public string IngresosTotales { get; set; }
        }

        [HttpPost]
        [Route("cambiarEstado")]
        public IHttpActionResult CambiarEstado([FromBody] Newtonsoft.Json.Linq.JObject data)
        {
            try
            {
                string email = data["email"]?.ToString();

                using (var db = new HOTEL0Entities())
                {
                    var usuario = db.Usuario.FirstOrDefault(u => u.correo_usuario == email);
                    if (usuario == null) return NotFound();

                    // Verificar si tiene reservas activas
                    int reservasActivas = db.Reserva.Count(r => r.id_usuario == usuario.id_usuario);
                    if (reservasActivas > 0)
                    {
                        return Content(HttpStatusCode.Conflict, new { 
                            error = $"No se puede cambiar el estado. Este cliente tiene {reservasActivas} reserva(s) activa(s) asociada(s)." 
                        });
                    }

                    // Si está intentando desactivar (cambiar a false) y tiene reservas, no permitir
                    if (!usuario.estado_usuario && reservasActivas > 0)
                    {
                        return Content(HttpStatusCode.Conflict, new { 
                            error = $"No se puede desactivar. Este cliente tiene {reservasActivas} reserva(s) activa(s)." 
                        });
                    }

                    usuario.estado_usuario = !usuario.estado_usuario;
                    db.SaveChanges();

                    return Ok(new
                    {
                        nuevoEstado = usuario.estado_usuario ? "Activo" : "Inactivo",
                        mensaje = "Estado actualizado correctamente"
                    });
                }
            }
            catch (Exception ex)
            {
                return InternalServerError(ex);
            }
        }

        [HttpDelete]
        [Route("eliminarUsuario")]
        public IHttpActionResult EliminarUsuario(string email)
        {
            if (string.IsNullOrWhiteSpace(email))
            {
                return BadRequest("El correo del usuario es requerido.");
            }

            try
            {
                using (var db = new HOTEL0Entities())
                {
                    var usuario = db.Usuario.FirstOrDefault(u => u.correo_usuario == email);

                    if (usuario == null)
                    {
                        return NotFound();
                    }

                    if (usuario.rol_usuario.Trim() == "Admin")
                    {
                        return Content(HttpStatusCode.Forbidden, new { error = "No se pueden eliminar cuentas de administrador desde este módulo." });
                    }

                    // Verificar si tiene reservas asociadas
                    int reservasActivas = db.Reserva.Count(r => r.id_usuario == usuario.id_usuario);
                    if (reservasActivas > 0)
                    {
                        return Content(HttpStatusCode.Conflict, new { 
                            error = $"No se puede eliminar. Este cliente tiene {reservasActivas} reserva(s) activa(s) asociada(s)." 
                        });
                    }

                    db.Usuario.Remove(usuario);
                    db.SaveChanges();

                    return Ok(new { mensaje = "Usuario eliminado permanentemente del sistema." });
                }
            }
            catch (Exception ex)
            {
                return Content(HttpStatusCode.InternalServerError, new
                {
                    error = "No se pudo eliminar el usuario.",
                    detalle = ex.Message
                });
            }
        }
        public class ActualizarHuespedDTO
        {
            public string email { get; set; }
            public string tipo_id { get; set; }
            public string numero_id { get; set; }
            public string rol { get; set; }
        }
        [HttpPost]
        [Route("actualizarDetalles")]
        public IHttpActionResult ActualizarDetalles([FromBody] ActualizarHuespedDTO data)
        {
            // 1. Validación de entrada básica (Solo email es obligatorio para buscar)
            if (data == null || string.IsNullOrWhiteSpace(data.email))
                return BadRequest("Los datos de entrada son insuficientes (Falta Email).");

            try
            {
                using (var db = new HOTEL0Entities())
                {
                    // 2. Búsqueda del usuario
                    var usuario = db.Usuario.FirstOrDefault(u => u.correo_usuario == data.email);
                    if (usuario == null) return NotFound();

                    // 3. Actualización de campos (SOLO identidad)
                    // Usamos el operador ?. para evitar errores si los campos vienen nulos
                    usuario.tipo_id_usuario = data.tipo_id?.Trim();
                    usuario.numero_id_usuario = data.numero_id?.Trim();

                    // NOTA: No tocamos usuario.rol_usuario para que se mantenga el original de la DB

                    // 4. Persistencia
                    db.SaveChanges();

                    return Ok(new { mensaje = "Datos de identidad actualizados correctamente" });
                }
            }
            catch (Exception ex)
            {
                return InternalServerError(ex);
            }
        }
    }
}