using Hotel; // Asegúrate de que apunte a donde está tu clase Restablecer
using System;
using System.Linq;
using System.Net;
using System.Web.Mvc;

namespace Hotel.Controllers
{
    public class RecuperacionController : Controller
    {

        [HttpPost]
        public JsonResult SolicitarToken(string correo)
        {
            var servicio = new Restablecer();
            string resultado = servicio.Solicitar(correo);

            // Si el resultado empieza con "Éxito", devolvemos true
            if (resultado.StartsWith("Éxito"))
            {
                return Json(new { success = true, message = resultado });
            }

            // Si hubo error, devolvemos false con el mensaje correspondiente
            return Json(new { success = false, message = resultado });
        }
        [HttpPost]
        public ActionResult GuardarNuevaClave(string nuevaClave)
        {
            // 1. Verificación de sesión: Si el token no existe, el flujo es inválido.
            string token = Session["TokenRecuperacion"] as string;

            if (string.IsNullOrWhiteSpace(token))
            {
                // Retornamos 401 Unauthorized para que el frontend sepa que debe redirigir al login
                return new HttpStatusCodeResult(HttpStatusCode.Unauthorized, "La sesión de recuperación ha expirado.");
            }

            try
            {
                var servicio = new Restablecer();

                // 2. Ejecutar el cambio en la base de datos
                // Nota: Asegúrate de que EjecutarCambio realice el hash correctamente
                bool cambiado = servicio.EjecutarCambio(token, nuevaClave);

                if (cambiado)
                {
                    // 3. Limpieza de seguridad: El token no debe reutilizarse
                    Session.Remove("TokenRecuperacion");

                    // Retornamos 200 OK para que el frontend dispare la animación de éxito
                    return new HttpStatusCodeResult(HttpStatusCode.OK);
                }

                // Si el token era válido en sesión pero falló en BD, algo inesperado ocurrió
                return new HttpStatusCodeResult(HttpStatusCode.InternalServerError, "No se pudo actualizar la contraseña.");
            }
            catch (Exception ex)
            {
                // En un entorno de producción, aquí deberías loguear 'ex'
                return new HttpStatusCodeResult(HttpStatusCode.InternalServerError, "Error crítico al procesar la solicitud." + ex);
            }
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