using System;
using System.Linq;
using System.Security.Cryptography;
using System.Text;

namespace Hotel
{
    public class Restablecer
    {
        private const int Iteraciones = 100000;
        private const int MinutosExpira = 15;

        public string Solicitar(string correo)
        {
            using (var db = new HOTEL0Entities())
            {
                // 1. Validar existencia del usuario
                var usr = db.Usuario.FirstOrDefault(u => u.correo_usuario == correo);
                if (usr == null) return "Correo no encontrado.";

                // 2. Generar datos de recuperación
                string tokenLimpio = GenerarTokenSimple();
                string hashToken = GenerarSha256(tokenLimpio);

                var rec = new Recuperacion
                {
                    id_usuario = usr.id_usuario,
                    tipo_usuario_recuperar = usr.rol_usuario,
                    token_hash = hashToken,
                    tiempo_expiracion = DateTime.Now.AddMinutes(MinutosExpira),
                    usado = false,
                    fecha_creacion = DateTime.Now
                };

                db.Recuperacion.Add(rec);
                db.SaveChanges(); // Persistencia en DB

                // 3. Integración con el sistema de envío de correos
                try
                {
                    // Generamos el HTML usando tu template y el token generado
                    string htmlBody = ObtenerTemplateEmail(tokenLimpio, MinutosExpira);

                    // Realizamos el envío real
                    Email.Enviar(correo, "Restablecimiento de acceso - HotelApp", htmlBody);

                    return "Éxito: Se ha enviado un código de seguridad a tu correo.";
                }
                catch (Exception ex)
                {
                    // Registramos el error y notificamos al usuario para que no se quede esperando
                    // Nota: En un entorno real, usarías un logger (como NLog o Serilog)
                    return "Error al enviar el correo: " + ex.Message;
                }
            }
        }

        public bool EsTokenValido(string token)
        {
            if (string.IsNullOrEmpty(token)) return false;
            string hash = GenerarSha256(token);
            using (var db = new HOTEL0Entities())
            {
                return db.Recuperacion.Any(r => r.token_hash == hash && !r.usado && r.tiempo_expiracion > DateTime.Now);
            }
        }

        public bool EjecutarCambio(string token, string nuevaClave)
        {
            string hashT = GenerarSha256(token);
            using (var db = new HOTEL0Entities())
            {
                var rec = db.Recuperacion.FirstOrDefault(r => r.token_hash == hashT && !r.usado);
                if (rec == null || rec.tiempo_expiracion < DateTime.Now) return false;

                var usr = db.Usuario.Find(rec.id_usuario);
                if (usr == null) return false;

                usr.contrasena_usuario = HashPasswordPublic(nuevaClave);
                rec.usado = true;
                db.SaveChanges();
                return true;
            }
        }

        // --- HELPERS DE SEGURIDAD ---

        private string GenerarTokenSimple()
        {
            const string DIGITOS = "0123456789";
            StringBuilder sb = new StringBuilder(5);
            using (var rng = RandomNumberGenerator.Create())
            {
                byte[] buffer = new byte[5];
                rng.GetBytes(buffer);
                for (int i = 0; i < 5; i++)
                {
                    sb.Append(DIGITOS[buffer[i] % DIGITOS.Length]);
                }
            }
            return sb.ToString();
        }

        private string GenerarSha256(string texto)
        {
            using (var sha = SHA256.Create())
            {
                byte[] bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(texto));
                StringBuilder sb = new StringBuilder();
                foreach (byte b in bytes) sb.Append(b.ToString("x2"));
                return sb.ToString();
            }
        }

        public static string HashPasswordPublic(string clave)
        {
            byte[] salt = new byte[16];
            using (var rng = RandomNumberGenerator.Create()) rng.GetBytes(salt);
            using (var pbkdf = new Rfc2898DeriveBytes(clave, salt, Iteraciones, HashAlgorithmName.SHA256))
            {
                byte[] hash = pbkdf.GetBytes(32);
                return Iteraciones + ":" + Convert.ToBase64String(salt) + ":" + Convert.ToBase64String(hash);
            }
        }
        private string ObtenerTemplateEmail(string token, int minutosExpira)
        {
            // Nota: Se utilizan llaves dobles {{ }} para escapar los estilos CSS 
            // y permitir que el compilador ignore las llaves del lenguaje.
            return $@"
    <div style='font-family: ""Inter"", Arial, sans-serif; background-color: #050a14; padding: 40px 20px; text-align: center;'>
        <div style='max-width: 450px; margin: 0 auto; background-color: #ffffff; border-radius: 20px; padding: 40px; box-shadow: 0 20px 40px rgba(0,0,0,0.3); border: 1px solid #e6eaf0;'>
            
            <div style='background: linear-gradient(135deg, #0B5FA5 0%, #3FB3FF 100%); width: 70px; height: 70px; border-radius: 20px; display: flex; justify-content: center; align-items: center; margin: 0 auto 25px auto; color: white; font-size: 32px; box-shadow: 0 10px 20px rgba(11, 95, 165, 0.3);'>
                🔑
            </div>
            
            <h2 style='color: #0B5FA5; font-size: 26px; margin: 0; letter-spacing: -0.5px;'>Restablecer Acceso</h2>
            
            <p style='color: #667085; font-size: 15px; line-height: 1.6; margin: 20px 0;'>
                Has solicitado un cambio de credenciales para tu cuenta en <strong>HotelApp</strong>.
            </p>

            <div style='background-color: #F5F7FA; padding: 25px; border-radius: 12px; margin: 30px 0; border: 2px dashed #3FB3FF; position: relative;'>
                <p style='margin: 0 0 10px 0; font-size: 12px; text-transform: uppercase; color: #0B5FA5; font-weight: 700; letter-spacing: 1px;'>Tu Código de Seguridad</p>
                <span style='font-size: 36px; font-weight: 800; color: #050a14; letter-spacing: 6px; display: block;'>{token}</span>
            </div>
            
            <p style='color: #ef4444; font-size: 13px; font-weight: bold; margin-bottom: 30px;'>
                ⚠️ Expira en {minutosExpira} minutos.
            </p>
            
            <div style='border-top: 1px solid #E6EAF0; padding-top: 25px; text-align: left;'>
                <p style='color: #667085; font-size: 13px; line-height: 1.5;'>
                    Si no realizaste esta solicitud, puedes ignorar este mensaje con seguridad.
                </p>
            </div>

            <p style='color: #0B5FA5; font-size: 14px; margin-top: 30px; font-weight: 600;'>
                Atentamente, <br> Equipo de Soporte HotelApp
            </p>
        </div>
    </div>";
        }

        public static bool VerifyPasswordPublic(string clave, string hashDb)
        {
            if (string.IsNullOrEmpty(hashDb)) return false;
            try
            {
                var partes = hashDb.Split(':');
                if (partes.Length != 3) return false;
                int iter = int.Parse(partes[0]);
                byte[] salt = Convert.FromBase64String(partes[1]);
                byte[] hash = Convert.FromBase64String(partes[2]);
                using (var pbkdf = new Rfc2898DeriveBytes(clave, salt, iter, HashAlgorithmName.SHA256))
                {
                    byte[] test = pbkdf.GetBytes(32);
                    return test.SequenceEqual(hash);
                }
            }
            catch { return false; }
        }
    }
}
