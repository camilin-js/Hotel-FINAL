using System.Web.Mvc;
using System.Web.Routing;

namespace Hotel
{
    public class RouteConfig
    {
        public static void RegisterRoutes(RouteCollection routes)
        {
            routes.IgnoreRoute("{resource}.axd/{*pathInfo}");

            // Rutas para ClienteReservaController - PRIORIDAD
            routes.MapRoute(
                name: "ReservasProcesarPago",
                url: "Reservas/ProcesarPago",
                defaults: new { controller = "ClienteReserva", action = "ProcesarPago" }
            );

            routes.MapRoute(
                name: "ReservasIndex",
                url: "reservas",
                defaults: new { controller = "ClienteReserva", action = "MisReservas" }
            );

            routes.MapRoute(
                name: "ReservasDetalle",
                url: "reservas/detalle/{id}",
                defaults: new { controller = "ClienteReserva", action = "Detalle" }
            );

            routes.MapRoute(
                name: "ReservasFactura",
                url: "reservas/factura/{id}",
                defaults: new { controller = "ClienteReserva", action = "Factura" }
            );

            // Rutas para HabitacionesController
            routes.MapRoute(
                name: "HabitacionesRoot",
                url: "habitaciones",
                defaults: new { controller = "Habitaciones", action = "Habitaciones" }
            );

            routes.MapRoute(
                name: "HabitacionesDetalle",
                url: "habitaciones/detalle/{id}",
                defaults: new { controller = "Habitaciones", action = "Detalle" }
            );

            routes.MapRoute(
                name: "HabitacionesPago",
                url: "habitaciones/detalle/{id}/pago",
                defaults: new { controller = "Habitaciones", action = "Pago" }
            );

            // Rutas para ClienteController
            routes.MapRoute(
                name: "ClienteHabitaciones",
                url: "cliente/habitaciones",
                defaults: new { controller = "Cliente", action = "Habitaciones" }
            );

            routes.MapRoute(
                name: "ClienteDetalle",
                url: "cliente/detalle/{id}",
                defaults: new { controller = "Cliente", action = "Detalle", id = UrlParameter.Optional }
            );

            routes.MapRoute(
                name: "ClientePago",
                url: "cliente/pago",
                defaults: new { controller = "Cliente", action = "Pago" }
            );

            routes.MapRoute(
                name: "ClienteFactura",
                url: "cliente/factura/{id}",
                defaults: new { controller = "Cliente", action = "Factura", id = UrlParameter.Optional }
            );

            routes.MapRoute(
                name: "ClienteReservas",
                url: "cliente/reservas",
                defaults: new { controller = "Cliente", action = "Reservas" }
            );

            routes.MapRoute(
                name: "ClienteChatbot",
                url: "cliente/chatbot",
                defaults: new { controller = "Cliente", action = "Chatbot" }
            );

            // Rutas para AdminController
            routes.MapRoute(
                name: "AdminDashboard",
                url: "admin/dashboard",
                defaults: new { controller = "Admin", action = "Dashboard" }
            );

            // Ruta para PerfilController
            routes.MapRoute(
                name: "ClientePerfil",
                url: "cliente/perfil",
                defaults: new { controller = "Cliente", action = "Perfil" }
            );

            // Ruta por defecto
            routes.MapRoute(
                name: "Default",
                url: "{controller}/{action}/{id}",
                defaults: new { controller = "Home", action = "Bienvenido", id = UrlParameter.Optional }
            );
        }
    }
}
