using Hotel;
using System;
using System.Data.Entity;
using System.Linq;
using System.Web.Mvc;

public class AdminReservasController : Controller
{
    [HttpGet]
    [OutputCache(NoStore = true, Duration = 0)]
    public JsonResult GetReservasData()
    {
        using (var db = new HOTEL0Entities())
        {
            try
            {
                // 1. Estadísticas
                var totalReservas = db.Reserva.Count();
                var confirmadas = db.Reserva.Count(r => r.estado_reserva == "Confirmada");
                var pendientes = db.Reserva.Count(r => r.estado_reserva == "Pendiente");
                var totalFacturado = db.Factura.Sum(f => (decimal?)f.total_factura) ?? 0;

                var stats = new
                {
                    TotalReservas = totalReservas,
                    Confirmadas = confirmadas,
                    Pendientes = pendientes,
                    TotalFacturado = totalFacturado
                };

                // 2. Lista de reservas — doble Select para evitar el error de LINQ to Entities
                var reservas = db.Reserva
                    .Include(r => r.Usuario)
                    .Include(r => r.Habitacion)
                    .Include(r => r.Factura)
                    .OrderByDescending(r => r.fecha_ini_reserva)
                    .Select(r => new                         // ← Se ejecuta en SQL (sin ToString)
                    {
                        idReserva = r.id_reserva,
                        cliente = r.Usuario.nombre_usuario + " " + r.Usuario.apellido_usuario,
                        habitacion = r.Habitacion.tipo_habitacion,
                        fechaEntrada = r.fecha_ini_reserva, // DateTime crudo
                        fechaSalida = r.fecha_fin_reserva, // DateTime crudo
                        estadoReserva = r.estado_reserva,
                        totalFactura = r.Factura.FirstOrDefault() != null
                                        ? r.Factura.FirstOrDefault().total_factura
                                        : 0
                    })
                    .ToList()                               // ← SQL se ejecuta aquí
                    .Select(r => new                        // ← Ahora en memoria (LINQ to Objects)
                    {
                        r.idReserva,
                        r.cliente,
                        r.habitacion,
                        fechaEntrada = r.fechaEntrada.ToString("dd/MM/yyyy"),  // ✅ seguro
                        fechaSalida = r.fechaSalida.ToString("dd/MM/yyyy"),   // ✅ seguro
                        r.estadoReserva,
                        r.totalFactura
                    })
                    .ToList();

                return Json(
                    new { success = true, data = reservas, stats = stats },
                    JsonRequestBehavior.AllowGet
                );
            }
            catch (Exception ex)
            {
                return Json(
                    new { success = false, message = ex.Message },
                    JsonRequestBehavior.AllowGet
                );
            }
        }
    }

    [HttpPost]
    public JsonResult CambiarEstado(int id, string estado)
    {
        using (var db = new HOTEL0Entities())
        {
            try
            {
                var reserva = db.Reserva.Find(id);
                if (reserva == null)
                    return Json(new { success = false, message = "Reserva no encontrada" });

                reserva.estado_reserva = estado;
                db.SaveChanges();

                return Json(new { success = true, message = "Estado actualizado correctamente" });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }
    }

    [HttpPost]
    public JsonResult Cancelar(int id)
    {
        using (var db = new HOTEL0Entities())
        {
            try
            {
                var reserva = db.Reserva.Find(id);
                if (reserva == null)
                    return Json(new { success = false, message = "Reserva no encontrada" });

                reserva.estado_reserva = "Cancelada";
                db.SaveChanges();

                return Json(new { success = true, message = "Reserva cancelada correctamente" });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }
    }
}