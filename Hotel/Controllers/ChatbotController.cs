using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data.Entity;
using System.Linq;
using System.Net.Http;
using System.Text;
using System.Threading.Tasks;
using System.Web.Http;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Hotel.Models;

namespace Hotel.Controllers
{
    [System.Web.Http.RoutePrefix("api/chatbot")]
    public class ChatbotController : ApiController
    {
        private readonly string geminiApiKey = ConfigurationManager.AppSettings["Gemini_ApiKey"];
        private const string GEMINI_MODEL = "gemini-1.5-flash";

        [System.Web.Http.HttpPost]
        [System.Web.Http.Route("enviar")]
        public async Task<IHttpActionResult> EnviarMensaje([FromBody] MensajeRequest request)
        {
            try
            {
                int usuarioId = ObtenerUsuarioId();
                if (usuarioId <= 0)
                    return Json(new { success = false, error = "Usuario no autenticado" });

                int idConversacion = request.idConversacion ?? 0;

                using (var db = new HOTEL0Entities())
                {
                    if (idConversacion <= 0)
                    {
                        var nuevaConv = new Conversaciones
                        {
                            id_usuario = usuarioId,
                            titulo = "Nueva Conversacion",
                            fecha_inicio = DateTime.Now
                        };
                        db.Conversaciones.Add(nuevaConv);
                        db.SaveChanges();
                        idConversacion = nuevaConv.id_conversacion;
                    }

                    int numMensajes = db.ChatLogs.Count(c => c.id_conversacion == idConversacion);

                    var chatLog = new ChatLogs
                    {
                        id_conversacion = idConversacion,
                        rol = "user",
                        mensaje = request.mensaje,
                        fecha = DateTime.Now
                    };
                    db.ChatLogs.Add(chatLog);
                    db.SaveChanges();

                    if (numMensajes == 0)
                    {
                        ActualizarTituloConversacion(db, idConversacion, request.mensaje);
                    }

                    string contexto = ObtenerContextoUsuario(db, usuarioId);

                    string historial = "";
                    var mensajesPrevios = db.ChatLogs
                        .Where(c => c.id_conversacion == idConversacion)
                        .OrderByDescending(c => c.fecha)
                        .Take(10)
                        .ToList();

                    if (mensajesPrevios.Any())
                    {
                        historial = string.Join("\n", mensajesPrevios
                            .OrderBy(c => c.fecha)
                            .Select(c => $"{(c.rol == "user" ? "Usuario" : "Asistente")}: {c.mensaje}"));
                    }

                    string respuestaIA = await EnviarAGemini(contexto, historial, request.mensaje);

                    var chatLogBot = new ChatLogs
                    {
                        id_conversacion = idConversacion,
                        rol = "bot",
                        mensaje = respuestaIA,
                        fecha = DateTime.Now
                    };
                    db.ChatLogs.Add(chatLogBot);
                    db.SaveChanges();

                    return Json(new MensajeResponse
                    {
                        success = true,
                        respuesta = respuestaIA,
                        idConversacion = idConversacion
                    });
                }
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine("Error ChatbotController.EnviarMensaje: " + ex.ToString());
                return Json(new MensajeResponse { success = false, error = "Error al procesar tu mensaje. Intenta de nuevo." });
            }
        }

        [System.Web.Http.HttpGet]
        [System.Web.Http.Route("historial")]
        public IHttpActionResult ObtenerHistorial(int? idConversacion)
        {
            try
            {
                int usuarioId = ObtenerUsuarioId();
                if (usuarioId <= 0)
                    return Json(new { success = false, error = "Usuario no autenticado" });

                using (var db = new HOTEL0Entities())
                {
                    if (idConversacion.HasValue)
                    {
                        var conv = db.Conversaciones.FirstOrDefault(c => c.id_conversacion == idConversacion.Value && c.id_usuario == usuarioId);
                        if (conv == null)
                            return Json(new { success = false, error = "Conversacion no encontrada" });

                        var mensajes = db.ChatLogs
                            .Where(c => c.id_conversacion == idConversacion.Value)
                            .OrderBy(c => c.fecha)
                            .Select(c => new ChatLogDto { id_log = c.id_log, rol = c.rol, mensaje = c.mensaje, fecha = c.fecha })
                            .ToList();

                        return Json(new HistorialResponse
                        {
                            success = true,
                            idConversacion = conv.id_conversacion,
                            titulo = conv.titulo,
                            fechaInicio = conv.fecha_inicio,
                            mensajes = mensajes
                        });
                    }
                    else
                    {
                        var conversaciones = db.Conversaciones
                            .Where(c => c.id_usuario == usuarioId)
                            .OrderByDescending(c => c.fecha_inicio)
                            .Select(c => new { id = c.id_conversacion, titulo = c.titulo, fecha = c.fecha_inicio })
                            .ToList();

                        return Json(new { success = true, conversaciones });
                    }
                }
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine("Error ChatbotController.ObtenerHistorial: " + ex.ToString());
                return Json(new { success = false, error = ex.Message });
            }
        }

        [System.Web.Http.HttpPost]
        [System.Web.Http.Route("nueva")]
        public IHttpActionResult NuevaConversacion([FromBody] NuevaConversacionRequest request)
        {
            try
            {
                int usuarioId = ObtenerUsuarioId();
                if (usuarioId <= 0)
                    return Json(new { success = false, error = "Usuario no autenticado" });

                using (var db = new HOTEL0Entities())
                {
                    if (request != null && request.previousConversationId.HasValue)
                    {
                        LimpiarConversacionVacia(db, request.previousConversationId.Value);
                    }

                    var nueva = new Conversaciones
                    {
                        id_usuario = usuarioId,
                        titulo = "Nueva Conversacion",
                        fecha_inicio = DateTime.Now
                    };
                    db.Conversaciones.Add(nueva);
                    db.SaveChanges();

                    return Json(new NuevaConversacionResponse { success = true, idConversacion = nueva.id_conversacion });
                }
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine("Error ChatbotController.NuevaConversacion: " + ex.ToString());
                return Json(new { success = false, error = ex.Message });
            }
        }

        [System.Web.Http.HttpDelete]
        [System.Web.Http.Route("eliminar")]
        public IHttpActionResult EliminarConversacion(int idConversacion)
        {
            try
            {
                int usuarioId = ObtenerUsuarioId();
                if (usuarioId <= 0)
                    return Json(new { success = false, error = "Usuario no autenticado" });

                using (var db = new HOTEL0Entities())
                {
                    var conv = db.Conversaciones.FirstOrDefault(c => c.id_conversacion == idConversacion && c.id_usuario == usuarioId);
                    if (conv == null)
                        return Json(new { success = false, error = "Conversacion no encontrada" });

                    var logs = db.ChatLogs.Where(c => c.id_conversacion == idConversacion);
                    db.ChatLogs.RemoveRange(logs);

                    db.Conversaciones.Remove(conv);
                    db.SaveChanges();

                    return Json(new { success = true });
                }
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine("Error ChatbotController.EliminarConversacion: " + ex.ToString());
                return Json(new { success = false, error = ex.Message });
            }
        }

        private void ActualizarTituloConversacion(HOTEL0Entities db, int idConversacion, string primerMensaje)
        {
            string tituloPropuesto = primerMensaje.Length > 30
                ? primerMensaje.Substring(0, 30) + "..."
                : primerMensaje;

            var conv = db.Conversaciones.Find(idConversacion);
            if (conv != null && conv.titulo == "Nueva Conversacion")
            {
                conv.titulo = tituloPropuesto;
                db.SaveChanges();
            }
        }

        private void LimpiarConversacionVacia(HOTEL0Entities db, int idConversacion)
        {
            int numMensajes = db.ChatLogs.Count(c => c.id_conversacion == idConversacion);
            var conv = db.Conversaciones.Find(idConversacion);

            if (numMensajes == 0 && conv != null && conv.titulo == "Nueva Conversacion")
            {
                db.Conversaciones.Remove(conv);
                db.SaveChanges();
            }
        }

        private async Task<string> EnviarAGemini(string contexto, string historial, string mensajeUsuario)
        {
            using (var client = new HttpClient())
            {
                string systemInstruction = $@"Eres el asistente virtual de Hotelapp, un hotel de lujo en Colombia.

Tu nombre es HotelBot y tu rol es RECOMENDAR experiencias personalizadas a cada cliente.

{contexto}

INSTRUCCIONES:
- Recomienda habitaciones, servicios o experiencias segun lo que pida el cliente
- Sugiere upgrades, servicios adicionales o experiencias cuando aplique
- Menciona precios en COP (pesos colombianos)
- Si no hay disponibilidad, ofrece alternativas similares
- Habla en espanol, tono amable, cercano y profesional
- Usa emojis pequenos para hacer el texto mas amigable (1-2 max por mensaje)
- No repitas precios o nombres de servicios incorrectos de la base de datos
- Si el cliente pregunta por algo que no existe en el catalogo, se honesto y sugiere alternativas
- Manten las respuestas concisas (maximo 3-4 oraciones para preguntas simples)
- Para recomendaciones personalizadas, puedes extenderse un poco mas

HISTORIAL DE LA CONVERSACION:
{historial}";

                var fullPrompt = systemInstruction + "\n\nCliente: " + mensajeUsuario;

                var payload = new
                {
                    contents = new[]
                    {
                        new
                        {
                            parts = new[]
                            {
                                new { text = fullPrompt }
                            }
                        }
                    },
                    generationConfig = new
                    {
                        temperature = 0.7,
                        maxOutputTokens = 500
                    }
                };

                var json = JsonConvert.SerializeObject(payload);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                string url = $"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={geminiApiKey}";

                var response = await client.PostAsync(url, content);
                var responseText = await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    System.Diagnostics.Debug.WriteLine("Gemini API Error: " + responseText);
                    return "Lo siento, estoy teniendo problemas tecnicos en este momento. Por favor intenta de nuevo en unos minutos.";
                }

                try
                {
                    var data = JObject.Parse(responseText);
                    string respuesta = data["candidates"]?[0]?["content"]?["parts"]?[0]?["text"]?.ToString();

                    if (string.IsNullOrWhiteSpace(respuesta))
                        return "Gracias por tu mensaje. Enseguida te ayudo con mas informacion.";

                    return respuesta.Trim();
                }
                catch
                {
                    return "Gracias por tu mensaje. Enseguida te ayudo con mas informacion.";
                }
            }
        }

        private string ObtenerContextoUsuario(HOTEL0Entities db, int usuarioId)
        {
            var usuario = db.Usuario.Find(usuarioId);

            if (usuario == null)
                return "Usuario no encontrado.";

            var reservasActivas = db.Reserva
                .Where(r => r.id_usuario == usuarioId && (r.estado_reserva == "Activa" || r.estado_reserva == "Confirmada"))
                .Include(r => r.Habitacion)
                .ToList();

            var facturasPendientes = db.Factura
                .Where(f => f.Reserva.id_usuario == usuarioId && f.estado_pago == "Pendiente")
                .ToList();

            var habitaciones = db.Habitacion.Where(h => h.estado_habitacion == true).ToList();
            var servicios = db.Servicio.ToList();

            var serviciosPopulares = db.Reserva_Servicio
                .GroupBy(rs => rs.id_servicio)
                .Select(g => new { id = g.Key, count = g.Sum(x => x.cantidad) })
                .OrderByDescending(x => x.count)
                .Take(5)
                .ToList();

            var serviciosPopularesNombres = serviciosPopulares
                .Select(sp => servicios.FirstOrDefault(s => s.id_servicio == sp.id)?.nombre_servicio)
                .Where(n => n != null)
                .ToList();

            string reservasTexto = "";
            if (reservasActivas.Any())
            {
                reservasTexto = string.Join("\n", reservasActivas.Select(r =>
                    $"- Reserva #{r.id_reserva}: {r.Habitacion?.tipo_habitacion} (Desde {r.fecha_ini_reserva:yyyy-MM-dd} hasta {r.fecha_fin_reserva:yyyy-MM-dd}, Estado: {r.estado_reserva})"));
            }
            else
            {
                reservasTexto = "- El usuario no tiene reservas activas";
            }

            return $@"INFORMACION DEL CLIENTE:
- Nombre: {usuario.nombre_usuario} {usuario.apellido_usuario}
- Tipo de ID: {usuario.tipo_id_usuario ?? "CC"}
- Numero de ID: {usuario.numero_id_usuario}

RESERVAS ACTIVAS / CONFIRMADAS:
{reservasTexto}

FACTURAS PENDIENTES DE PAGO:
{(facturasPendientes.Any() ? string.Join("\n", facturasPendientes.Select(f => $"- Factura #{f.id_factura}: ${f.total_factura:N0} COP ({f.estado_pago})")) : "- Sin facturas pendientes")}

HABITACIONES DISPONIBLES:
{string.Join("\n", habitaciones.Select(h => $"- {h.tipo_habitacion}: ${h.precio_habitacion:N0} COP (Capacidad: {h.capacidad_habitacion} personas) - {h.descripcion_habitacion}"))}

SERVICIOS DISPONIBLES:
{string.Join("\n", servicios.Select(s => $"- {s.nombre_servicio} ({s.tipo_servicio}): ${s.coste_servicio:N0} COP"))}

SERVICIOS MAS POPULARES:
{string.Join(", ", serviciosPopularesNombres)}";
        }

        private int ObtenerUsuarioId()
        {
            try
            {
                IEnumerable<string> headerValues;
                if (Request.Headers.TryGetValues("X-Usuario-Id", out headerValues))
                {
                    var headerValue = headerValues.FirstOrDefault();
                    if (!string.IsNullOrEmpty(headerValue))
                    {
                        int usuarioId;
                        if (int.TryParse(headerValue, out usuarioId))
                        {
                            return usuarioId;
                        }
                    }
                }

                var context = Request.Properties["MS_HttpContext"] as System.Web.HttpContextWrapper;
                if (context?.Session?["UsuarioId"] != null)
                {
                    return Convert.ToInt32(context.Session["UsuarioId"]);
                }

                var currentContext = System.Web.HttpContext.Current;
                if (currentContext?.Session?["UsuarioId"] != null)
                {
                    return Convert.ToInt32(currentContext.Session["UsuarioId"]);
                }

                return 0;
            }
            catch
            {
                return 0;
            }
        }
    }
}
