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
        // Este método se ejecuta ANTES de cualquier Action (Dashboard, Habitaciones, etc.)
        protected override void OnActionExecuting(ActionExecutingContext filterContext)
        {
            // 1. Verificamos si existe la sesión del usuario
            if (Session["UsuarioRol"] == null)
            {
                // Si no hay sesión, mandamos al Login
                filterContext.Result = new RedirectResult("~/Home/Login");
            }
            // 2. Si hay sesión, verificamos que el rol sea "Admin" o "Administrador" (sin importar mayúsculas)
            else
            {
                string rol = Session["UsuarioRol"].ToString().Trim();
                bool esAdmin = string.Equals(rol, "Admin", StringComparison.OrdinalIgnoreCase)
                            || string.Equals(rol, "Administrador", StringComparison.OrdinalIgnoreCase);

                if (!esAdmin)
                {
                    // Si es un "Cliente" intentando entrar a Admin, lo mandamos a su área o al inicio
                    filterContext.Result = new RedirectResult("~/Home/Bienvenido");
                }
            }

            base.OnActionExecuting(filterContext);
        }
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

        // GET: Admin/Reportes
        public ActionResult Reportes()
        {
            ViewBag.Title = "Generación de Reportes PDF | HotelApp";

            return View();
        }
    }
}