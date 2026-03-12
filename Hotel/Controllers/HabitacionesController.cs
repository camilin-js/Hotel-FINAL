using Hotel;
using System;
using System.Collections.Generic;
using System.Data.Entity;
using System.Linq;
using System.Web.Mvc;

public class HabitacionesController : Controller
{
    [HttpGet]
    [OutputCache(NoStore = true, Duration = 0)]
    public JsonResult GetHabitaciones()
    {
        // Usamos la misma sintaxis de bloque 'using' para garantizar el cierre de la conexión
        using (var db = new HOTEL0Entities())
        {
            try
            {
                var hoy = DateTime.Today;

                // Obtenemos los datos con LINQ
                var habitaciones = db.Habitacion
                    .AsNoTracking()
                    .Select(h => new
                    {
                        h.id_habitacion,
                        h.tipo_habitacion,
                        h.capacidad_habitacion,
                        h.precio_habitacion,
                        h.estado_habitacion,
                        h.descripcion_habitacion,
                        // Verificamos ocupación en tiempo real basándonos en la tabla Reserva
                        esOcupada = h.Reserva.Any(r => hoy >= r.fecha_ini_reserva && hoy <= r.fecha_fin_reserva)
                    })
                    .ToList();

                // Cálculos de resumen
                var total = habitaciones.Count;
                var ocupadas = habitaciones.Count(h => h.esOcupada);
                var mantenimiento = habitaciones.Count(h => h.estado_habitacion == false);
                var disponibles = total - ocupadas - mantenimiento;

                // Extraer tipos únicos
                var tiposUnicos = habitaciones.Select(h => h.tipo_habitacion).Distinct().ToList();

                return Json(new
                {
                    success = true,
                    data = habitaciones,
                    summary = new
                    {
                        total = total,
                        disponibles = disponibles,
                        ocupadas = ocupadas,
                        mantenimiento = mantenimiento
                    },
                    tipos = tiposUnicos
                }, JsonRequestBehavior.AllowGet);
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error al cargar habitaciones: " + ex.Message }, JsonRequestBehavior.AllowGet);
            }
        }
    }

    [HttpPost]
    public JsonResult Eliminar(int id)
    {
        using (var db = new HOTEL0Entities())
        {
            try
            {
                var habitacion = db.Habitacion.Find(id);
                if (habitacion == null)
                {
                    return Json(new { success = false, message = "Habitación no encontrada." }, JsonRequestBehavior.AllowGet);
                }

                bool tieneReservas = db.Reserva.Any(r => r.id_habitacion == id && DateTime.Today >= r.fecha_ini_reserva && DateTime.Today <= r.fecha_fin_reserva);
                if (tieneReservas)
                {
                    return Json(new { success = false, message = "No se puede eliminar. La habitación tiene reservas activas." }, JsonRequestBehavior.AllowGet);
                }

                db.Habitacion.Remove(habitacion);
                db.SaveChanges();

                return Json(new { success = true, message = "Habitación eliminada correctamente." }, JsonRequestBehavior.AllowGet);
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error al eliminar: " + ex.Message }, JsonRequestBehavior.AllowGet);
            }
        }
    }

    [HttpPost]
    public JsonResult ActualizarEstado(int id, bool estado)
    {
        using (var db = new HOTEL0Entities())
        {
            try
            {
                var habitacion = db.Habitacion.Find(id);
                if (habitacion == null)
                {
                    return Json(new { success = false, message = "Habitación no encontrada." }, JsonRequestBehavior.AllowGet);
                }

                habitacion.estado_habitacion = estado;
                db.SaveChanges();

                return Json(new { success = true, message = "Estado actualizado correctamente." }, JsonRequestBehavior.AllowGet);
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error al actualizar: " + ex.Message }, JsonRequestBehavior.AllowGet);
            }
        }
    }
}