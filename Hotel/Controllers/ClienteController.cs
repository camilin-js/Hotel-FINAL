using System;
using System.Web.Mvc;

namespace Hotel.Controllers
{

    public class ClienteController : Controller
    {
        public ActionResult Habitaciones()
        {
            return View("~/Views/cliente/habitaciones.cshtml");
        }

        public ActionResult Detalle()
        {

            return View("~/Views/cliente/detalle.cshtml");
        }

       
        // Proceso de pago
        public ActionResult Pago()
        {
            return View("~/Views/cliente/pago.cshtml");
        }

        // Factura despues del pago
        public ActionResult Factura()
        {
            return View("~/Views/cliente/factura.cshtml");
        }

        // Mis Reservas
        public ActionResult Reservas()
        {
            return View("~/Views/cliente/reservas.cshtml");
        }

        // Chatbot IA
        public ActionResult Chatbot()
        {
            return View("~/Views/cliente/chatbot.cshtml");
        }
    }
}