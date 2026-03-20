using Hotel;
using System;
using System.Collections.Generic;
using System.Data.Entity;
using System.Linq;
using System.Web.Mvc;

namespace Hotel.Controllers
{
    public class HabiadminController : Controller
    {
        // Acción para cargar la vista principal
        public ActionResult Habitaciones()
        {
            ViewBag.Title = "Gestión de Habitaciones";
            return View();
        }

        [HttpGet]
        public JsonResult GetHabitacionesData()
        {
            using (var db = new HOTEL0Entities())
            {
                try
                {
                    var hoy = DateTime.Today;

                    // 1. Cálculo de estadísticas para los Summary Cards
                    var totalHab = db.Habitacion.Count();
                    var enMantenimiento = db.Habitacion.Count(h => h.estado_habitacion == false);

                    // Habitaciones con reserva activa hoy
                    var idsOcupadas = db.Reserva
                        .Where(r => hoy >= r.fecha_ini_reserva && hoy <= r.fecha_fin_reserva)
                        .Select(r => r.id_habitacion)
                        .ToList();

                    var ocupadasCount = idsOcupadas.Count;
                    // Disponibles = Activas - Ocupadas hoy
                    var disponiblesCount = db.Habitacion.Count(h => h.estado_habitacion == true) - ocupadasCount;

                    // 2. Obtener lista completa de habitaciones
                    var listaHabitaciones = db.Habitacion.Select(h => new
                    {
                        Id = h.id_habitacion,
                        Tipo = h.tipo_habitacion,
                        Capacidad = h.capacidad_habitacion,
                        Precio = h.precio_habitacion,
                        EstadoFisico = h.estado_habitacion, // true = Activa, false = Mantenimiento
                        Descripcion = h.descripcion_habitacion,
                        // Determinamos si está ocupada por fecha
                        EstaOcupada = idsOcupadas.Contains(h.id_habitacion)
                    }).ToList();

                    return Json(new
                    {
                        success = true,
                        summary = new
                        {
                            Total = totalHab,
                            Disponibles = disponiblesCount < 0 ? 0 : disponiblesCount,
                            Ocupadas = ocupadasCount,
                            Mantenimiento = enMantenimiento
                        },
                        data = listaHabitaciones
                    }, JsonRequestBehavior.AllowGet);
                }
                catch (Exception ex)
                {
                    return Json(new { success = false, message = ex.Message }, JsonRequestBehavior.AllowGet);
                }
            }
        }

        [HttpPost]
        public JsonResult CrearHabitacion(string tipo_habitacion, int capacidad_habitacion, decimal precio_habitacion, string descripcion_habitacion, string estado_habitacion)
        {
            using (var db = new HOTEL0Entities())
            {
                try
                {
                    if (string.IsNullOrEmpty(tipo_habitacion))
                        return Json(new { success = false, message = "El tipo es obligatorio." });

                    // ✅ Obtener el ID del admin desde la sesión (guardado en HomeController.ProcesarLogin)
                    int adminId = Convert.ToInt32(Session["UsuarioId"] ?? 1);

                    var nuevaHab = new Habitacion
                    {
                        tipo_habitacion = tipo_habitacion,
                        capacidad_habitacion = capacidad_habitacion,
                        precio_habitacion = precio_habitacion,
                        descripcion_habitacion = descripcion_habitacion ?? "",
                        estado_habitacion = estado_habitacion == "true",
                        id_admin_creador = adminId  
                    };

                    db.Habitacion.Add(nuevaHab);
                    db.SaveChanges();

                    return Json(new { success = true, message = "Habitación creada exitosamente." });
                }
                catch (Exception ex)
                {
                    var inner = ex.InnerException?.InnerException?.Message
                             ?? ex.InnerException?.Message
                             ?? ex.Message;
                    return Json(new { success = false, message = "Error al crear: " + inner });
                }
            }
        }

        [HttpPost]
        public JsonResult ActualizarHabitacion(int id_habitacion, string tipo_habitacion, int capacidad_habitacion, decimal precio_habitacion, string descripcion_habitacion, string estado_habitacion)
        {
            using (var db = new HOTEL0Entities())
            {
                try
                {
                    var hab = db.Habitacion.Find(id_habitacion);
                    if (hab == null)
                        return Json(new { success = false, message = "Habitación no encontrada." });

                    hab.tipo_habitacion = tipo_habitacion;
                    hab.capacidad_habitacion = capacidad_habitacion;
                    hab.precio_habitacion = precio_habitacion;
                    hab.descripcion_habitacion = descripcion_habitacion ?? "";
                    hab.estado_habitacion = estado_habitacion == "true";

                    db.SaveChanges();
                    return Json(new { success = true, message = "Cambios guardados correctamente." });
                }
                catch (Exception ex)
                {
                    var inner = ex.InnerException?.InnerException?.Message
                             ?? ex.InnerException?.Message
                             ?? ex.Message;
                    return Json(new { success = false, message = "Error al actualizar: " + inner });
                }
            }
        }


        [HttpDelete] // O [HttpPost] si prefieres, pero debe coincidir con el fetch
        public JsonResult EliminarHabitacion(int id)
        {
            using (var db = new HOTEL0Entities())
            {
                try
                {
                    var hab = db.Habitacion.Find(id);
                    if (hab == null)
                    {
                        return Json(new { success = false, message = "La habitación no existe." });
                    }

                    // Opcional: Verificar si tiene reservas antes de eliminar para evitar error de llave foránea
                    bool tieneReservas = db.Reserva.Any(r => r.id_habitacion == id);
                    if (tieneReservas)
                    {
                        return Json(new { success = false, message = "No se puede eliminar: La habitación tiene reservas asociadas." });
                    }

                    db.Habitacion.Remove(hab);
                    db.SaveChanges();

                    return Json(new { success = true, message = "Habitación eliminada correctamente." });
                }
                catch (Exception ex)
                {
                    return Json(new { success = false, message = "Error al eliminar: " + ex.Message });
                }
            }
        }

        [HttpPost]
        public JsonResult ActualizarEstado(int id, bool nuevoEstado)
        {
            using (var db = new HOTEL0Entities())
            {
                var hab = db.Habitacion.Find(id);
                if (hab == null)
                {
                    return Json(new { success = false, message = "Habitación no encontrada" });
                }

                // Si intenta pasar a Mantenimiento (nuevoEstado = false)
                if (nuevoEstado == false)
                {
                    var hoy = DateTime.Today;
                    bool estaOcupada = db.Reserva
                        .Any(r => r.id_habitacion == id &&
                                 hoy >= r.fecha_ini_reserva &&
                                 hoy <= r.fecha_fin_reserva);

                    if (estaOcupada)
                    {
                        return Json(new {
                            success = false,
                            message = "No se puede poner en mantenimiento. La habitación está ocupada actualmente."
                        });
                    }
                }

                hab.estado_habitacion = nuevoEstado;
                db.SaveChanges();
                return Json(new { success = true });
            }
        }
    }
}