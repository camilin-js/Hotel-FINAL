using Hotel;
using System;
using System.Collections.Generic;
using System.Data.Entity;
using System.Linq;
using System.Web.Mvc;

public class ServiciosController : Controller
{
    [HttpGet]
    [OutputCache(NoStore = true, Duration = 0)]
    public JsonResult GetServiciosData()
    {
        using (var db = new HOTEL0Entities())
        {
            try
            {
                // 1. Obtener todos los servicios de la tabla 'Servicio'
                // Ajusta los nombres de las propiedades según tu modelo .edmx
                var listaServicios = db.Servicio
                    .Select(s => new
                    {
                        id = s.id_servicio,
                        nombre = s.nombre_servicio,
                        tipo = s.tipo_servicio,
                        descripcion = s.descripcion_servicio,
                        coste = s.coste_servicio,
                        reservasCount = db.Reserva_Servicio.Count(rs => rs.id_servicio == s.id_servicio)
                    })
                    .ToList();

                // 2. Calcular estadísticas (opcional hacerlo en servidor para mayor precisión)
                var stats = new
                {
                    TotalServicios = listaServicios.Count,
                    CategoriasUnicas = listaServicios.Select(s => s.tipo).Distinct().Count(),
                    CostoPromedio = listaServicios.Count > 0 ? listaServicios.Average(s => s.coste) : 0
                };

                return Json(new
                {
                    success = true,
                    data = listaServicios,
                    stats = stats
                }, JsonRequestBehavior.AllowGet);
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine("Error en ServiciosController: " + ex.ToString());
                return Json(new
                {
                    success = false,
                    message = "Error al cargar servicios: " + ex.Message
                }, JsonRequestBehavior.AllowGet);
            }
        }
    }

    [HttpPost]
    public JsonResult EliminarServicio(int id)
    {
        using (var db = new HOTEL0Entities())
        {
            try
            {
                var servicio = db.Servicio.Find(id);
                if (servicio == null)
                {
                    return Json(new { success = false, message = "Servicio no encontrado" });
                }

                // Verificar si el servicio tiene reservas asociadas
                bool tieneReservas = db.Reserva_Servicio.Any(rs => rs.id_servicio == id);
                if (tieneReservas)
                {
                    return Json(new { 
                        success = false, 
                        message = "No se puede eliminar el servicio porque está asociado a una o más reservas. Primero elimine las reservas asociadas."
                    });
                }

                db.Servicio.Remove(servicio);
                db.SaveChanges();
                return Json(new { success = true, message = "Servicio eliminado correctamente" });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error al eliminar: " + ex.Message });
            }
        }
    }

    [HttpPost]
    public JsonResult CrearServicio(Servicio modelo)
    {
        using (var db = new HOTEL0Entities())
        {
            try
            {
                // Mapeo manual si los nombres de las propiedades en JS difieren del modelo EDMX
                // Nota: Entity Framework usará los nombres definidos en la BD (SQL anterior)
                db.Servicio.Add(new Servicio
                {
                    nombre_servicio = modelo.nombre_servicio,
                    tipo_servicio = modelo.tipo_servicio,
                    descripcion_servicio = modelo.descripcion_servicio,
                    coste_servicio = modelo.coste_servicio
                });

                db.SaveChanges();
                return Json(new { success = true, message = "Servicio registrado exitosamente" });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error al crear: " + ex.Message });
            }
        }
    }

    [HttpPost]
    public JsonResult ActualizarServicio(Servicio modelo)
    {
        using (var db = new HOTEL0Entities())
        {
            try
            {
                var servicioExistente = db.Servicio.Find(modelo.id_servicio);
                if (servicioExistente != null)
                {
                    servicioExistente.nombre_servicio = modelo.nombre_servicio;
                    servicioExistente.tipo_servicio = modelo.tipo_servicio;
                    servicioExistente.descripcion_servicio = modelo.descripcion_servicio;
                    servicioExistente.coste_servicio = modelo.coste_servicio;

                    db.Entry(servicioExistente).State = EntityState.Modified;
                    db.SaveChanges();
                    return Json(new { success = true, message = "Servicio actualizado correctamente" });
                }
                return Json(new { success = false, message = "El servicio no existe en la base de datos" });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error al actualizar: " + ex.Message });
            }
        }
    }
}