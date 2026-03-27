using System;
using System.Linq;
using System.Security.Cryptography;
using System.Text;

namespace Hotel
{
    public class ResultadoSolicitud
    {
        public bool Exito { get; set; }
        public string Mensaje { get; set; }
        public string TokenGenerado { get; set; }
    }
    public class Restablecer
    {
        private const int Iteraciones = 100000;
        private const int MinutosExpira = 15;

        public ResultadoSolicitud Solicitar(string correo)
        {
            using (var db = new HOTEL0Entities())
            {
                var usr = db.Usuario.FirstOrDefault(u => u.correo_usuario == correo);
                if (usr == null)
                    return new ResultadoSolicitud { Exito = false, Mensaje = "Correo no encontrado." };

                // INVALIDAR TOKENS ANTERIORES DEL MISMO USUARIO
                var tokensAnteriores = db.Recuperacion
                    .Where(r => r.id_usuario == usr.id_usuario && !r.usado)
                    .ToList();
                
                foreach (var t in tokensAnteriores)
                {
                    t.usado = true; // Invalidar tokens anteriores
                }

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
                db.SaveChanges();

                try
                {
                    string htmlBody = ObtenerTemplateEmail(tokenLimpio, MinutosExpira);
                    Email.Enviar(correo, "Restablecimiento de acceso - HotelApp", htmlBody);

                    return new ResultadoSolicitud
                    {
                        Exito = true,
                        Mensaje = "Se ha enviado un código a tu correo.",
                        TokenGenerado = tokenLimpio // <--- CLAVE: Devolvemos el token al controlador
                    };
                }
                catch (Exception ex)
                {
                    return new ResultadoSolicitud { Exito = false, Mensaje = "Error de envío: " + ex.Message };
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
            return $@"
<div style='font-family: ""Inter"", ""Segoe UI"", Arial, sans-serif; background-color: #F5F7FA; padding: 50px 20px; text-align: center; color: #1F2937;'>
    <div style='max-width: 500px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #E6EAF0; border-radius: 16px; padding: 40px; box-shadow: 0 10px 25px rgba(11, 95, 165, 0.05);'>
        
        <div style='margin-bottom: 30px; text-align: center;'>
            <div style='display: inline-block; background-color: #0B5FA5; color: #FFFFFF; width: 40px; height: 40px; border-radius: 8px; font-size: 22px; font-weight: bold; line-height: 40px; vertical-align: middle; font-family: ""Poppins"", sans-serif;'>H</div>
            <span style='display: inline-block; color: #0B5FA5; font-size: 24px; font-weight: bold; margin-left: 10px; vertical-align: middle; font-family: ""Poppins"", sans-serif;'>HotelApp</span>
        </div>
        
        <h2 style='color: #1F2937; font-size: 24px; margin-bottom: 15px; font-family: ""Poppins"", sans-serif;'>
            Recuperación de acceso
        </h2>
        
        <p style='color: #667085; font-size: 15px; margin-bottom: 30px; line-height: 1.6;'>
            Hola, hemos recibido una solicitud para restablecer la contraseña de tu cuenta en <strong>HotelApp</strong>. Utiliza el siguiente código para continuar con el proceso.
        </p>

        <div style='background-color: #F5F7FA; border: 2px dashed #0B5FA5; border-radius: 12px; padding: 25px; margin: 30px 0;'>
            <p style='font-size: 12px; color: #0B5FA5; text-transform: uppercase; font-weight: bold; margin: 0 0 10px 0; letter-spacing: 1px;'>Tu código de verificación</p>
            <span style='font-size: 40px; font-weight: 800; color: #1F2937; letter-spacing: 8px; display: block;'>{token}</span>
        </div>
        
        <div style='display: inline-block; background-color: rgba(255, 152, 0, 0.1); border-radius: 50px; padding: 8px 20px; margin-bottom: 30px;'>
            <p style='color: #FF9800; font-size: 13px; font-weight: 600; margin: 0;'>
                ⏱️ Este código expira en {minutosExpira} minutos
            </p>
        </div>
        
        <div style='border-top: 1px solid #E6EAF0; padding-top: 25px; margin-top: 10px; text-align: center;'>
            <p style='color: #667085; font-size: 13px; line-height: 1.5; margin-bottom: 20px;'>
                Si no realizaste esta solicitud, puedes ignorar este correo de forma segura. Tu cuenta seguirá protegida.
            </p>
            <p style='color: #0B5FA5; font-size: 14px; font-weight: 600; margin: 0;'>
                Atentamente, <br> Equipo de Soporte HotelApp
            </p>
        </div>
        
    </div>
    
    <p style='font-size: 11px; color: #94A3B8; margin-top: 30px;'>
        Este es un mensaje generado automáticamente. Por favor, no respondas a este correo.
    </p>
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
