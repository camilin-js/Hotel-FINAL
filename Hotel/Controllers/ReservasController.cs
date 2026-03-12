using System;
using System.Collections.Generic;
using System.Linq;
using System.Web.Mvc;
using System.Data.Entity;
using Hotel;

namespace Hotel.Controllers
{
    public class ReservasController : Controller
    {
        public ActionResult Index()
        {
            return RedirectToAction("MisReservas");
        }

        public ActionResult MisReservas()
        {
            int idUsuario = 1;

            using (var db = new HOTEL0Entities())
            {
                var reservas = db.Reserva
                    .Where(r => r.id_usuario == idUsuario)
                    .Include(r => r.Habitacion)
                    .Include(r => r.Factura)
                    .OrderByDescending(r => r.fecha_ini_reserva)
                    .ToList();

                ViewBag.Reservas = reservas;
            }

            return View("~/Views/cliente/reservas.cshtml");
        }

        public ActionResult Detalle(int id)
        {
            int idUsuario = 1;

            using (var db = new HOTEL0Entities())
            {
                var reserva = db.Reserva
                    .Include(r => r.Habitacion)
                    .Include(r => r.Factura)
                    .FirstOrDefault(r => r.id_reserva == id && r.id_usuario == idUsuario);

                if (reserva == null)
                {
                    return HttpNotFound("Reserva no encontrada");
                }

                ViewBag.Reserva = reserva;
            }

            return View("~/Views/cliente/reserva_detalle.cshtml");
        }

        [HttpGet]
        public ActionResult TestPago()
        {
            return Json(new { success = true, message = "Ruta funcionando" }, JsonRequestBehavior.AllowGet);
        }

        [HttpPost]
        public ActionResult ProcesarPago(PagoRequest request)
        {
            try
            {
                if (request.id_habitacion == 0 || string.IsNullOrEmpty(request.fecha_entrada) || string.IsNullOrEmpty(request.fecha_salida))
                {
                    return Json(new { success = false, message = "Datos de reserva incompletos" });
                }

                int idUsuario = 1;

                DateTime fechaEntrada = DateTime.Parse(request.fecha_entrada);
                DateTime fechaSalida = DateTime.Parse(request.fecha_salida);
                int noches = (fechaSalida - fechaEntrada).Days;
                if (noches <= 0)
                {
                    return Json(new { success = false, message = "Las fechas no son válidas" });
                }

                using (var db = new HOTEL0Entities())
                {
                    var habitacion = db.Habitacion.Find(request.id_habitacion);
                    if (habitacion == null)
                    {
                        return Json(new { success = false, message = "Habitación no encontrada" });
                    }

                    // Backend C# hace todos los cálculos
                    decimal precioNoche = habitacion.precio_habitacion;
                    decimal subtotal = precioNoche * noches;
                    decimal iva = Math.Round(subtotal * 0.19m, 2);
                    decimal descuento = 0;
                    decimal total = subtotal + iva;

                    // Crear la reserva en la base de datos
                    var nuevaReserva = new Reserva
                    {
                        id_habitacion = request.id_habitacion,
                        id_usuario = idUsuario,
                        estado_reserva = "Confirmada",
                        fecha_ini_reserva = fechaEntrada,
                        fecha_fin_reserva = fechaSalida
                    };

                    db.Reserva.Add(nuevaReserva);
                    db.SaveChanges();

                    // Crear la factura asociada a la reserva
                    string descripcionFactura = $"Reserva {habitacion.tipo_habitacion} - {noches} noche{(noches > 1 ? "s" : "")}";
                    
                    var factura = new Factura
                    {
                        id_reserva = nuevaReserva.id_reserva,
                        fecha_impreso = DateTime.Now,
                        estado_pago = "Pagado",
                        descripcion_factura = descripcionFactura,
                        total_factura = total
                    };

                    db.Factura.Add(factura);
                    db.SaveChanges();

                    // Guardar datos en TempData para la factura
                    TempData["ReservaConfirmada"] = nuevaReserva;
                    TempData["Factura"] = factura;
                    TempData["DatosPago"] = new
                    {
                        nombre_huesped = request.nombre_huesped ?? "",
                        email_huesped = request.email_huesped ?? "",
                        telefono_huesped = request.telefono_huesped ?? "",
                        documento_huesped = request.documento_huesped ?? "",
                        metodo_pago = request.metodo_pago ?? "tarjeta",
                        noches = noches,
                        precio_noche = precioNoche,
                        subtotal = subtotal,
                        iva = iva,
                        descuento = descuento,
                        total = total
                    };
                    TempData.Keep("ReservaConfirmada");
                    TempData.Keep("Factura");
                    TempData.Keep("DatosPago");

                    return Json(new { success = true, redirectUrl = Url.Action("Factura", "Reservas", new { id = nuevaReserva.id_reserva }) });
                }
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error al procesar el pago: " + ex.Message });
            }
        }

        [HttpPost]
        public ActionResult Cancelar(int id)
        {
            try
            {
                int idUsuario = 1;

                using (var db = new HOTEL0Entities())
                {
                    var reserva = db.Reserva
                        .FirstOrDefault(r => r.id_reserva == id && r.id_usuario == idUsuario);

                    if (reserva == null)
                    {
                        return Json(new { success = false, message = "Reserva no encontrada" });
                    }

                    if (reserva.estado_reserva == "Cancelada")
                    {
                        return Json(new { success = false, message = "La reserva ya está cancelada" });
                    }

                    if (reserva.estado_reserva == "Finalizada")
                    {
                        return Json(new { success = false, message = "No se puede cancelar una reserva finalizada" });
                    }

                    reserva.estado_reserva = "Cancelada";
                    db.SaveChanges();

                    return Json(new { success = true, message = "Reserva cancelada correctamente" });
                }
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error al cancelar: " + ex.Message });
            }
        }

        public ActionResult Factura(int id)
        {
            int idUsuario = 1;

            using (var db = new HOTEL0Entities())
            {
                var reserva = db.Reserva
                    .Include(r => r.Habitacion)
                    .Include(r => r.Factura)
                    .FirstOrDefault(r => r.id_reserva == id && r.id_usuario == idUsuario);

                if (reserva == null || reserva.Factura == null)
                {
                    return HttpNotFound("Factura no encontrada");
                }

                ViewBag.Reserva = reserva;
                ViewBag.Factura = reserva.Factura;
                ViewBag.Habitacion = reserva.Habitacion;
            }

            return View("~/Views/cliente/factura.cshtml");
        }
    }

    public class PagoRequest
    {
        public int id_habitacion { get; set; }
        public string fecha_entrada { get; set; }
        public string fecha_salida { get; set; }
        public string nombre_huesped { get; set; }
        public string email_huesped { get; set; }
        public string telefono_huesped { get; set; }
        public string documento_huesped { get; set; }
        public string metodo_pago { get; set; }
        public string observaciones { get; set; }
        public string numero_tarjeta { get; set; }
        public string mes_expiracion { get; set; }
        public string ano_expiracion { get; set; }
        public string cvv { get; set; }
        public string nombre_titular { get; set; }
    }
}
