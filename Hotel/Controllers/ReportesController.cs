using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Web.Mvc;
using CrystalDecisions.CrystalReports.Engine;
using CrystalDecisions.Shared;
using Hotel.Models.Reportes;

namespace Hotel.Controllers
{
    public class ReportesController : Controller
    {
        private HOTEL0Entities db = new HOTEL0Entities();

        protected override void OnActionExecuting(ActionExecutingContext filterContext)
        {
            if (Session["UsuarioRol"] == null)
            {
                filterContext.Result = new RedirectResult("~/Home/Login");
            }
            else
            {
                string rol = Session["UsuarioRol"].ToString().Trim();
                bool esAdmin = string.Equals(rol, "Admin", StringComparison.OrdinalIgnoreCase)
                            || string.Equals(rol, "Administrador", StringComparison.OrdinalIgnoreCase);
                if (!esAdmin)
                {
                    filterContext.Result = new RedirectResult("~/Home/Bienvenido");
                }
            }
            base.OnActionExecuting(filterContext);
        }

        public ActionResult ReporteOcupacion()
        {
            ReportDocument rd = new ReportDocument();
            try
            {
                string reportPath = Path.Combine(Server.MapPath("~/Reports"), "ReporteOcupacion.rpt");
                if (!System.IO.File.Exists(reportPath))
                {
                    return Content("El archivo ReporteOcupacion.rpt no existe. Crea el reporte en Crystal Reports.");
                }
                rd.Load(reportPath);

                var datos = db.Habitacion
                    .GroupBy(h => 1)
                    .Select(g => new OcupacionViewModel
                    {
                        TotalHabitaciones = g.Count(),
                        Disponibles = g.Count(h => h.estado_habitacion == true),
                        Ocupadas = g.Count(h => h.estado_habitacion == false),
                        PorcentajeOcupacion = g.Count(h => h.estado_habitacion == false) * 100.0m / g.Count(),
                        FechaReporte = DateTime.Now
                    }).ToList();

                rd.SetDataSource(datos);

                Stream stream = rd.ExportToStream(ExportFormatType.PortableDocFormat);
                stream.Seek(0, SeekOrigin.Begin);

                return File(stream, "application/pdf", "Reporte_Ocupacion.pdf");
            }
            catch (Exception ex)
            {
                return Content("Error al generar reporte: " + ex.Message);
            }
            finally
            {
                rd.Close();
                rd.Dispose();
            }
        }

        public ActionResult ReporteReservasEstado()
        {
            ReportDocument rd = new ReportDocument();
            try
            {
                string reportPath = Path.Combine(Server.MapPath("~/Reports"), "ReporteReservasEstado.rpt");
                if (!System.IO.File.Exists(reportPath))
                {
                    return Content("El archivo ReporteReservasEstado.rpt no existe. Crea el reporte en Crystal Reports.");
                }
                rd.Load(reportPath);

                var datos = db.Reserva
                    .GroupBy(r => r.estado_reserva)
                    .Select(g => new ReservasEstadoViewModel
                    {
                        EstadoReserva = g.Key,
                        Total = g.Count()
                    }).ToList();

                rd.SetDataSource(datos);

                Stream stream = rd.ExportToStream(ExportFormatType.PortableDocFormat);
                stream.Seek(0, SeekOrigin.Begin);

                return File(stream, "application/pdf", "Reporte_Reservas_Estado.pdf");
            }
            catch (Exception ex)
            {
                return Content("Error al generar reporte: " + ex.Message);
            }
            finally
            {
                rd.Close();
                rd.Dispose();
            }
        }

        public ActionResult ReporteFacturacion()
        {
            ReportDocument rd = new ReportDocument();
            try
            {
                string reportPath = Path.Combine(Server.MapPath("~/Reports"), "ReporteFacturacion.rpt");
                if (!System.IO.File.Exists(reportPath))
                {
                    return Content("El archivo ReporteFacturacion.rpt no existe. Crea el reporte en Crystal Reports.");
                }
                rd.Load(reportPath);

                var datos = db.Factura
                    .GroupBy(f => f.estado_pago)
                    .Select(g => new FacturacionViewModel
                    {
                        EstadoPago = g.Key,
                        MontoTotal = g.Sum(f => f.total_factura),
                        FechaImpreso = DateTime.Now
                    }).ToList();

                rd.SetDataSource(datos);

                Stream stream = rd.ExportToStream(ExportFormatType.PortableDocFormat);
                stream.Seek(0, SeekOrigin.Begin);

                return File(stream, "application/pdf", "Reporte_Facturacion.pdf");
            }
            catch (Exception ex)
            {
                return Content("Error al generar reporte: " + ex.Message);
            }
            finally
            {
                rd.Close();
                rd.Dispose();
            }
        }

        public ActionResult ReporteTopClientes()
        {
            ReportDocument rd = new ReportDocument();
            try
            {
                string reportPath = Path.Combine(Server.MapPath("~/Reports"), "ReporteTopClientes.rpt");
                if (!System.IO.File.Exists(reportPath))
                {
                    return Content("El archivo ReporteTopClientes.rpt no existe. Crea el reporte en Crystal Reports.");
                }
                rd.Load(reportPath);

                var datos = (from u in db.Usuario
                            where u.rol_usuario == "Cliente"
                            join r in db.Reserva on u.id_usuario equals r.id_usuario
                            join f in db.Factura on r.id_reserva equals f.id_reserva
                            group f by new { u.nombre_usuario, u.apellido_usuario } into g
                            orderby g.Sum(x => x.total_factura) descending
                            select new TopClientesViewModel
                            {
                                NombreCliente = g.Key.nombre_usuario,
                                ApellidoCliente = g.Key.apellido_usuario,
                                GastoTotal = g.Sum(x => x.total_factura),
                                NumReservas = g.Count()
                            }).ToList();

                rd.SetDataSource(datos);

                Stream stream = rd.ExportToStream(ExportFormatType.PortableDocFormat);
                stream.Seek(0, SeekOrigin.Begin);

                return File(stream, "application/pdf", "Reporte_Top_Clientes.pdf");
            }
            catch (Exception ex)
            {
                return Content("Error al generar reporte: " + ex.Message);
            }
            finally
            {
                rd.Close();
                rd.Dispose();
            }
        }

        public ActionResult ReporteServicios()
        {
            ReportDocument rd = new ReportDocument();
            try
            {
                string reportPath = Path.Combine(Server.MapPath("~/Reports"), "ReporteServicios.rpt");
                if (!System.IO.File.Exists(reportPath))
                {
                    return Content("El archivo ReporteServicios.rpt no existe. Crea el reporte en Crystal Reports.");
                }
                rd.Load(reportPath);

                var datos = (from s in db.Servicio
                            join rs in db.Reserva_Servicio on s.id_servicio equals rs.id_servicio
                            group rs by new { s.nombre_servicio, s.tipo_servicio } into g
                            orderby g.Sum(x => x.cantidad) descending
                            select new ServiciosViewModel
                            {
                                NombreServicio = g.Key.nombre_servicio,
                                TipoServicio = g.Key.tipo_servicio,
                                VecesSolicitado = g.Sum(x => x.cantidad),
                                IngresoTotal = g.Sum(x => x.cantidad * x.precio_unitario)
                            }).ToList();

                rd.SetDataSource(datos);

                Stream stream = rd.ExportToStream(ExportFormatType.PortableDocFormat);
                stream.Seek(0, SeekOrigin.Begin);

                return File(stream, "application/pdf", "Reporte_Servicios.pdf");
            }
            catch (Exception ex)
            {
                return Content("Error al generar reporte: " + ex.Message);
            }
            finally
            {
                rd.Close();
                rd.Dispose();
            }
        }

        public ActionResult ReporteRendimientoAdmin()
        {
            ReportDocument rd = new ReportDocument();
            try
            {
                string reportPath = Path.Combine(Server.MapPath("~/Reports"), "ReporteRendimientoAdmin.rpt");
                if (!System.IO.File.Exists(reportPath))
                {
                    return Content("El archivo ReporteRendimientoAdmin.rpt no existe. Crea el reporte en Crystal Reports.");
                }
                rd.Load(reportPath);

                var datos = (from u in db.Usuario
                            where u.rol_usuario == "Administrador"
                            join h in db.Habitacion on u.id_usuario equals h.id_admin_creador
                            join r in db.Reserva on h.id_habitacion equals r.id_habitacion
                            join f in db.Factura on r.id_reserva equals f.id_reserva
                            group new { f, r } by u.nombre_usuario into g
                            orderby g.Sum(x => x.f.total_factura) descending
                            select new RendimientoAdminViewModel
                            {
                                NombreAdmin = g.Key,
                                TotalFacturado = g.Sum(x => x.f.total_factura),
                                ReservasGestionadas = g.Count(),
                                HabitacionesCreadas = g.Select(x => x.f.id_reserva).Distinct().Count()
                            }).ToList();

                rd.SetDataSource(datos);

                Stream stream = rd.ExportToStream(ExportFormatType.PortableDocFormat);
                stream.Seek(0, SeekOrigin.Begin);

                return File(stream, "application/pdf", "Reporte_Rendimiento_Admin.pdf");
            }
            catch (Exception ex)
            {
                return Content("Error al generar reporte: " + ex.Message);
            }
            finally
            {
                rd.Close();
                rd.Dispose();
            }
        }

        public ActionResult ReporteHuespedesActuales()
        {
            ReportDocument rd = new ReportDocument();
            try
            {
                string reportPath = Path.Combine(Server.MapPath("~/Reports"), "ReporteHuespedesActuales.rpt");
                if (!System.IO.File.Exists(reportPath))
                {
                    return Content("El archivo ReporteHuespedesActuales.rpt no existe. Crea el reporte en Crystal Reports.");
                }
                rd.Load(reportPath);

                var hoy = DateTime.Now.Date;
                var datos = (from r in db.Reserva
                            where r.estado_reserva == "Activa"
                            where r.fecha_ini_reserva <= hoy && r.fecha_fin_reserva >= hoy
                            join u in db.Usuario on r.id_usuario equals u.id_usuario
                            join h in db.Habitacion on r.id_habitacion equals h.id_habitacion
                            select new HuespedesActualesViewModel
                            {
                                Nombre = u.nombre_usuario,
                                Apellido = u.apellido_usuario,
                                NumeroHabitacion = h.id_habitacion,
                                TipoHabitacion = h.tipo_habitacion,
                                FechaInicio = r.fecha_ini_reserva,
                                FechaFin = r.fecha_fin_reserva
                            }).ToList();

                rd.SetDataSource(datos);

                Stream stream = rd.ExportToStream(ExportFormatType.PortableDocFormat);
                stream.Seek(0, SeekOrigin.Begin);

                return File(stream, "application/pdf", "Reporte_Huespedes_Actuales.pdf");
            }
            catch (Exception ex)
            {
                return Content("Error al generar reporte: " + ex.Message);
            }
            finally
            {
                rd.Close();
                rd.Dispose();
            }
        }

        public ActionResult ReporteMaestro()
        {
            ReportDocument rd = new ReportDocument();
            try
            {
                string reportPath = Path.Combine(Server.MapPath("~/Reports"), "ReporteMaestro.rpt");
                if (!System.IO.File.Exists(reportPath))
                {
                    return Content("El archivo ReporteMaestro.rpt no existe. Crea el reporte en Crystal Reports.");
                }
                rd.Load(reportPath);

                var datos = (from r in db.Reserva
                            join u in db.Usuario on r.id_usuario equals u.id_usuario
                            join h in db.Habitacion on r.id_habitacion equals h.id_habitacion
                            join uAdmin in db.Usuario on h.id_admin_creador equals uAdmin.id_usuario
                            join f in db.Factura on r.id_reserva equals f.id_reserva
                            orderby r.id_reserva descending
                            select new MaestroViewModel
                            {
                                Cliente = u.nombre_usuario + " " + u.apellido_usuario,
                                TipoHabitacion = h.tipo_habitacion,
                                Administrador = uAdmin.nombre_usuario,
                                NumeroFactura = f.id_factura,
                                TotalFactura = f.total_factura,
                                EstadoReserva = r.estado_reserva
                            }).ToList();

                rd.SetDataSource(datos);

                Stream stream = rd.ExportToStream(ExportFormatType.PortableDocFormat);
                stream.Seek(0, SeekOrigin.Begin);

                return File(stream, "application/pdf", "Reporte_Maestro.pdf");
            }
            catch (Exception ex)
            {
                return Content("Error al generar reporte: " + ex.Message);
            }
            finally
            {
                rd.Close();
                rd.Dispose();
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                db.Dispose();
            }
            base.Dispose(disposing);
        }
    }
}