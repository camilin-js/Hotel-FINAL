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
        public JsonResult ActualizarEstado(int id, bool nuevoEstado)
        {
            using (var db = new HOTEL0Entities())
            {
                var hab = db.Habitacion.Find(id);
                if (hab != null)
                {
                    hab.estado_habitacion = nuevoEstado;
                    db.SaveChanges();
                    return Json(new { success = true });
                }
                return Json(new { success = false, message = "Habitación no encontrada" });
            }
        }
    }
}