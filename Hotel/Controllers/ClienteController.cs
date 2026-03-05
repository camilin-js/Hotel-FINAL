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
    }
}