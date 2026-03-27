using System;
using System.Collections.Generic;
using System.Linq;
using System.Web.Mvc;
using System.Data.Entity;
using Hotel;
using Hotel.Helpers;
using System.Diagnostics;

namespace Hotel.Controllers
{
    public class HabitacionesController : Controller
    {
        public ActionResult Habitaciones(DateTime? fechaEntrada, DateTime? fechaSalida)
        {
            List<HabitacionViewModel> habitaciones = new List<HabitacionViewModel>();
            DateTime fechaInicio = fechaEntrada ?? DateTime.Today;
            DateTime fechaFin = fechaSalida ?? DateTime.Today.AddDays(1);
            bool filtroFechasActivo = fechaEntrada.HasValue && fechaSalida.HasValue;

            using (var db = new HOTEL0Entities())
            {
                IQueryable<Habitacion> query;

                if (filtroFechasActivo)
                {
                    var ocupadas = db.Reserva
                        .Where(r => (r.estado_reserva == "Confirmada" || r.estado_reserva == "Pendiente")
                                 && r.fecha_ini_reserva <= fechaFin
                                 && r.fecha_fin_reserva >= fechaInicio)
                        .Select(r => r.id_habitacion)
                        .ToList();

                    query = db.Habitacion.Where(h => h.estado_habitacion == true && !ocupadas.Contains(h.id_habitacion));
                }
                else
                {
                    var fechaReferencia = DateTime.Today;
                    var ocupadasHoy = db.Reserva
                        .Where(r => (r.estado_reserva == "Confirmada" || r.estado_reserva == "Pendiente")
                                 && r.fecha_ini_reserva <= fechaReferencia
                                 && r.fecha_fin_reserva >= fechaReferencia)
                        .Select(r => r.id_habitacion)
                        .ToList();

                    query = db.Habitacion.Where(h => h.estado_habitacion == true && !ocupadasHoy.Contains(h.id_habitacion));
                }

                var habitacionesDB = query.ToList();

                foreach (var h in habitacionesDB)
                {
                    var habitacionVM = new HabitacionViewModel
                    {
                        id = h.id_habitacion,
                        nombre = h.tipo_habitacion,
                        capacidad = h.capacidad_habitacion,
                        precio = h.precio_habitacion,
                        descripcion = h.descripcion_habitacion,
                        categoria = GetCategoria(h.tipo_habitacion),
                        presupuesto = GetPresupuesto(h.precio_habitacion),
                        vista = "ciudad",
                        servicios = "wifi",
                        rating = 4.5m,
                        disponibilidad = "Disponible"
                    };

                    habitaciones.Add(habitacionVM);
                }

                if (habitaciones.Count == 0 && filtroFechasActivo)
                {
                    ViewBag.MensajeDisponibilidad = "No hay habitaciones disponibles para las fechas seleccionadas. Intenta con otras fechas.";
                }
                else if (habitaciones.Count == 0 && !filtroFechasActivo)
                {
                    ViewBag.MensajeDisponibilidad = "No hay habitaciones disponibles para hoy. Intenta con otras fechas.";
                }
            }

            ViewBag.FechaEntrada = fechaInicio.ToString("yyyy-MM-dd");
            ViewBag.FechaSalida = fechaFin.ToString("yyyy-MM-dd");
            ViewBag.FiltroFechasActivo = filtroFechasActivo;
            ViewBag.Habitaciones = habitaciones;
            return View("~/Views/cliente/habitaciones.cshtml");
        }

        [HttpGet]
        public JsonResult GetHabitacionesDisponibles(DateTime? fechaEntrada, DateTime? fechaSalida)
        {
            try
            {
                DateTime fechaInicio = fechaEntrada ?? DateTime.Today;
                DateTime fechaFin = fechaSalida ?? DateTime.Today.AddDays(1);
                bool filtroFechasActivo = fechaEntrada.HasValue && fechaSalida.HasValue;

                using (var db = new HOTEL0Entities())
                {
                    IQueryable<Habitacion> query;

                    if (filtroFechasActivo)
                    {
                        var ocupadas = db.Reserva
                            .Where(r => (r.estado_reserva == "Confirmada" || r.estado_reserva == "Pendiente")
                                     && r.fecha_ini_reserva <= fechaFin
                                     && r.fecha_fin_reserva >= fechaInicio)
                            .Select(r => r.id_habitacion)
                            .ToList();

                        query = db.Habitacion.Where(h => h.estado_habitacion == true && !ocupadas.Contains(h.id_habitacion));
                    }
                    else
                    {
                        var fechaReferencia = DateTime.Today;
                        var ocupadasHoy = db.Reserva
                            .Where(r => (r.estado_reserva == "Confirmada" || r.estado_reserva == "Pendiente")
                                     && r.fecha_ini_reserva <= fechaReferencia
                                     && r.fecha_fin_reserva >= fechaReferencia)
                            .Select(r => r.id_habitacion)
                            .ToList();

                        query = db.Habitacion.Where(h => h.estado_habitacion == true && !ocupadasHoy.Contains(h.id_habitacion));
                    }

                    var habitacionesDB = query.ToList();

                    var habitaciones = habitacionesDB.Select(h => new
                    {
                        id = h.id_habitacion,
                        nombre = h.tipo_habitacion,
                        capacidad = h.capacidad_habitacion,
                        precio = h.precio_habitacion,
                        descripcion = h.descripcion_habitacion,
                        categoria = GetCategoria(h.tipo_habitacion),
                        presupuesto = GetPresupuesto(h.precio_habitacion),
                        vista = "ciudad",
                        servicios = "wifi",
                        rating = 4.5m,
                        disponibilidad = "Disponible"
                    }).ToList();

                    return Json(new { success = true, data = habitaciones }, JsonRequestBehavior.AllowGet);
                }
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message }, JsonRequestBehavior.AllowGet);
            }
        }

        public ActionResult Detalle(int id)
        {
            using (var db = new HOTEL0Entities())
            {
                var habitacionDB = db.Habitacion.Find(id);

                if (habitacionDB == null)
                {
                    return HttpNotFound("Habitación no encontrada");
                }

                var habitacion = new HabitacionViewModel
                {
                    id = habitacionDB.id_habitacion,
                    nombre = habitacionDB.tipo_habitacion,
                    capacidad = habitacionDB.capacidad_habitacion,
                    precio = habitacionDB.precio_habitacion,
                    descripcion = habitacionDB.descripcion_habitacion,
                    categoria = GetCategoria(habitacionDB.tipo_habitacion),
                    presupuesto = GetPresupuesto(habitacionDB.precio_habitacion),
                    vista = "ciudad",
                    servicios = "wifi",
                    rating = 4.5m
                };

                string disponibilidad = "Disponible";
                bool enMantenimiento = !habitacionDB.estado_habitacion;

                if (enMantenimiento)
                {
                    disponibilidad = "En Mantenimiento";
                }
                else
                {
                    var hoy = DateTime.Today;
                    var reservasActivas = db.Reserva
                        .Where(r => r.id_habitacion == id
                                 && (r.estado_reserva == "Confirmada" 
                                  || r.estado_reserva == "Pendiente")
                                 && r.fecha_ini_reserva <= hoy
                                 && r.fecha_fin_reserva >= hoy)
                        .Any();
    
                    if (reservasActivas)
                    {
                        disponibilidad = "Ocupada";
                    }
                }

                habitacion.disponibilidad = disponibilidad;

                int idUsuarioSesion = SesionUsuario.ObtenerId(Session);
                object usuarioSesion = null;
                if (idUsuarioSesion > 0)
                {
                    try
                    {
                        usuarioSesion = db.Usuario.Find(idUsuarioSesion);
                    }
                    catch (Exception ex)
                    {
                        Trace.WriteLine("Error cargando usuario: " + ex.Message);
                    }
                }
                ViewBag.Usuario = usuarioSesion;

                var serviciosDB = db.Servicio
                    .OrderBy(s => s.nombre_servicio)
                    .ToList();

                ViewBag.Servicios = serviciosDB;

                ViewBag.Habitacion = habitacion;
            }

            return View("~/Views/cliente/detalle.cshtml");
        }

        public ActionResult Pago(int id = 0)
        {
            try
            {
                Trace.WriteLine("Pago action started - id: " + id);

                var reservaTemp = TempData["ReservaTemp"] as ReservaTempViewModel;
                Trace.WriteLine("ReservaTemp from TempData: " + (reservaTemp != null ? "not null" : "null"));

                if (reservaTemp == null && id > 0)
                {
                    using (var db = new HOTEL0Entities())
                    {
                        var habitacion = db.Habitacion.Find(id);
                        if (habitacion != null)
                        {
                            int noches = 1;
                            reservaTemp = new ReservaTempViewModel
                            {
                                id_habitacion = habitacion.id_habitacion,
                                nombre_habitacion = habitacion.tipo_habitacion,
                                precio_noche = habitacion.precio_habitacion,
                                fecha_entrada = DateTime.Today.AddDays(1),
                                fecha_salida = DateTime.Today.AddDays(1 + noches),
                                noches = noches,
                                total = habitacion.precio_habitacion * noches
                            };
                            Trace.WriteLine("Created reservaTemp from habitacion");
                        }
                    }
                }

                if (reservaTemp == null)
                {
                    Trace.WriteLine("ReservaTemp is null, redirecting to detail");
                    TempData["ErrorReserva"] = "Tu sesi\u00f3n de reserva expir\u00f3. Por favor, selecciona las fechas nuevamente.";
                    return RedirectToAction("detalle", new { id = id > 0 ? id : 0 });
                }

                int idUsuario = SesionUsuario.ObtenerId(Session);

                Trace.WriteLine("UserId from session: " + idUsuario);

                object usuario = null;
                if (idUsuario > 0)
                {
                    try
                    {
                        using (var db = new HOTEL0Entities())
                        {
                            usuario = db.Usuario.Find(idUsuario);
                        }
                        Trace.WriteLine("Usuario loaded from DB");
                    }
                    catch (Exception ex)
                    {
                        Trace.WriteLine("Error loading usuario: " + ex.Message);
                    }
                }

                TempData["ReservaTemp"] = reservaTemp;
                TempData.Keep("ReservaTemp");
                ViewBag.ReservaTemp = reservaTemp;
                ViewBag.Usuario = usuario;

                Trace.WriteLine("Returning view");
                return View("~/Views/cliente/pago.cshtml");
            }
            catch (Exception ex)
            {
                Trace.WriteLine("Error in Pago action: " + ex.Message);
                Trace.WriteLine("Stack trace: " + ex.StackTrace);
                throw;
            }
        }

        [HttpPost]
        public ActionResult ConfirmarReserva(ReservaRequest request)
        {
            try
            {
                if (request.fecha_entrada >= request.fecha_salida)
                {
                    return Json(new { success = false, message = "La fecha de salida debe ser posterior a la fecha de entrada" });
                }

                if (request.fecha_entrada < DateTime.Today)
                {
                    return Json(new { success = false, message = "La fecha de entrada no puede ser anterior a hoy" });
                }

                using (var db = new HOTEL0Entities())
                {
                    var habitacion = db.Habitacion.Find(request.id_habitacion);
                    if (habitacion == null)
                    {
                        return Json(new { success = false, message = "Habitación no encontrada" });
                    }

                    var reservasConflicto = db.Reserva
                        .Where(r => r.id_habitacion == request.id_habitacion
                                 && (r.estado_reserva == "Confirmada" 
                                  || r.estado_reserva == "Pendiente")
                                 && r.fecha_ini_reserva <= request.fecha_salida
                                 && r.fecha_fin_reserva >= request.fecha_entrada)
                        .Any();

                    if (reservasConflicto)
                    {
                        return Json(new { success = false, message = "La habitación no está disponible para las fechas seleccionadas" });
                    }

                    int noches = (request.fecha_salida - request.fecha_entrada).Days;
                    decimal total = habitacion.precio_habitacion * noches;

                    var reservaTemp = new ReservaTempViewModel
                    {
                        id_habitacion = request.id_habitacion,
                        nombre_habitacion = habitacion.tipo_habitacion,
                        precio_noche = habitacion.precio_habitacion,
                        fecha_entrada = request.fecha_entrada,
                        fecha_salida = request.fecha_salida,
                        noches = noches,
                        total = total
                    };

                    TempData["ReservaTemp"] = reservaTemp;
                    TempData.Keep("ReservaTemp");

                    return Json(new { success = true, redirectUrl = "/habitaciones/detalle/" + request.id_habitacion + "/pago" });
                }
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error: " + ex.Message });
            }
        }

        private string GetCategoria(string tipo)
        {
            if (string.IsNullOrEmpty(tipo)) return "doble";
            switch (tipo.ToLower())
            {
                case "presidencial": return "presidencial";
                case "suite": return "junior";
                case "doble": return "doble";
                case "individual": return "individual";
                case "familiar": return "familiar";
                default: return "doble";
            }
        }

        private string GetPresupuesto(decimal precio)
        {
            if (precio >= 500) return "lujo";
            if (precio >= 250) return "premium";
            return "economico";
        }
    }

    public class HabitacionViewModel
    {
        public int id { get; set; }
        public string nombre { get; set; }
        public int capacidad { get; set; }
        public decimal precio { get; set; }
        public string descripcion { get; set; }
        public string categoria { get; set; }
        public string presupuesto { get; set; }
        public string vista { get; set; }
        public string servicios { get; set; }
        public decimal rating { get; set; }
        public string disponibilidad { get; set; }
    }

    public class ReservaTempViewModel
    {
        public int id_habitacion { get; set; }
        public string nombre_habitacion { get; set; }
        public decimal precio_noche { get; set; }
        public DateTime fecha_entrada { get; set; }
        public DateTime fecha_salida { get; set; }
        public int noches { get; set; }
        public decimal total { get; set; }
    }

    public class ReservaRequest
    {
        public int id_habitacion { get; set; }
        public DateTime fecha_entrada { get; set; }
        public DateTime fecha_salida { get; set; }
    }
}