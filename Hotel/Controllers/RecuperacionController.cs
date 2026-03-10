using Hotel;
using System;
using System.Net;
using System.Web.Mvc;

namespace Hotel.Controllers
{
    [RoutePrefix("Recuperacion")]
    public class RecuperacionController : Controller
    {
        // Instancia única para consistencia en todo el flujo
        private readonly Restablecer _servicio = new Restablecer();

        [HttpPost]
        [Route("SolicitarToken")]
        public JsonResult SolicitarToken(string correo)
        {
            try
            {
                // CORRECCIÓN CS0029: Capturamos el objeto completo, no un string
                ResultadoSolicitud resultado = _servicio.Solicitar(correo);

                if (resultado.Exito)
                {
                    // Vital: Guardamos el token en sesión para que el flujo sea seguro
                    Session["TokenRecuperacion"] = resultado.TokenGenerado;
                    return Json(new { success = true, message = resultado.Mensaje });
                }

                return Json(new { success = false, message = resultado.Mensaje });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error en el servidor: " + ex.Message });
            }
        }

        [HttpPost]
        [Route("ValidarToken")]
        public JsonResult ValidarToken(string token)
        {
            try
            {
                if (_servicio.EsTokenValido(token))
                {
                    // Aseguramos el token validado en la sesión para el cambio de clave
                    Session["TokenRecuperacion"] = token;
                    return Json(new { success = true });
                }
                return Json(new { success = false, message = "El código es incorrecto o ha expirado." });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error de validación: " + ex.Message });
            }
        }

        [HttpPost]
        [Route("GuardarNuevaClave")]
        public JsonResult GuardarNuevaClave(string nuevaClave)
        {
            // Recuperamos el token de la sesión del servidor
            string token = Session["TokenRecuperacion"] as string;

            if (string.IsNullOrWhiteSpace(token))
            {
                return Json(new { success = false, message = "La sesión ha expirado. Por favor, solicita un nuevo código." });
            }

            try
            {
                bool cambiado = _servicio.EjecutarCambio(token, nuevaClave);

                if (cambiado)
                {
                    // Limpieza de seguridad: El token ya no debe ser usable tras el éxito
                    Session.Remove("TokenRecuperacion");
                    return Json(new { success = true, message = "Contraseña actualizada exitosamente." });
                }

                return Json(new { success = false, message = "No se pudo actualizar la contraseña. El código ya no es válido." });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error crítico: " + ex.Message });
            }
        }
    }
}