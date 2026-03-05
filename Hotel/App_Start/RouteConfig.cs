using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;
using System.Web.Mvc;
using System.Web.Routing;

namespace Hotel
{
    public class RouteConfig
    {
        public static void RegisterRoutes(RouteCollection routes)
        {
            routes.IgnoreRoute("{resource}.axd/{*pathInfo}");

            routes.MapRoute(
                name: "Habitaciones",
                url: "cliente/habitaciones",
                defaults: new { controller = "Home", action = "habitaciones" }
            );

            routes.MapRoute(
                name: "HabitacionesRoot",
                url: "habitaciones",
                defaults: new { controller = "Home", action = "habitaciones" }
            );

            routes.MapRoute(
                name: "Detalle",
                url: "habitaciones/detalle/{id}",
                defaults: new { controller = "Home", action = "detalle", id = UrlParameter.Optional }
            );

            routes.MapRoute(
                name: "Default",
                url: "{controller}/{action}/{id}",
                // CORRECCIÓN: controller = "Home" (sin .cs ni Controller)
                defaults: new { controller = "Home", action = "Bienvenido", id = UrlParameter.Optional }
            );
        }
    }
}
