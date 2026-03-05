using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;
using System.Web.Mvc;

namespace Hotel.Controllers
{
    public class HomeController : Controller
    {
        // Agrega esto a HomeController.cs para que login.cshtml funcione
        // Acción para mostrar la página de Login
        public ActionResult Login()
        {
            return View(); // Esto buscará Views/Home/login.cshtml
        }

        // Acción para la página de Bienvenida
        public ActionResult Bienvenido()
        {
            return View(); // Esto buscará Views/Home/bienvenido.cshtml
        }

        // Acción para Registro de usuarios
        public ActionResult Registro()
        {
            return View(); // Esto buscará Views/Home/registro.cshtml
        }

        // Acción para Recuperación de cuenta
        public ActionResult Recuperacion()
        {
            return View(); // Esto buscará Views/Home/recuperacion.cshtml
        }

        // Acción para Cambio de Contraseña
        public ActionResult Cambio_Contrasena()
        {
            return View(); // Esto buscará Views/Home/cambio_contrasena.cshtml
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