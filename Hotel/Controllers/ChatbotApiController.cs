using Hotel.Models;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data.Entity;
using System.Linq;
using System.Net.Http;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web.Mvc;


namespace Hotel.Controllers
{
    public class ChatbotApiController : Controller
    {
        private const string GeminiModel = "gemini-2.5-flash";
        private const string GeminiBaseUrl = "https://generativelanguage.googleapis.com/v1beta/models";
        private const int HistorialMaxItems = 12;
        private const int TituloMaxCaracteres = 35;
        private const int GeminiTimeoutSeg = 90;
        private const int MaxOutputTokens = 1500;

        private readonly string _geminiApiKey = ConfigurationManager.AppSettings["Gemini_ApiKey"];

        private int ObtenerUsuarioId()
        {
            try
            {
                var headerVal = Request.Headers["X-Usuario-Id"];
                int headerId;
                if (!string.IsNullOrEmpty(headerVal) && int.TryParse(headerVal, out headerId) && headerId > 0)
                {
                    System.Diagnostics.Debug.WriteLine("[Chatbot] Auth - ID del header: " + headerId);
                    return headerId;
                }

                if (Session["UsuarioId"] != null)
                {
                    int sessionId = Convert.ToInt32(Session["UsuarioId"]);
                    System.Diagnostics.Debug.WriteLine("[Chatbot] Auth - ID de session: " + sessionId);
                    return sessionId;
                }

                System.Diagnostics.Debug.WriteLine("[Chatbot] Auth - No se encontro ID");
                return 0;
            }
            catch
            {
                return 0;
            }
        }

        private JsonResult JsonOk(object data) => Json(data, JsonRequestBehavior.AllowGet);
        private JsonResult JsonError(string msg) => Json(new MensajeResponse { success = false, error = msg }, JsonRequestBehavior.AllowGet);

        [HttpGet]
        public JsonResult Historial(int? idConversacion)
        {
            try
            {
                int usuarioId = ObtenerUsuarioId();
                if (usuarioId <= 0)
                    return JsonError("Usuario no autenticado");

                using (var db = new HOTEL0Entities())
                {
                    if (idConversacion.HasValue)
                        return JsonOk(ObtenerMensajesConversacion(db, idConversacion.Value, usuarioId));

                    return JsonOk(ObtenerListaConversaciones(db, usuarioId));
                }
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine("[ERROR] ChatbotApi.Historial: " + ex);
                return JsonError(ex.Message);
            }
        }

        [HttpPost]
        public async Task<JsonResult> Enviar(MensajeRequest request)
        {
            try
            {
                int usuarioId = ObtenerUsuarioId();
                if (usuarioId <= 0)
                    return JsonError("Usuario no autenticado");

                if (request == null || string.IsNullOrWhiteSpace(request.mensaje))
                    return JsonError("El mensaje no puede estar vacio");

                using (var db = new HOTEL0Entities())
                {
                    int idConversacion = AsegurarConversacion(db, request.idConversacion, usuarioId);
                    bool esNueva = !db.ChatLogs.Any(c => c.id_conversacion == idConversacion);

                    string mensajeLimpio = (request.mensaje ?? "").Trim();
                    if (mensajeLimpio.Length > 5000) mensajeLimpio = mensajeLimpio.Substring(0, 5000);

                    System.Diagnostics.Debug.WriteLine($"[Chatbot] Mensaje recibido: '{mensajeLimpio}'");

                    GuardarMensaje(db, idConversacion, "user", mensajeLimpio);

                    if (esNueva)
                        ActualizarTitulo(db, idConversacion, mensajeLimpio);

                    string contexto = ObtenerContextoUsuario(db, usuarioId);
                    string historial = ObtenerHistorialFormateado(db, idConversacion);

                    string respuesta = await ConsultarGemini(contexto, historial, mensajeLimpio);

                    GuardarMensaje(db, idConversacion, "bot", respuesta);

                    return JsonOk(new MensajeResponse
                    {
                        success = true,
                        respuesta = respuesta,
                        idConversacion = idConversacion
                    });
                }
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine("[ERROR] ChatbotApi.Enviar: " + ex);
                return JsonError("Error al procesar tu mensaje. Intenta de nuevo.");
            }
        }

        [HttpPost]
        public JsonResult Nueva(NuevaConversacionRequest request)
        {
            try
            {
                int usuarioId = ObtenerUsuarioId();
                if (usuarioId <= 0)
                    return JsonError("Usuario no autenticado");

                using (var db = new HOTEL0Entities())
                {
                    if (request?.previousConversationId.HasValue == true)
                        LimpiarVacia(db, request.previousConversationId.Value);

                    var nueva = CrearConversacion(db, usuarioId);
                    return JsonOk(new NuevaConversacionResponse { success = true, idConversacion = nueva.id_conversacion });
                }
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine("[ERROR] ChatbotApi.Nueva: " + ex);
                return JsonError(ex.Message);
            }
        }

        [HttpDelete]
        public JsonResult Eliminar(int idConversacion)
        {
            try
            {
                int usuarioId = ObtenerUsuarioId();
                if (usuarioId <= 0)
                    return JsonError("Usuario no autenticado");

                using (var db = new HOTEL0Entities())
                {
                    var conv = db.Conversaciones.FirstOrDefault(c => c.id_conversacion == idConversacion && c.id_usuario == usuarioId);
                    if (conv == null)
                        return JsonError("Conversacion no encontrada");

                    db.ChatLogs.RemoveRange(db.ChatLogs.Where(c => c.id_conversacion == idConversacion));
                    db.Conversaciones.Remove(conv);
                    db.SaveChanges();

                    return JsonOk(new { success = true });
                }
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine("[ERROR] ChatbotApi.Eliminar: " + ex);
                return JsonError(ex.Message);
            }
        }

        private int AsegurarConversacion(HOTEL0Entities db, int? id, int usuarioId)
        {
            if (id.HasValue && id.Value > 0) return id.Value;
            return CrearConversacion(db, usuarioId).id_conversacion;
        }

        private Conversaciones CrearConversacion(HOTEL0Entities db, int usuarioId)
        {
            var conv = new Conversaciones { id_usuario = usuarioId, titulo = "Nueva Conversacion", fecha_inicio = DateTime.Now };
            db.Conversaciones.Add(conv);
            db.SaveChanges();
            return conv;
        }

        private void GuardarMensaje(HOTEL0Entities db, int idConv, string rol, string mensaje)
        {
            db.ChatLogs.Add(new ChatLogs { id_conversacion = idConv, rol = rol, mensaje = mensaje, fecha = DateTime.Now });
            db.SaveChanges();
        }

        private void ActualizarTitulo(HOTEL0Entities db, int idConv, string primerMsg)
        {
            var conv = db.Conversaciones.Find(idConv);
            if (conv == null || conv.titulo != "Nueva Conversacion") return;
            conv.titulo = primerMsg.Length > TituloMaxCaracteres
                ? primerMsg.Substring(0, TituloMaxCaracteres) + "..."
                : primerMsg;
            db.SaveChanges();
        }

        private void LimpiarVacia(HOTEL0Entities db, int idConv)
        {
            var conv = db.Conversaciones.Find(idConv);
            if (conv == null) return;
            bool sinMsgs = !db.ChatLogs.Any(c => c.id_conversacion == idConv);
            if (!sinMsgs || conv.titulo != "Nueva Conversacion") return;
            db.Conversaciones.Remove(conv);
            db.SaveChanges();
        }

        private string ObtenerHistorialFormateado(HOTEL0Entities db, int idConv)
        {
            var mensajes = db.ChatLogs
                .Where(c => c.id_conversacion == idConv)
                .OrderByDescending(c => c.fecha)
                .Take(HistorialMaxItems)
                .ToList()
                .OrderBy(c => c.fecha);

            return string.Join("\n", mensajes.Select(c =>
                $"{(c.rol == "user" ? "Cliente" : "Aris")}: {c.mensaje}"));
        }

        private object ObtenerMensajesConversacion(HOTEL0Entities db, int idConv, int usuarioId)
        {
            var conv = db.Conversaciones.FirstOrDefault(c => c.id_conversacion == idConv && c.id_usuario == usuarioId);
            if (conv == null)
                return new MensajeResponse { success = false, error = "Conversacion no encontrada" };

            var mensajes = db.ChatLogs
                .Where(c => c.id_conversacion == idConv)
                .OrderBy(c => c.fecha)
                .Select(c => new ChatLogDto { id_log = c.id_log, rol = c.rol, mensaje = c.mensaje, fecha = c.fecha })
                .ToList();

            return new HistorialResponse { success = true, idConversacion = conv.id_conversacion, titulo = conv.titulo, fechaInicio = conv.fecha_inicio, mensajes = mensajes };
        }

        private object ObtenerListaConversaciones(HOTEL0Entities db, int usuarioId)
        {
            var conversaciones = db.Conversaciones
                .Where(c => c.id_usuario == usuarioId)
                .OrderByDescending(c => c.fecha_inicio)
                .Select(c => new { id = c.id_conversacion, titulo = c.titulo, fecha = c.fecha_inicio })
                .ToList();

            return new { success = true, conversaciones };
        }

        private async Task<string> ConsultarGemini(string contexto, string historial, string mensajeUsuario)
        {
            using (var client = new HttpClient())
            {
                client.Timeout = TimeSpan.FromSeconds(GeminiTimeoutSeg);
                client.DefaultRequestHeaders.TryAddWithoutValidation("X-goog-api-key", _geminiApiKey);

                string prompt = ConstruirPrompt(contexto, historial, mensajeUsuario);
                var payload = ConstruirPayload(prompt);
                var content = new StringContent(JsonConvert.SerializeObject(payload), Encoding.UTF8, "application/json");
                string endpoint = $"{GeminiBaseUrl}/{GeminiModel}:generateContent";

                var response = await client.PostAsync(endpoint, content);
                string jsonResp = await response.Content.ReadAsStringAsync();

                System.Diagnostics.Debug.WriteLine($"[Gemini] Status: {response.StatusCode}");
                System.Diagnostics.Debug.WriteLine($"[Gemini] Response: {jsonResp.Substring(0, Math.Min(jsonResp.Length, 200))}");

                if (!response.IsSuccessStatusCode)
                    return $"Error de Gemini ({response.StatusCode}): {jsonResp.Substring(0, Math.Min(jsonResp.Length, 200))}";

                return ParsearGemini(jsonResp);
            }
        }

        private string ConstruirPrompt(string contexto, string historial, string mensaje)
        {
            return $@"Eres Aris, el asistente virtual de HotelApp, un hotel de lujo en Colombia.

Tu mision es RECOMENDAR experiencias personalizadas, resolver dudas y orientar al cliente con amabilidad.

{contexto}

REGLAS:
- Responde siempre en espanol, tono calido y cercano.
- Usa **negrilla** para resaltar nombres de habitaciones, precios y servicios clave.
- Menciona precios en COP: ej. $150.000 COP.
- Para preguntas simples: 3-4 oraciones.
- Para comparaciones o catalogos: se DETALLADO, lista TODOS los items.
- Para reservas o pagos, indica que puede hacerlo desde el menu principal.
- Si no hay disponibilidad, ofrece alternativas.
- Usa maximo 3 emoji por mensaje.
- NUNCA inventes precios o servicios.

HISTORIAL:
{(string.IsNullOrWhiteSpace(historial) ? "(Sin mensajes previos)" : historial)}

Cliente: {mensaje}
Aris:";
        }

        private object ConstruirPayload(string prompt)
        {
            return new
            {
                contents = new[] { new { parts = new[] { new { text = prompt } } } },
                generationConfig = new { temperature = 0.65, maxOutputTokens = MaxOutputTokens }
            };
        }

        private string ParsearGemini(string json)
        {
            try
            {
                var data = JObject.Parse(json);
                string respuesta = data["candidates"]?[0]?["content"]?["parts"]?[0]?["text"]?.ToString();
                if (string.IsNullOrWhiteSpace(respuesta))
                    return "Gracias por tu mensaje. Enseguida te ayudo.";
                return ConvertirMarkdownHtml(respuesta.Trim());
            }
            catch
            {
                return "Gracias por tu mensaje. Enseguida te ayudo.";
            }
        }

        private string ConvertirMarkdownHtml(string texto)
        {
            if (string.IsNullOrWhiteSpace(texto)) return texto;
            texto = Regex.Replace(texto, @"\*\*(.+?)\*\*", "<strong>$1</strong>", RegexOptions.Singleline);
            texto = Regex.Replace(texto, @"(?m)^- (.+)$", "<span class='bot-li'>$1</span>");
            texto = texto.Replace("\r\n", "<br/>").Replace("\n", "<br/>");
            return texto;
        }

        private string ObtenerContextoUsuario(HOTEL0Entities db, int usuarioId)
        {
            var usuario = db.Usuario.Find(usuarioId);
            if (usuario == null) return "Cliente no encontrado en la base de datos.";

            var reservasActivas = db.Reserva
                .Where(r => r.id_usuario == usuarioId && (r.estado_reserva == "Activa" || r.estado_reserva == "Confirmada"))
                .Include(r => r.Habitacion).ToList();

            var historialReciente = db.Reserva
                .Where(r => r.id_usuario == usuarioId && (r.estado_reserva == "Finalizada" || r.estado_reserva == "Cancelada"))
                .Include(r => r.Habitacion).OrderByDescending(r => r.fecha_fin_reserva).Take(3).ToList();

            var facturasPend = db.Factura
                .Where(f => f.Reserva.id_usuario == usuarioId && f.estado_pago == "Pendiente").ToList();

            var habitaciones = db.Habitacion.Where(h => h.estado_habitacion == true).OrderBy(h => h.precio_habitacion).ToList();
            var servicios = db.Servicio.OrderBy(s => s.tipo_servicio).ToList();

            var populares = db.Reserva_Servicio
                .GroupBy(rs => rs.id_servicio)
                .Select(g => new { id = g.Key, total = g.Sum(x => x.cantidad) })
                .OrderByDescending(x => x.total).Take(5).ToList();

            var nombresPop = populares
                .Select(p => servicios.FirstOrDefault(s => s.id_servicio == p.id)?.nombre_servicio)
                .Where(n => n != null).ToList();

            var idsActivas = reservasActivas.Select(r => r.id_reserva).ToList();
            var srvContratados = db.Reserva_Servicio
                .Where(rs => idsActivas.Contains(rs.id_reserva)).Include(rs => rs.Servicio).ToList();

            string blkReservas = reservasActivas.Any()
                ? string.Join("\n", reservasActivas.Select(r =>
                    $"  - Reserva #{r.id_reserva}: {r.Habitacion?.tipo_habitacion} ({r.fecha_ini_reserva:dd/MM/yyyy} a {r.fecha_fin_reserva:dd/MM/yyyy}) [{r.estado_reserva}]"))
                : "  - Sin reservas activas";

            string blkHistorial = historialReciente.Any()
                ? string.Join("\n", historialReciente.Select(r =>
                    $"  - {r.Habitacion?.tipo_habitacion} ({r.estado_reserva}, {r.fecha_ini_reserva:dd/MM/yyyy} a {r.fecha_fin_reserva:dd/MM/yyyy})"))
                : "  - Sin historial reciente";

            string blkFacturas = facturasPend.Any()
                ? string.Join("\n", facturasPend.Select(f =>
                    $"  - Factura #{f.id_factura}: ${f.total_factura:N0} COP - {f.descripcion_factura}"))
                : "  - Sin facturas pendientes";

            string blkHab = string.Join("\n", habitaciones.Select(h =>
                $"  - {h.tipo_habitacion} | ${h.precio_habitacion:N0} COP | Cap: {h.capacidad_habitacion} personas"));

            string blkSrv = string.Join("\n", servicios.Select(s =>
                $"  - {s.nombre_servicio} ({s.tipo_servicio}): ${s.coste_servicio:N0} COP"));

            string blkContratados = srvContratados.Any()
                ? string.Join("\n", srvContratados.Select(rs =>
                    $"  - {rs.Servicio?.nombre_servicio} x{rs.cantidad}"))
                : "  - Ninguno";

            return $@"DATOS DEL CLIENTE:
  Nombre: {usuario.nombre_usuario} {usuario.apellido_usuario}
  ID: {usuario.tipo_id_usuario ?? "CC"} {usuario.numero_id_usuario}

RESERVAS ACTIVAS:
{blkReservas}

SERVICIOS CONTRATADOS:
{blkContratados}

HISTORIAL:
{blkHistorial}

FACTURAS PENDIENTES:
{blkFacturas}

HABITACIONES DISPONIBLES:
{blkHab}

SERVICIOS:
{blkSrv}

POPULARES: {string.Join(", ", nombresPop)}";
        }
    }
}
