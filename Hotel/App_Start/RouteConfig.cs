using System.Web.Mvc;
using System.Web.Routing;

namespace Hotel
{
    public class RouteConfig
    {
        public static void RegisterRoutes(RouteCollection routes)
        {
            routes.IgnoreRoute("{resource}.axd/{*pathInfo}");

            // Rutas para el ClienteController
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

            // Rutas para el AdminController
            routes.MapRoute(
                name: "AdminDashboard",
                url: "admin/dashboard",
                defaults: new { controller = "Admin", action = "Dashboard" }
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