using Hotel;
using System;
using System.Collections.Generic;
using System.Data.Entity;
using System.Linq;
using System.Web.Mvc;

public class DashboardController : Controller
{
    [HttpGet]
    [OutputCache(NoStore = true, Duration = 0)]
    public JsonResult GetDashboardData()
    {
        // El bloque 'using' garantiza que la conexión se cierre al terminar el método
        using (var db = new HOTEL0Entities())
        {
            try
            {
                var hoy = DateTime.Today;

                // 1. Estadísticas rápidas
                var totalHab = db.Habitacion.Count();
                var ocupadas = db.Reserva.Count(r => hoy >= r.fecha_ini_reserva && hoy <= r.fecha_fin_reserva);

                var stats = new
                {
                    TotalHabitaciones = totalHab,
                    OcupacionActual = totalHab > 0 ? (ocupadas * 100) / totalHab : 0,
                    HuespedesActivos = db.Reserva
                        .Where(r => hoy >= r.fecha_ini_reserva && hoy <= r.fecha_fin_reserva)
                        .Select(r => r.id_usuario)
                        .Distinct()
                        .Count(),
                    Mantenimiento = db.Habitacion.Count(h => h.estado_habitacion == false)
                };

                // 2. Reservas por Mes (Año 2026)
                var mensual = db.Reserva
                    .AsNoTracking()
                    .Where(r => r.fecha_ini_reserva.Year == 2026)
                    .GroupBy(r => r.fecha_ini_reserva.Month)
                    .Select(g => new { Mes = g.Key, Cantidad = g.Count() })
                    .OrderBy(x => x.Mes)
                    .ToList();

                // 3. Tipos de Habitación
                var porTipo = db.Habitacion
                    .GroupBy(h => h.tipo_habitacion)
                    .Select(g => new { Tipo = g.Key, Cantidad = g.Count() })
                    .ToList();

                // 4. Últimas Reservas
                var ultimasReservas = db.Reserva
                    .Include(r => r.Usuario)
                    .Include(r => r.Habitacion)
                    .OrderByDescending(r => r.id_reserva)
                    .Take(5)
                    .Select(r => new {
                        Id = "RES-" + r.id_reserva,
                        Huesped = r.Usuario.nombre_usuario + " " + r.Usuario.apellido_usuario,
                        Habitacion = r.Habitacion.tipo_habitacion,
                        Estado = r.estado_reserva
                    })
                    .ToList();
                // 5. Clientes Frecuentes (Ranking) - Actualizado
                var clientesFrecuentes = db.Reserva
                    .Include(r => r.Usuario)
                    .Include(r => r.Factura)
                    .GroupBy(r => new { r.id_usuario, r.Usuario.nombre_usuario, r.Usuario.apellido_usuario })
                    .Select(g => new {
                        Nombre = g.Key.nombre_usuario + " " + g.Key.apellido_usuario,
                        TotalReservas = g.Count(),
                        // Usamos Sum en lugar de SelectMany para evitar errores de referencia nula
                        GastoTotal = g.Sum(r => r.Factura.Select(f => f.total_factura).DefaultIfEmpty(0).Sum())
                    })
                    .OrderByDescending(x => x.TotalReservas)
                    .ThenByDescending(x => x.GastoTotal)
                    .Take(5)
                    .ToList();

                return Json(new
                {
                    success = true,
                    stats,
                    mensual,
                    porTipo,
                    ultimasReservas,
                    clientesFrecuentes
                }, JsonRequestBehavior.AllowGet);
            }
            catch(Exception ex)
{
                // 1. Registro interno en el servidor para que el desarrollador lo vea en los logs
                System.Diagnostics.Debug.WriteLine("Error en DashboardController: " + ex.ToString());

                // 2. Respuesta limpia pero informativa para el navegador
                // Esto permite que tu función JavaScript reciba un mensaje claro si algo falla
                string errorDetalle = ex.Message + (ex.InnerException != null ? " | " + ex.InnerException.Message : "");

                return Json(new
                {
                    success = false,
                    message = "Error en la base de datos: " + errorDetalle
                }, JsonRequestBehavior.AllowGet);
            }
        }
    }
}