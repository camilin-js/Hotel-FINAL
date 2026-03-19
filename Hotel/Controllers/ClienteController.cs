using System;
using System.Collections.Generic;
using System.Linq;
using System.Web.Mvc;
using System.Data.Entity;
using Hotel;

namespace Hotel.Controllers
{
    public class ClienteController : Controller
    {
        // Redirigir a HabitacionesController
        public ActionResult Habitaciones()
        {
            return RedirectToAction("Habitaciones", "Habitaciones");
        }

        public ActionResult Detalle(int id)
        {
            return RedirectToAction("Detalle", "Habitaciones", new { id = id });
        }

        public ActionResult Pago()
        {
            return RedirectToAction("Pago", "Habitaciones");
        }

        // Factura despues del pago
        public ActionResult Factura()
        {
            var reservaConfirmada = TempData["ReservaConfirmada"] as Reserva;
            var factura = TempData["Factura"] as Factura;

            if (reservaConfirmada == null || factura == null)
            {
                return RedirectToAction("Habitaciones", "Habitaciones");
            }

            using (var db = new HOTEL0Entities())
            {
                var habitacion = db.Habitacion.Find(reservaConfirmada.id_habitacion);
                if (habitacion != null)
                {
                    ViewBag.HabitacionNombre = habitacion.tipo_habitacion;
                }
            }

            ViewBag.Reserva = reservaConfirmada;
            ViewBag.Factura = factura;

            return View("~/Views/cliente/factura.cshtml");
        }

        // Mis Reservas - Redirigir a ReservasController
        public ActionResult Reservas()
        {
            return RedirectToAction("MisReservas", "Reservas");
        }

        // Mi Perfil - Redirigir a PerfilController
        public ActionResult Perfil()
        {
            return RedirectToAction("Index", "Perfil");
        }

        // Chatbot IA
        public ActionResult Chatbot()
        {
            return View("~/Views/cliente/chatbot.cshtml");
        }
    }
}
