using System;
using System.Collections.Generic;
using System.Linq;
using System.Web.Mvc;
using System.Data.Entity;
using Hotel;
using Hotel.Helpers;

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
            int idUsuario = SesionUsuario.ObtenerId(Session);
            string nombreUsuario = "";
            string correoUsuario = "";

            if (idUsuario == 0)
            {
                return RedirectToAction("Login", "Home");
            }

            using (var db = new HOTEL0Entities())
            {
                var usuario = db.Usuario.Find(idUsuario);
                if (usuario != null)
                {
                    nombreUsuario = usuario.nombre_usuario;
                    correoUsuario = usuario.correo_usuario;
                }
                
                // Actualizar automáticamente reservas finalizadas (fecha_fin_reserva < hoy y estado Confirmada)
                var reservasPorActualizar = db.Reserva
                    .Where(r => r.id_usuario == idUsuario
                        && r.fecha_fin_reserva < DateTime.Now
                        && r.estado_reserva == "Confirmada")
                    .ToList();

                foreach (var reserva in reservasPorActualizar)
                {
                    reserva.estado_reserva = "Finalizada";
                }
                if (reservasPorActualizar.Any())
                {
                    db.SaveChanges();
                }

                var reservas = db.Reserva
                    .Where(r => r.id_usuario == idUsuario)
                    .Include(r => r.Habitacion)
                    .Include(r => r.Factura)
                    .Include(r => r.Reserva_Servicio.Select(rs => rs.Servicio))
                    .OrderByDescending(r => r.fecha_ini_reserva)
                    .ToList();

                var reservasActivas = reservas.Where(r => r.estado_reserva != "Finalizada" && r.estado_reserva != "Completada").ToList();
                ViewBag.TotalReservas = reservasActivas.Count;
                ViewBag.ReservasConfirmadas = reservasActivas.Count(r => r.estado_reserva == "Confirmada" || r.estado_reserva == "Pendiente");
                ViewBag.ReservasCompletadas = reservas.Count(r => r.estado_reserva == "Finalizada" || r.estado_reserva == "Completada");
                ViewBag.ReservasCanceladas = reservas.Count(r => r.estado_reserva == "Cancelada");

                var reservasRecientes = reservas
                    .Where(r => r.fecha_ini_reserva >= DateTime.Now.AddDays(-7))
                    .OrderByDescending(r => r.fecha_ini_reserva)
                    .Take(5)
                    .Select(r => new {
                        titulo = r.estado_reserva == "Confirmada" ? "Reserva #" + r.id_reserva + " confirmada" :
                                r.estado_reserva == "Pendiente" ? "Reserva #" + r.id_reserva + " pendiente de confirmación" :
                                "Reserva #" + r.id_reserva + " " + r.estado_reserva.ToLower(),
                        tipo = r.estado_reserva == "Confirmada" ? "confirmada" :
                               r.estado_reserva == "Pendiente" ? "pendiente" : "info",
                        fecha = r.fecha_ini_reserva
                    })
                    .ToList();
                ViewBag.Notificaciones = reservasRecientes;

                ViewBag.Reservas = reservas;
                ViewBag.NombreUsuario = nombreUsuario;
                ViewBag.CorreoUsuario = correoUsuario;
            }

            return View("~/Views/cliente/reservas.cshtml");
        }

        public ActionResult Detalle(int id)
        {
            int idUsuario = SesionUsuario.ObtenerId(Session);

            if (idUsuario == 0)
            {
                return RedirectToAction("Login", "Home");
            }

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

                int idUsuario = SesionUsuario.ObtenerId(Session);

                if (idUsuario == 0)
                {
                    return Json(new { success = false, message = "Debe iniciar sesión para realizar una reserva" });
                }

                DateTime fechaEntrada = DateTime.Parse(request.fecha_entrada);
                DateTime fechaSalida = DateTime.Parse(request.fecha_salida);
                int noches = (fechaSalida - fechaEntrada).Days;
                if (noches <= 0)
                {
                    return Json(new { success = false, message = "Las fechas no son válidas" });
                }

                if (!string.IsNullOrEmpty(request.observaciones) && request.observaciones.Length > 100)
                {
                    return Json(new { success = false, message = "Las solicitudes especiales no pueden exceder 100 caracteres" });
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

                    var fechaCreacion = DateTime.Now;
                    TempData["Reserva_" + nuevaReserva.id_reserva + "_FechaCreacion"] = fechaCreacion.ToString("yyyy-MM-dd HH:mm:ss");
                    TempData.Keep();

                    Response.Cookies["Reserva_" + nuevaReserva.id_reserva + "_FechaPago"].Value = fechaCreacion.ToString("yyyy-MM-dd HH:mm:ss");
                    Response.Cookies["Reserva_" + nuevaReserva.id_reserva + "_FechaPago"].Expires = fechaCreacion.AddHours(2);

                    // Guardar servicios extra en Reserva_Servicio
                    decimal totalServicios = 0;
                    if (request.servicios != null && request.servicios.Any())
                    {
                        foreach (var svc in request.servicios)
                        {
                            var servicio = db.Servicio
                                .FirstOrDefault(s => s.nombre_servicio == svc.nombre);
                            
                            if (servicio != null)
                            {
                                var reservaServicio = new Reserva_Servicio
                                {
                                    id_reserva = nuevaReserva.id_reserva,
                                    id_servicio = servicio.id_servicio,
                                    cantidad = 1,
                                    precio_unitario = svc.precio
                                };
                                db.Reserva_Servicio.Add(reservaServicio);
                                totalServicios += svc.precio;
                            }
                        }
                        db.SaveChanges();
                    }

                    // Calcular totales incluyendo servicios
                    decimal subtotalConServicios = subtotal + totalServicios;
                    decimal iva = Math.Round(subtotalConServicios * 0.19m, 2);
                    decimal descuento = 0;
                    decimal total = subtotalConServicios + iva;

                    // Crear la descripción de la factura incluyendo servicios
                    string descripcionFactura = $"Reserva {habitacion.tipo_habitacion} - {noches} noche{(noches > 1 ? "s" : "")}";
                    if (request.servicios != null && request.servicios.Any())
                    {
                        var nombresServicios = string.Join(", ", request.servicios.Select(s => s.nombre));
                        descripcionFactura += $"\nServicios: {nombresServicios}";
                    }
                    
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
            int idUsuario = SesionUsuario.ObtenerId(Session);

            if (idUsuario == 0)
            {
                return RedirectToAction("Login", "Home");
            }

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

                string fechaPagoKey = "Reserva_" + reserva.id_reserva + "_FechaPago";
                var cookie = Request.Cookies[fechaPagoKey];
                DateTime? fechaPago = null;

                if (cookie != null && !string.IsNullOrEmpty(cookie.Value))
                {
                    fechaPago = DateTime.Parse(cookie.Value);
                    TimeSpan tiempoTranscurrido = DateTime.Now - fechaPago.Value;
                    if (tiempoTranscurrido.TotalHours >= 2)
                    {
                        return Json(new { success = false, message = "No puedes cancelar la reserva después de 2 horas de su confirmación de pago" });
                    }
                }
                else
                {
                    return Json(new { success = false, message = "No se puede verificar el tiempo de cancelación. Contacte al soporte." });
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
            int idUsuario = SesionUsuario.ObtenerId(Session);

            if (idUsuario == 0)
            {
                return RedirectToAction("Login", "Home");
            }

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
        public List<ServicioExtraRequest> servicios { get; set; }
    }

    public class ServicioExtraRequest
    {
        public string nombre { get; set; }
        public decimal precio { get; set; }
    }
}
