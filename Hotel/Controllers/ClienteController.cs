using System;
using System.Web.Mvc;

namespace Hotel.Controllers
{

    public class ClienteController : Controller
    {
        public ActionResult habitaciones()
        {
            return View("~/Views/cliente/habitaciones.cshtml");
        }

        public ActionResult detalle()
        {

            return View("~/Views/cliente/detalle.cshtml");
        }

       
        // Proceso de pago
        public ActionResult pago()
        {
            return View("~/Views/cliente/pago.cshtml");
        }

        // Factura despues del pago
        public ActionResult factura()
        {
            return View("~/Views/cliente/factura.cshtml");
        }

        // Mis Reservas
        public ActionResult reservas()
        {
            return View("~/Views/cliente/reservas.cshtml");
        }

        // Chatbot IA
        public ActionResult chatbot()
        {
            return View("~/Views/cliente/chatbot.cshtml");
        }
    }
}