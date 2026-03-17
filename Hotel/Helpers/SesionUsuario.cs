using System;
using System.Web;
using System.Web.SessionState;

namespace Hotel.Helpers
{
    public static class SesionUsuario
    {
        public static int ObtenerId(HttpSessionStateBase session)
        {
            if (session["UsuarioId"] != null)
            {
                try
                {
                    return Convert.ToInt32(session["UsuarioId"]);
                }
                catch
                {
                    return 0;
                }
            }
            return 0;
        }

        public static bool EstaAutenticado(HttpSessionStateBase session)
        {
            return session["UsuarioId"] != null;
        }

        public static string ObtenerRol(HttpSessionStateBase session)
        {
            if (session["UsuarioRol"] != null)
            {
                return session["UsuarioRol"].ToString().Trim();
            }
            return null;
        }

        public static string ObtenerNombre(HttpSessionStateBase session)
        {
            if (session["UsuarioNombre"] != null)
            {
                return session["UsuarioNombre"].ToString();
            }
            return null;
        }
    }
}
