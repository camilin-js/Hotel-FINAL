using System;
using System.Collections.Generic;
using System.Linq;
using System.Web.Mvc;
using System.Data.Entity;
using Hotel;
using Hotel.Helpers;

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
        public ActionResult Factura(int id = 0)
        {
            int idUsuario = SesionUsuario.ObtenerId(Session);
            if (idUsuario == 0)
            {
                return RedirectToAction("Login", "Home");
            }

            // Si no viene con ID, intentar obtener del TempData
            if (id == 0)
            {
                var reservaTemp = TempData["ReservaConfirmada"] as Reserva;
                if (reservaTemp != null)
                {
                    id = reservaTemp.id_reserva;
                }
                else
                {
                    return RedirectToAction("Habitaciones", "Habitaciones");
                }
            }

            Reserva reservaConfirmada = null;
            Factura factura = null;

            using (var db = new HOTEL0Entities())
            {
                reservaConfirmada = db.Reserva
                    .Include(r => r.Habitacion)
                    .Include(r => r.Factura)
                    .Include(r => r.Usuario)
                    .FirstOrDefault(r => r.id_reserva == id && r.id_usuario == idUsuario);

                factura = reservaConfirmada?.Factura.FirstOrDefault();
            }

            if (reservaConfirmada == null || factura == null)
            {
                return RedirectToAction("Habitaciones", "Habitaciones");
            }

            using (var db = new HOTEL0Entities())
            {
                var habitacion = db.Habitacion.Find(reservaConfirmada.id_habitacion);
                
                // Usar el usuario cargado con Include (reservaConfirmada.Usuario)
                var usuario = reservaConfirmada.Usuario;

                if (habitacion != null)
                {
                    ViewBag.HabitacionNombre = habitacion.tipo_habitacion;
                }

                // Calcular noches y totales
                int noches = (reservaConfirmada.fecha_fin_reserva - reservaConfirmada.fecha_ini_reserva).Days;
                decimal precioNoche = habitacion != null ? habitacion.precio_habitacion : 0;
                decimal subtotal = precioNoche * noches;
                decimal iva = Math.Round(subtotal * 0.19m, 2);
                decimal total = factura.total_factura;

                string nombreHabitacion = habitacion != null ? habitacion.tipo_habitacion : "Habitación";

                // Construir datos del huésped de forma segura
                string nombreCompleto = "";
                string email = "";
                string telefono = "";
                string documento = "";

                if (usuario != null)
                {
                    nombreCompleto = ((usuario.nombre_usuario ?? "") + " " + (usuario.apellido_usuario ?? "")).Trim();
                    email = usuario.correo_usuario ?? "";
                    telefono = usuario.telefono_usuario ?? "";
                    documento = ((usuario.tipo_id_usuario ?? "") + " " + (usuario.numero_id_usuario ?? "")).Trim();
                }

                // Datos del huésped desde el usuario logueado
                ViewBag.DatosPago = new
                {
                    nombre_huesped = nombreCompleto,
                    email_huesped = email,
                    telefono_huesped = telefono,
                    documento_huesped = documento,
                    metodo_pago = "tarjeta",
                    noches = noches,
                    precio_noche = precioNoche,
                    subtotal = subtotal,
                    iva = iva,
                    total = total,
                    nombre_habitacion = nombreHabitacion
                };

                ViewBag.DatosReserva = new
                {
                    id_reserva = reservaConfirmada.id_reserva,
                    fecha_ini_reserva = reservaConfirmada.fecha_ini_reserva,
                    fecha_fin_reserva = reservaConfirmada.fecha_fin_reserva
                };
            }

            ViewBag.Reserva = reservaConfirmada;
            ViewBag.Factura = factura;

            return View("~/Views/cliente/factura.cshtml");
        }

        public ActionResult Reservas()
        {
            return RedirectToAction("MisReservas", "ClienteReserva");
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
