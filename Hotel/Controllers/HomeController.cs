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

        public ActionResult Bienvenido()
        {
            // Retorna la vista principal de la Landing Page
            return View();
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
            // Si no hay token en sesión, el usuario intentó acceder directamente a la URL
            if (Session["TokenRecuperacion"] == null)
            {
                return RedirectToAction("Login", "Home");
            }
            return View();
        }

        public ActionResult PageNotFound()
        {
            return View("Error404");
        }
    }
}