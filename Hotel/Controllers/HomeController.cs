using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;
using System.Web.Mvc;

namespace Hotel.Controllers
{
    public class HomeController : Controller
    {
        public ActionResult Index()
        {
            return View();
        }

        public ActionResult habitaciones()
        {
            return View("~/Views/cliente/habitaciones.cshtml");
        }

        public ActionResult detalle()
        {
            
            return View("~/Views/cliente/detalle.cshtml");
        }

        public ActionResult PageNotFound()
        {
            return View("Error404");
        }
    }
}