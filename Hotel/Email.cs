using System;
using System.Configuration;
using System.Diagnostics;
using System.Net;
using System.Net.Mail;
using System.Text;

namespace Hotel
{
    public static class Email
    {
        // Obtenemos credenciales de Web.config (AppSetting)
        private static readonly string USUARIO = ConfigurationManager.AppSettings["EMAIL_USER"];
        private static readonly string CLAVE = ConfigurationManager.AppSettings["EMAIL_APP_PASSWORD"];
        private const string NOMBRE_REMITE = "Soporte HotelApp";

        /// <summary>
        /// Envía un correo electrónico.
        /// </summary>
        /// <param name="dest">Correo del destinatario</param>
        /// <param name="asunto">Asunto del mensaje</param>
        /// <param name="html">Contenido del correo (puede ser HTML)</param>
        public static void Enviar(string dest, string asunto, string html)
        {
            if (string.IsNullOrWhiteSpace(USUARIO) || string.IsNullOrWhiteSpace(CLAVE))
            {
                throw new InvalidOperationException("Credenciales de correo no configuradas.");
            }

            try
            {
                using (var msg = new MailMessage())
                {
                    msg.From = new MailAddress(USUARIO, NOMBRE_REMITE);
                    msg.To.Add(dest);
                    msg.Subject = asunto;
                    msg.Body = html;
                    msg.BodyEncoding = Encoding.UTF8;
                    msg.SubjectEncoding = Encoding.UTF8;
                    msg.IsBodyHtml = true; // Siempre true para soportar tu diseño HTML

                    using (var smtp = new SmtpClient("smtp.gmail.com", 587))
                    {
                        smtp.EnableSsl = true;
                        smtp.UseDefaultCredentials = false;
                        smtp.Credentials = new NetworkCredential(USUARIO, CLAVE);
                        smtp.Timeout = 20000;

                        smtp.Send(msg);
                    }
                }
                Trace.TraceInformation($"EMAIL: Enviado exitosamente a {dest}");
            }
            catch (Exception ex)
            {
                Trace.TraceError($"EMAIL: Error enviando a {dest}: {ex.Message}");
                throw;
            }
        }
    }
}