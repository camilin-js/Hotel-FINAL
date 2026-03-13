using System;
using System.Collections.Concurrent;
using System.Linq;
using System.Web;
using System.Data.Entity;

namespace Hotel
{
    public enum EstadoAuth
    {
        Exitoso,
        CredencialesInvalidas,
        Bloqueado,
        Ambiguo,
        Error
    }

    public class Seguridad
    {
        
        private static readonly ConcurrentDictionary<string, (int intentos, DateTime? bloqueo)> _intentos =
            new ConcurrentDictionary<string, (int, DateTime?)>();

        private readonly int _maxFallos = 5;
        private readonly int _minutosBloqueo = 15;

        public EstadoAuth Autenticar(string correo, string clave, out string rol, out int id)
        {
            rol = null;
            id = 0;
            string mail = correo.Trim().ToLower();

            if (EstaBloqueado(mail)) return EstadoAuth.Bloqueado;

            using (var db = new HOTEL0Entities())
            {
                try
                {
                    // Validar que existe un solo usuario con ese correo
                    if (db.Usuario.Count(u => u.correo_usuario.ToLower() == mail) > 1)
                        return EstadoAuth.Ambiguo;

                    var user = db.Usuario.FirstOrDefault(u => u.correo_usuario.ToLower() == mail);

                    if (user == null)
                    {
                        RegistrarFallo(mail);
                        return EstadoAuth.CredencialesInvalidas;
                    }

                    // NUEVO: Verificar si el usuario está inactivo
                    if (!user.estado_usuario)
                    {
                        return EstadoAuth.Bloqueado; // Reutilizamos Bloqueado para inactivos
                    }

                    if (ValidarYMigrar(user, clave, db))
                    {
                        LimpiarFallos(mail);
                        rol = user.rol_usuario;
                        id = user.id_usuario;
                        return EstadoAuth.Exitoso;
                    }

                    RegistrarFallo(mail);
                    return EstadoAuth.CredencialesInvalidas;
                }
                catch (Exception ex)
                {
                    System.Diagnostics.Trace.WriteLine("ERROR AUTH: " + ex.Message);
                    return EstadoAuth.Error;
                }
            }
        }


        private bool ValidarYMigrar(Usuario u, string clave, HOTEL0Entities db)
        {
            // FIX: Usamos "Restablecer" (nombre de tu nueva clase)
            if (Restablecer.VerifyPasswordPublic(clave, u.contrasena_usuario)) return true;

            // Soporte para texto plano (Migración automática)
            if (u.contrasena_usuario != null && u.contrasena_usuario.Trim() == clave.Trim())
            {
                u.contrasena_usuario = Restablecer.HashPasswordPublic(clave);
                db.SaveChanges();
                return true;
            }
            return false;
        }

        private void RegistrarFallo(string correo)
        {
            _intentos.AddOrUpdate(correo,
                k => (1, (DateTime?)null), // FIX: Casteo explícito a DateTime?
                (k, v) => (v.intentos + 1) >= _maxFallos
                    ? (0, (DateTime?)DateTime.Now.AddMinutes(_minutosBloqueo))
                    : (v.intentos + 1, (DateTime?)null));
        }

        private bool EstaBloqueado(string correo)
        {
            if (_intentos.TryGetValue(correo, out var v) && v.bloqueo.HasValue)
            {
                if (DateTime.Now < v.bloqueo.Value) return true;
                _intentos.TryRemove(correo, out _);
            }
            return false;
        }

        private void LimpiarFallos(string correo) => _intentos.TryRemove(correo, out _);
    }
}