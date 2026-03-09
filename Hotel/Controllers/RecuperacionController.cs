using Hotel;
using System;
using System.Web.Mvc;

[RoutePrefix("Recuperacion")]
public class RecuperacionController : Controller
{
    [HttpPost]
    [Route("SolicitarToken")]
    public JsonResult SolicitarToken(string correo)
    {
        try
        {
            var servicio = new Restablecer();
            string resultado = servicio.Solicitar(correo);

            if (resultado.StartsWith("Éxito"))
            {
                return Json(new { success = true, message = resultado });
            }
            return Json(new { success = false, message = resultado });
        }
        catch (Exception ex)
        {
            return Json(new { success = false, message = "Error interno: " + ex.Message });
        }
    }

    [HttpPost]
    [Route("GuardarNuevaClave")]
    public ActionResult GuardarNuevaClave(string nuevaClave)
    {
        string token = Session["TokenRecuperacion"] as string;

        if (string.IsNullOrWhiteSpace(token))
        {
            return new HttpStatusCodeResult(401, "La sesión ha expirado.");
        }

        try
        {
            var servicio = new Restablecer();
            bool cambiado = servicio.EjecutarCambio(token, nuevaClave);

            if (cambiado)
            {
                Session.Remove("TokenRecuperacion");
                return new HttpStatusCodeResult(200);
            }
            return new HttpStatusCodeResult(500, "No se pudo actualizar.");
        }
        catch (Exception ex)
        {
            return new HttpStatusCodeResult(500, "Error crítico: " + ex.Message);
        }
    }

    [HttpPost]
    [Route("ValidarToken")]
    public JsonResult ValidarToken(string token)
    {
        try
        {
            var servicio = new Restablecer();
            if (servicio.EsTokenValido(token))
            {
                Session["TokenRecuperacion"] = token;
                return Json(new { success = true });
            }
            return Json(new { success = false, message = "Código incorrecto o expirado." });
        }
        catch (Exception ex)
        {
            return Json(new { success = false, message = "Error: " + ex.Message });
        }
    }
}