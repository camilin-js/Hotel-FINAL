using System;
using System.Collections.Generic;
using System.Linq;
using System.Web.Mvc;
using System.Data.Entity;
using Hotel;
using Hotel.Helpers;
using System.IO;
using System.Text;
using Rotativa;

namespace Hotel.Controllers
{
    public class ServicioPdfModel
    {
        public string Nombre { get; set; }
        public int Cantidad { get; set; }
        public decimal PrecioUnitario { get; set; }
        public decimal Total { get; set; }
    }

    public class FacturaPdfModel
    {
        public int IdReserva { get; set; }
        public string FechaActual { get; set; }
        public string NombreCliente { get; set; }
        public string DocumentoCliente { get; set; }
        public string EmailCliente { get; set; }
        public string TelefonoCliente { get; set; }
        public string TipoHabitacion { get; set; }
        public string FechaCheckin { get; set; }
        public string FechaCheckout { get; set; }
        public int Noches { get; set; }
        public decimal PrecioNoche { get; set; }
        public decimal SubtotalHabitacion { get; set; }
        public List<ServicioPdfModel> Servicios { get; set; }
        public decimal Subtotal { get; set; }
        public decimal Iva { get; set; }
        public decimal Total { get; set; }
    }

    public class ClienteReservaController : Controller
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

                var reservasPorActualizar = db.Reserva
                    .Where(r => r.id_usuario == idUsuario)
                    .ToList();

                foreach (var reserva in reservasPorActualizar)
                {
                    if (reserva.estado_reserva == "Pendiente" && reserva.fecha_ini_reserva <= DateTime.Now)
                    {
                        reserva.estado_reserva = "Activa";
                    }
                    else if (reserva.estado_reserva == "Activa" && reserva.fecha_fin_reserva < DateTime.Now)
                    {
                        reserva.estado_reserva = "Finalizada";

                        // Eliminar servicios asociados a la reserva finalizada
                        var serviciosReserva = db.Reserva_Servicio
                       .Where(rs => rs.id_reserva == reserva.id_reserva)
                       .ToList();

                        foreach (var servicio in serviciosReserva)
                        {
                            db.Reserva_Servicio.Remove(servicio);
                        }
                    }
                }
                if (reservasPorActualizar.Any())
                {
                    db.SaveChanges();
                }

                var reservasActivasAutomatico = db.Reserva
                    .Where(r => r.id_usuario == idUsuario
                        && r.estado_reserva == "Pendiente"
                        && r.fecha_ini_reserva <= DateTime.Now)
                    .ToList();

                foreach (var reserva in reservasActivasAutomatico)
                {
                    reserva.estado_reserva = "Activa";
                }

                if (reservasPorActualizar.Any() || reservasActivasAutomatico.Any())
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

                var reservasActivas = reservas.Where(r => r.estado_reserva != "Finalizada" && r.estado_reserva != "Cancelada").ToList();
                ViewBag.TotalReservas = reservasActivas.Count;
                ViewBag.ReservasActivas = reservasActivas.Count(r => r.estado_reserva == "Activa" || r.estado_reserva == "Pendiente");
                ViewBag.ReservasFinalizadas = reservas.Count(r => r.estado_reserva == "Finalizada");
                ViewBag.ReservasCanceladas = reservas.Count(r => r.estado_reserva == "Cancelada");

                var reservasRecientes = reservas
                    .Where(r => r.fecha_ini_reserva >= DateTime.Now.AddDays(-7))
                    .OrderByDescending(r => r.fecha_ini_reserva)
                    .Take(5)
                    .Select(r => new {
                        titulo = r.estado_reserva == "Activa" ? "Reserva #" + r.id_reserva + " activa" :
                                r.estado_reserva == "Pendiente" ? "Reserva #" + r.id_reserva + " pendiente" :
                                "Reserva #" + r.id_reserva + " " + r.estado_reserva.ToLower(),
                        tipo = r.estado_reserva == "Activa" ? "confirmada" :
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
                    try
                    {
                        var habitacion = db.Habitacion.Find(request.id_habitacion);
                        if (habitacion == null)
                        {
                            return Json(new { success = false, message = "Habitación no encontrada" });
                        }

                        var reservasConflicto = db.Reserva
                            .Where(r => r.id_habitacion == request.id_habitacion
                                     && (r.estado_reserva == "Activa" || r.estado_reserva == "Pendiente")
                                     && r.fecha_ini_reserva <= fechaSalida
                                     && r.fecha_fin_reserva >= fechaEntrada)
                            .Any();

                        if (reservasConflicto)
                        {
                            return Json(new { success = false, message = "La habitación no está disponible para las fechas seleccionadas" });
                        }

                        decimal precioNoche = habitacion.precio_habitacion;
                        decimal subtotal = precioNoche * noches;

                        string estadoInicial = fechaEntrada <= DateTime.Today ? "Activa" : "Pendiente";

                        var nuevaReserva = new Reserva
                        {
                            id_habitacion = request.id_habitacion,
                            id_usuario = idUsuario,
                            estado_reserva = estadoInicial,
                            fecha_ini_reserva = fechaEntrada,
                            fecha_fin_reserva = fechaSalida
                        };

                        db.Reserva.Add(nuevaReserva);
                        db.SaveChanges(); // Guardar para obtener id_reserva generado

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
                        }

                        decimal subtotalConServicios = subtotal + totalServicios;
                        decimal iva = Math.Round(subtotalConServicios * 0.19m, 2);
                        decimal descuento = 0;
                        decimal total = subtotalConServicios + iva;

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

                        var fechaCreacion = DateTime.Now;
                        TempData["Reserva_" + nuevaReserva.id_reserva + "_FechaCreacion"] = fechaCreacion.ToString("yyyy-MM-dd HH:mm:ss");
                        TempData.Keep();

                        Session["Reserva_" + nuevaReserva.id_reserva + "_FechaPago"] = fechaCreacion;

                        TempData["ReservaConfirmada"] = nuevaReserva;
                        TempData["Factura"] = factura;
                        TempData["DatosPago"] = new {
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

                        return Json(new { success = true, redirectUrl = Url.Action("Factura", "ClienteReserva", new { id = nuevaReserva.id_reserva }) });
                    }
                    catch (Exception ex)
                    {
                        var innerMsg = ex.InnerException != null 
                            ? (ex.InnerException.InnerException != null ? ex.InnerException.InnerException.Message : ex.InnerException.Message) 
                            : ex.Message;
                        return Json(new { success = false, message = "Error al procesar el pago: " + innerMsg });
                    }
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
                    return Json(new { success = false, message = "Debe iniciar sesión" });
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

                    var fechaPago = Session["Reserva_" + reserva.id_reserva + "_FechaPago"] as DateTime?;

                    if (fechaPago == null)
                    {
                        return Json(new { success = false, message = "No se puede verificar el tiempo de cancelación. Contacte al soporte." });
                    }

                    TimeSpan tiempoTranscurrido = DateTime.Now - fechaPago.Value;
                    if (tiempoTranscurrido.TotalHours >= 2)
                    {
                        return Json(new { success = false, message = "No puedes cancelar la reserva después de 2 horas de su confirmación de pago" });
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
                    .Include(r => r.Usuario)
                    .FirstOrDefault(r => r.id_reserva == id && r.id_usuario == idUsuario);

                var factura = reserva.Factura.FirstOrDefault();
                if (reserva == null || factura == null)
                {
                    return HttpNotFound("Factura no encontrada");
                }

                ViewBag.Reserva = reserva;
                ViewBag.Factura = factura;
                ViewBag.Habitacion = reserva.Habitacion;

                // Calcular noches
                int noches = (reserva.fecha_fin_reserva - reserva.fecha_ini_reserva).Days;
                decimal precioNoche = reserva.Habitacion != null ? reserva.Habitacion.precio_habitacion : 0;
                decimal subtotal = precioNoche * noches;
                decimal iva = Math.Round(subtotal * 0.19m, 2);
                decimal total = factura.total_factura;

                // Usar el usuario cargado con Include (reserva.Usuario) para datos del huésped
                var usuario = reserva.Usuario;

                string nombreHabitacion = reserva.Habitacion != null ? reserva.Habitacion.tipo_habitacion : "Habitación";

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

                ViewBag.DatosPago = new {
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

                ViewBag.DatosReserva = new {
                    id_reserva = reserva.id_reserva,
                    fecha_ini_reserva = reserva.fecha_ini_reserva,
                    fecha_fin_reserva = reserva.fecha_fin_reserva
                };
            }

            return View("~/Views/cliente/factura.cshtml");
        }

<<<<<<< Updated upstream
        [HttpGet]
=======
>>>>>>> Stashed changes
        public ActionResult DescargarFacturaPDF(int id)
        {
            int idUsuario = SesionUsuario.ObtenerId(Session);

            if (idUsuario == 0)
            {
                return RedirectToAction("Login", "Home");
            }

            try
            {
                using (var db = new HOTEL0Entities())
                {
                    var reserva = db.Reserva
<<<<<<< Updated upstream
=======
                        .Include(r => r.Habitacion)
                        .Include(r => r.Factura)
>>>>>>> Stashed changes
                        .FirstOrDefault(r => r.id_reserva == id && r.id_usuario == idUsuario);

                    if (reserva == null)
                    {
                        return HttpNotFound("Reserva no encontrada");
                    }

<<<<<<< Updated upstream
                    var generador = new GenerarFacturaPDF();
                    byte[] pdfBytes = generador.GenerarPDF(id);

                    string fileName = $"Factura_Hotelapp_{id}_{DateTime.Now:yyyyMMdd}.pdf";
                    return File(pdfBytes, "application/pdf", fileName);
=======
                    var factura = reserva.Factura.FirstOrDefault();
                    if (factura == null)
                    {
                        return HttpNotFound("Factura no encontrada");
                    }

                    var usuario = db.Usuario.Find(idUsuario);
                    var servicios = db.Reserva_Servicio
                        .Include(rs => rs.Servicio)
                        .Where(rs => rs.id_reserva == id)
                        .ToList();

                    int noches = (reserva.fecha_fin_reserva - reserva.fecha_ini_reserva).Days;
                    decimal precioNoche = reserva.Habitacion != null ? reserva.Habitacion.precio_habitacion : 0;
                    decimal subtotalHabitacion = precioNoche * noches;
                    decimal totalServicios = servicios.Sum(s => s.precio_unitario * s.cantidad);
                    decimal subtotal = subtotalHabitacion + totalServicios;
                    decimal iva = Math.Round(subtotal * 0.19m, 2);
                    decimal total = subtotal + iva;

                    string nombreCliente = usuario != null ? (usuario.nombre_usuario + " " + usuario.apellido_usuario) : "";
                    string documentoCliente = usuario != null ? (usuario.tipo_id_usuario + " " + usuario.numero_id_usuario) : "";
                    string emailCliente = usuario != null ? usuario.correo_usuario : "";
                    string telefonoCliente = usuario != null ? usuario.telefono_usuario : "";
                    string tipoHabitacion = reserva.Habitacion != null ? reserva.Habitacion.tipo_habitacion : "";
                    string fechaCheckin = reserva.fecha_ini_reserva.ToString("dd/MM/yyyy");
                    string fechaCheckout = reserva.fecha_fin_reserva.ToString("dd/MM/yyyy");
                    string fechaActual = DateTime.Now.ToString("dd/MM/yyyy HH:mm");

                    var serviciosList = servicios.Select(s => new ServicioPdfModel
                    {
                        Nombre = s.Servicio != null ? s.Servicio.nombre_servicio : "Servicio",
                        Cantidad = s.cantidad,
                        PrecioUnitario = s.precio_unitario,
                        Total = s.precio_unitario * s.cantidad
                    }).ToList();

                    var pdfModel = new FacturaPdfModel
                    {
                        IdReserva = id,
                        FechaActual = fechaActual,
                        NombreCliente = nombreCliente,
                        DocumentoCliente = documentoCliente,
                        EmailCliente = emailCliente,
                        TelefonoCliente = telefonoCliente,
                        TipoHabitacion = tipoHabitacion,
                        FechaCheckin = fechaCheckin,
                        FechaCheckout = fechaCheckout,
                        Noches = noches,
                        PrecioNoche = precioNoche,
                        SubtotalHabitacion = subtotalHabitacion,
                        Servicios = serviciosList,
                        Subtotal = subtotal,
                        Iva = iva,
                        Total = total
                    };

                    return new Rotativa.ViewAsPdf("FacturaPdf", pdfModel)
                    {
                        FileName = "Factura_" + id + ".pdf",
                        PageSize = Rotativa.Options.Size.A4,
                        PageOrientation = Rotativa.Options.Orientation.Portrait
                    };
>>>>>>> Stashed changes
                }
            }
            catch (Exception ex)
            {
<<<<<<< Updated upstream
                return Json(new { success = false, message = "Error al generar PDF: " + ex.Message }, JsonRequestBehavior.AllowGet);
=======
                return Content("Error al generar factura: " + ex.Message);
            }
        }

        private string RenderRazorViewToString(string viewName, object model)
        {
            ViewData.Model = model;
            using (var sw = new System.IO.StringWriter())
            {
                var viewResult = ViewEngines.Engines.FindPartialView(ControllerContext, viewName);
                var viewContext = new ViewContext(ControllerContext, viewResult.View, ViewData, TempData, sw);
                viewResult.View.Render(viewContext, sw);
                viewResult.ViewEngine.ReleaseView(ControllerContext, viewResult.View);
                return sw.GetStringBuilder().ToString();
>>>>>>> Stashed changes
            }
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