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
}