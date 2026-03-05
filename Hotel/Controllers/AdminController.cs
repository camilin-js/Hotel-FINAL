using System;
using System.Web.Mvc;

namespace Hotel.Controllers
{
    /// <summary>
    /// Controlador encargado de la gestión administrativa de HotelApp.
    /// Maneja el dashboard, habitaciones, reservas, clientes y servicios.
    /// </summary>
    // [Authorize(Roles = "Admin")] 
    public class AdminController : Controller
    {
        // GET: Admin/Dashboard
        public ActionResult Dashboard()
        {
            ViewBag.Title = "Panel de Control Principal | HotelApp";

            // Lógica futura: Obtener estadísticas de ocupación y ventas
            return View();
        }

        // GET: Admin/Habitaciones
        public ActionResult Habitaciones()
        {
            ViewBag.Title = "Gestión de Habitaciones Operativas | HotelApp";

            // Lógica futura: Listado de habitaciones desde la DB
            return View();
        }

        // GET: Admin/Reservas
        public ActionResult Reservas()
        {
            ViewBag.Title = "Bitácora de Reservas Activas e Históricas | HotelApp";

            // Lógica futura: Cargar reservas del día
            return View();
        }

        // GET: Admin/Clientes
        public ActionResult Clientes()
        {
            ViewBag.Title = "Base de Datos de Huéspedes Registrados | HotelApp";

            // Lógica futura: Listado de clientes (Huéspedes)
            return View();
        }

        // GET: Admin/Servicios
        public ActionResult Servicios()
        {
            ViewBag.Title = "Catálogo de Servicios Adicionales | HotelApp";

            // Lógica futura: Gestión de restaurante, spa y tours
            return View();
        }
    }
}