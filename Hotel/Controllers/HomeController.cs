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

        // Mi Perfil
        public ActionResult perfil()
        {
            return View("~/Views/cliente/perfil.cshtml");
        }


        public ActionResult PageNotFound()
        {
            return View("Error404");
        }
    }
}