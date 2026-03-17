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
                    .Select(s => new {
                        id = s.id_servicio,
                        nombre = s.nombre_servicio,
                        tipo = s.tipo_servicio,
                        descripcion = s.descripcion_servicio,
                        coste = s.coste_servicio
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
                if (servicio != null)
                {
                    db.Servicio.Remove(servicio);
                    db.SaveChanges();
                    return Json(new { success = true, message = "Servicio eliminado correctamente" });
                }
                return Json(new { success = false, message = "Servicio no encontrado" });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "No se puede eliminar: " + ex.Message });
            }
        }
    }
}