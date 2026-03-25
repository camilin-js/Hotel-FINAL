using System;
using System.Collections.Generic;
using System.Linq;
using System.Web.Mvc;
using Hotel;
using Hotel.Helpers;

namespace Hotel.Controllers
{
    public class PerfilController : Controller
    {
        public ActionResult Index()
        {
            try
            {
                int idUsuario = SesionUsuario.ObtenerId(Session);

                if (idUsuario == 0)
                {
                    return RedirectToAction("Login", "Home");
                }

                using (var db = new HOTEL0Entities())
                {
                    var usuario = db.Usuario.Find(idUsuario);
                    if (usuario == null)
                    {
                        return RedirectToAction("Login", "Home");
                    }

                    ViewBag.NombreUsuario = usuario.nombre_usuario;
                    ViewBag.ApellidoUsuario = usuario.apellido_usuario;
                    ViewBag.TipoIdUsuario = usuario.tipo_id_usuario;
                    ViewBag.NumeroIdUsuario = usuario.numero_id_usuario;
                    ViewBag.TelefonoUsuario = usuario.telefono_usuario;
                    ViewBag.CorreoUsuario = usuario.correo_usuario;
                }

                return View("~/Views/cliente/perfil.cshtml");
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine("Error en PerfilController: " + ex.Message);
                return Content("Error: " + ex.Message);
            }
        }

        [HttpPost]
        public ActionResult ActualizarPerfil(string nombre, string apellido, string tipoDocumento, string numeroDocumento, string telefono)
        {
            int idUsuario = SesionUsuario.ObtenerId(Session);

            if (idUsuario == 0)
            {
                return Json(new { success = false, message = "Sesión expirada" });
            }

            if (string.IsNullOrWhiteSpace(nombre) || nombre.Length > 30)
            {
                return Json(new { success = false, message = "El nombre debe tener máximo 30 caracteres" });
            }

            if (string.IsNullOrWhiteSpace(apellido) || apellido.Length > 30)
            {
                return Json(new { success = false, message = "El apellido debe tener máximo 30 caracteres" });
            }

            if (string.IsNullOrWhiteSpace(numeroDocumento) || numeroDocumento.Length > 10)
            {
                return Json(new { success = false, message = "El número de documento debe tener máximo 10 dígitos" });
            }

            if (string.IsNullOrWhiteSpace(telefono) || telefono.Length > 15)
            {
                return Json(new { success = false, message = "El teléfono debe tener máximo 15 dígitos" });
            }

            try
            {
                using (var db = new HOTEL0Entities())
                {
                    var usuario = db.Usuario.Find(idUsuario);
                    if (usuario == null)
                    {
                        return Json(new { success = false, message = "Usuario no encontrado" });
                    }

                    usuario.nombre_usuario = nombre;
                    usuario.apellido_usuario = apellido;
                    usuario.tipo_id_usuario = tipoDocumento;
                    usuario.numero_id_usuario = numeroDocumento;
                    usuario.telefono_usuario = telefono;

                    db.SaveChanges();

                    Session["UsuarioNombre"] = $"{nombre} {apellido}".Trim();

                    return Json(new { success = true });
                }
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error al actualizar: " + ex.Message });
            }
        }
    }
}
