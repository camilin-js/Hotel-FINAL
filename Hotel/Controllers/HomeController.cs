using System;
using System.Linq;
using System.Web.Mvc;

namespace Hotel.Controllers
{
    public class HomeController : Controller
    {
        // GET: Muestra la página de Login
        public ActionResult Login()
        {
            // Si ya está logueado, redirigir directamente
            if (Session["UsuarioRol"] != null)
            {
                string rol = Session["UsuarioRol"].ToString().Trim();
                if (string.Equals(rol, "Admin", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(rol, "Administrador", StringComparison.OrdinalIgnoreCase))
                    return RedirectToAction("Dashboard", "Admin");
                else
                    return RedirectToAction("Habitaciones", "Cliente");
            }
            return View();
        }

        // POST: Procesa el login y guarda la sesión correctamente
        [HttpPost]
        public JsonResult ProcesarLogin(string correo_usuario, string contrasena_usuario)
        {
            if (string.IsNullOrWhiteSpace(correo_usuario) || string.IsNullOrWhiteSpace(contrasena_usuario))
            {
                Response.StatusCode = 400;
                return Json(new { error = "Correo y contraseña son requeridos." });
            }

            try
            {
                var seguridad = new Seguridad();
                string rol;
                int id;

                EstadoAuth estado = seguridad.Autenticar(correo_usuario.Trim(), contrasena_usuario, out rol, out id);

                switch (estado)
                {
                    case EstadoAuth.Exitoso:
                        using (var db = new HOTEL0Entities())
                        {
                            var user = db.Usuario.FirstOrDefault(u => u.id_usuario == id);
                            if (user == null)
                            {
                                Response.StatusCode = 404;
                                return Json(new { error = "Usuario no encontrado." });
                            }

                            // Guardar sesión desde MVC (funciona correctamente a diferencia del ApiController)
                            Session["UsuarioId"]     = user.id_usuario;
                            Session["UsuarioRol"]    = user.rol_usuario.Trim();
                            Session["UsuarioNombre"] = user.nombre_usuario;

                            // Determinar redirección según el rol
                            string rolNormalizado = user.rol_usuario.Trim().ToLower();
                            string redirectUrl;

                            if (rolNormalizado == "admin" || rolNormalizado == "administrador")
                                redirectUrl = Url.Action("Dashboard", "Admin");
                            else
                                redirectUrl = Url.Action("Habitaciones", "Cliente");

                            return Json(new
                            {
                                success = true,
                                nombre  = user.nombre_usuario,
                                rol     = user.rol_usuario.Trim(),
                                redirect = redirectUrl
                            });
                        }

                    case EstadoAuth.CredencialesInvalidas:
                        Response.StatusCode = 401;
                        return Json(new { error = "Las credenciales ingresadas son incorrectas." });

                    case EstadoAuth.Bloqueado:
                        Response.StatusCode = 403;
                        return Json(new { error = "Cuenta bloqueada temporalmente por seguridad." });

                    case EstadoAuth.Ambiguo:
                        Response.StatusCode = 409;
                        return Json(new { error = "Error de integridad: múltiples cuentas detectadas." });

                    default:
                        Response.StatusCode = 500;
                        return Json(new { error = "Error interno al procesar el inicio de sesión." });
                }
            }
            catch (Exception ex)
            {
                Response.StatusCode = 500;
                return Json(new { error = "Error del servidor: " + ex.Message });
            }
        }

        public ActionResult Bienvenido()
        {
            return View();
        }

        public ActionResult Registro()
        {
            return View();
        }

        public ActionResult Recuperacion()
        {
            return View();
        }

        public ActionResult Cambio_Contrasena()
        {
            if (Session["TokenRecuperacion"] == null)
                return RedirectToAction("Login", "Home");
            return View();
        }

        public ActionResult PageNotFound()
        {
            return View("Error404");
        }
    }
}
