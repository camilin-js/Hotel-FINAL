using System;
using System.Linq;
using System.Web.Mvc;
using Hotel; // Asegúrate de que apunte a donde está tu clase Restablecer

namespace Hotel.Controllers
{
    public class RecuperacionController : Controller
    {
        // Acción que carga la vista (la página HTML que mostraste)
        public ActionResult Index()
        {
            return View();
        }

        [HttpPost]
        public JsonResult SolicitarToken(string correo)
        {
            var servicio = new Restablecer();
            string resultado = servicio.Solicitar(correo);

            // Verificamos si el resultado es el código de 5 dígitos
            if (resultado.Length == 5 && resultado.All(char.IsDigit))
            {
                return Json(new { success = true, message = "Código enviado" });
            }

            // Si no es un número, es un mensaje de error (ej: "Correo no encontrado")
            return Json(new { success = false, message = resultado });
        }
        [HttpPost]
        public ActionResult GuardarNuevaClave(string nuevaClave)
        {
            string token = Session["TokenRecuperacion"] as string;
            if (string.IsNullOrEmpty(token)) return RedirectToAction("Index");

            var servicio = new Restablecer();
            if (servicio.EjecutarCambio(token, nuevaClave))
            {
                Session.Remove("TokenRecuperacion"); // Limpiamos la sesión por seguridad
                return View("Exito");
            }
            return View("Error");
        }
        [HttpPost]
        public JsonResult ValidarToken(string token)
        {
            var servicio = new Restablecer();
            if (servicio.EsTokenValido(token))
            {
                // GUARDAMOS EL TOKEN EN SESIÓN: 
                // Esto es vital para que la página de "Cambio de Clave" sepa a quién modificar
                Session["TokenRecuperacion"] = token;
                return Json(new { success = true });
            }

            return Json(new { success = false, message = "El código es incorrecto o ya expiró." });
        }
    }
}