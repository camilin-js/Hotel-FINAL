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
using System.Web.Http;
using System.Web.SessionState;

namespace Hotel.Controllers
{
    [RoutePrefix("api/chatbot")]
    public class ChatbotController : ApiController, IReadOnlySessionState
    {
        // ─── Constantes ────────────────────────────────────────────────────────────

        private const string GeminiModel = "gemini-2.5-flash";
        private const string GeminiBaseUrl = "https://generativelanguage.googleapis.com/v1beta/models";
        private const int HistorialMaxItems = 12;
        private const int TituloMaxCaracteres = 35;
        private const int GeminiTimeoutSeg = 90;
        private const int MaxOutputTokens = 1500;

        private readonly string _geminiApiKey = ConfigurationManager.AppSettings["Gemini_ApiKey"];

        // ─── Endpoints ─────────────────────────────────────────────────────────────

        [HttpPost]
        [Route("enviar")]
        public async Task<IHttpActionResult> EnviarMensaje([FromBody] MensajeRequest request)
        {
            try
            {
                int usuarioId = ObtenerUsuarioId();
                if (usuarioId <= 0)
                    return Json(RespuestaError("Usuario no autenticado"));

                if (request == null || string.IsNullOrWhiteSpace(request.mensaje))
                    return Json(RespuestaError("El mensaje no puede estar vacío"));

                using (var db = new HOTEL0Entities())
                {
                    int idConversacion = AsegurarConversacion(db, request.idConversacion, usuarioId);

                    bool esNuevaConversacion = !db.ChatLogs.Any(c => c.id_conversacion == idConversacion);

                    GuardarMensaje(db, idConversacion, "user", request.mensaje);

                    if (esNuevaConversacion)
                        ActualizarTituloConversacion(db, idConversacion, request.mensaje);

                    string contexto = ObtenerContextoUsuario(db, usuarioId);
                    string historial = ObtenerHistorialFormateado(db, idConversacion);

                    string respuestaIA = await ConsultarGemini(contexto, historial, request.mensaje);

                    GuardarMensaje(db, idConversacion, "bot", respuestaIA);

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
                LogError("EnviarMensaje", ex);
                return Json(RespuestaError("Error al procesar tu mensaje. Intenta de nuevo."));
            }
        }

        [HttpGet]
        [Route("historial")]
        public IHttpActionResult ObtenerHistorial(int? idConversacion)
        {
            try
            {
                int usuarioId = ObtenerUsuarioId();
                if (usuarioId <= 0)
                    return Json(RespuestaError("Usuario no autenticado"));

                using (var db = new HOTEL0Entities())
                {
                    if (idConversacion.HasValue)
                        return Json(ObtenerMensajesConversacion(db, idConversacion.Value, usuarioId));

                    return Json(ObtenerListaConversaciones(db, usuarioId));
                }
            }
            catch (Exception ex)
            {
                LogError("ObtenerHistorial", ex);
                return Json(RespuestaError(ex.Message));
            }
        }

        [HttpPost]
        [Route("nueva")]
        public IHttpActionResult NuevaConversacion([FromBody] NuevaConversacionRequest request)
        {
            try
            {
                int usuarioId = ObtenerUsuarioId();
                if (usuarioId <= 0)
                    return Json(RespuestaError("Usuario no autenticado"));

                using (var db = new HOTEL0Entities())
                {
                    if (request?.previousConversationId.HasValue == true)
                        LimpiarConversacionVacia(db, request.previousConversationId.Value);

                    var nueva = CrearConversacion(db, usuarioId);

                    return Json(new NuevaConversacionResponse
                    {
                        success = true,
                        idConversacion = nueva.id_conversacion
                    });
                }
            }
            catch (Exception ex)
            {
                LogError("NuevaConversacion", ex);
                return Json(RespuestaError(ex.Message));
            }
        }

        [HttpDelete]
        [Route("eliminar")]
        public IHttpActionResult EliminarConversacion(int idConversacion)
        {
            try
            {
                int usuarioId = ObtenerUsuarioId();
                if (usuarioId <= 0)
                    return Json(RespuestaError("Usuario no autenticado"));

                using (var db = new HOTEL0Entities())
                {
                    var conv = db.Conversaciones
                        .FirstOrDefault(c => c.id_conversacion == idConversacion && c.id_usuario == usuarioId);

                    if (conv == null)
                        return Json(RespuestaError("Conversación no encontrada"));

                    db.ChatLogs.RemoveRange(db.ChatLogs.Where(c => c.id_conversacion == idConversacion));
                    db.Conversaciones.Remove(conv);
                    db.SaveChanges();

                    return Json(new { success = true });
                }
            }
            catch (Exception ex)
            {
                LogError("EliminarConversacion", ex);
                return Json(RespuestaError(ex.Message));
            }
        }

        // ─── Conversación helpers ──────────────────────────────────────────────────

        private int AsegurarConversacion(HOTEL0Entities db, int? idConversacion, int usuarioId)
        {
            if (idConversacion.HasValue && idConversacion.Value > 0)
                return idConversacion.Value;

            return CrearConversacion(db, usuarioId).id_conversacion;
        }

        private Conversaciones CrearConversacion(HOTEL0Entities db, int usuarioId)
        {
            var conv = new Conversaciones
            {
                id_usuario = usuarioId,
                titulo = "Nueva Conversacion",
                fecha_inicio = DateTime.Now
            };
            db.Conversaciones.Add(conv);
            db.SaveChanges();
            return conv;
        }

        private void GuardarMensaje(HOTEL0Entities db, int idConversacion, string rol, string mensaje)
        {
            db.ChatLogs.Add(new ChatLogs
            {
                id_conversacion = idConversacion,
                rol = rol,
                mensaje = mensaje,
                fecha = DateTime.Now
            });
            db.SaveChanges();
        }

        private void ActualizarTituloConversacion(HOTEL0Entities db, int idConversacion, string primerMensaje)
        {
            var conv = db.Conversaciones.Find(idConversacion);
            if (conv == null || conv.titulo != "Nueva Conversacion") return;

            conv.titulo = primerMensaje.Length > TituloMaxCaracteres
                ? primerMensaje.Substring(0, TituloMaxCaracteres) + "..."
                : primerMensaje;

            db.SaveChanges();
        }

        private void LimpiarConversacionVacia(HOTEL0Entities db, int idConversacion)
        {
            var conv = db.Conversaciones.Find(idConversacion);
            if (conv == null) return;

            bool sinMensajes = !db.ChatLogs.Any(c => c.id_conversacion == idConversacion);
            if (!sinMensajes) return;

            db.Conversaciones.Remove(conv);
            db.SaveChanges();
        }

        private string ObtenerHistorialFormateado(HOTEL0Entities db, int idConversacion)
        {
            var mensajes = db.ChatLogs
                .Where(c => c.id_conversacion == idConversacion)
                .OrderByDescending(c => c.fecha)
                .Take(HistorialMaxItems)
                .ToList()
                .OrderBy(c => c.fecha);

            return string.Join("\n", mensajes.Select(c =>
                $"{(c.rol == "user" ? "Cliente" : "Aris")}: {c.mensaje}"));
        }

        private object ObtenerMensajesConversacion(HOTEL0Entities db, int idConversacion, int usuarioId)
        {
            var conv = db.Conversaciones
                .FirstOrDefault(c => c.id_conversacion == idConversacion && c.id_usuario == usuarioId);

            if (conv == null)
                return RespuestaError("Conversación no encontrada");

            var mensajes = db.ChatLogs
                .Where(c => c.id_conversacion == idConversacion)
                .OrderBy(c => c.fecha)
                .Select(c => new ChatLogDto
                {
                    id_log = c.id_log,
                    rol = c.rol,
                    mensaje = c.mensaje,
                    fecha = c.fecha
                })
                .ToList();

            return new HistorialResponse
            {
                success = true,
                idConversacion = conv.id_conversacion,
                titulo = conv.titulo,
                fechaInicio = conv.fecha_inicio,
                mensajes = mensajes
            };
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

        // ─── Gemini API ────────────────────────────────────────────────────────────

        private async Task<string> ConsultarGemini(string contexto, string historial, string mensajeUsuario)
        {
            using (var client = new HttpClient())
            {
                client.Timeout = TimeSpan.FromSeconds(GeminiTimeoutSeg);
                client.DefaultRequestHeaders.TryAddWithoutValidation("X-goog-api-key", _geminiApiKey);

                string prompt = ConstruirPrompt(contexto, historial, mensajeUsuario);
                var payload = ConstruirPayloadGemini(prompt);
                var content = new StringContent(JsonConvert.SerializeObject(payload), Encoding.UTF8, "application/json");
                string endpoint = $"{GeminiBaseUrl}/{GeminiModel}:generateContent";

                var response = await client.PostAsync(endpoint, content);
                string jsonResp = await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                    return "⚠️ No pude obtener respuesta en este momento. Intenta de nuevo en unos segundos.";

                return ParsearRespuestaGemini(jsonResp);
            }
        }

        private string ConstruirPrompt(string contexto, string historial, string mensajeUsuario)
        {
            return $@"Eres Aris, el asistente virtual de Hotelapp — un hotel de lujo en Colombia.

Tu misión es RECOMENDAR experiencias personalizadas, resolver dudas y orientar al cliente con amabilidad y profesionalismo.

{contexto}

═══════════════════════════════════════
REGLAS DE RESPUESTA:
═══════════════════════════════════════
- Responde siempre en español, con tono cálido y cercano.
- Usa **negrilla** para resaltar nombres de habitaciones, precios y servicios clave.
- Menciona precios en COP con formato legible: ej. $150.000 COP.
- Para preguntas simples: 3-4 oraciones claras.
- Para comparaciones o catálogos: sé DETALLADO y COMPLETO, lista TODOS los ítems relevantes.
- Cuando el cliente pida ver opciones o servicios: MUÉSTRALOS TODOS sin recortar.
- Si el cliente quiere reservar o pagar, indícale que puede hacerlo desde el menú principal.
- Si no hay disponibilidad, ofrece alternativas similares.
- Usa 3 emoji máximo por mensaje (solo si aporta calidez).
- NUNCA inventes precios, servicios o disponibilidad que no estén en los datos.

═══════════════════════════════════════
HISTORIAL DE LA CONVERSACIÓN:
═══════════════════════════════════════
{(string.IsNullOrWhiteSpace(historial) ? "(Sin mensajes previos)" : historial)}

═══════════════════════════════════════
Cliente: {mensajeUsuario}
HotelBot:";
        }

        private object ConstruirPayloadGemini(string prompt)
        {
            return new
            {
                contents = new[]
                {
                    new { parts = new[] { new { text = prompt } } }
                },
                generationConfig = new
                {
                    temperature = 0.65,
                    maxOutputTokens = MaxOutputTokens
                }
            };
        }

        private string ParsearRespuestaGemini(string jsonRespuesta)
        {
            try
            {
                var data = JObject.Parse(jsonRespuesta);
                string respuesta = data["candidates"]?[0]?["content"]?["parts"]?[0]?["text"]?.ToString();

                if (string.IsNullOrWhiteSpace(respuesta))
                    return "Gracias por tu mensaje. En un momento te brindo más información. 😊";

                return ConvertirMarkdownAHtml(respuesta.Trim());
            }
            catch (Exception ex)
            {
                LogError("ParsearRespuestaGemini", ex);
                return "Gracias por tu mensaje. En un momento te brindo más información. 😊";
            }
        }

        private string ConvertirMarkdownAHtml(string texto)
        {
            if (string.IsNullOrWhiteSpace(texto)) return texto;

            texto = Regex.Replace(texto, @"\*\*(.+?)\*\*", "<strong>$1</strong>", RegexOptions.Singleline);
            texto = Regex.Replace(texto, @"(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)", "<em>$1</em>", RegexOptions.Singleline);
            texto = Regex.Replace(texto, @"(?m)^- (.+)$", "<span class='bot-li'>$1</span>");
            texto = texto.Replace("\r\n", "<br/>").Replace("\n", "<br/>");

            return texto;
        }

        // ─── Contexto del usuario ──────────────────────────────────────────────────

        private string ObtenerContextoUsuario(HOTEL0Entities db, int usuarioId)
        {
            var usuario = db.Usuario.Find(usuarioId);
            if (usuario == null) return "⚠️ No se encontró información del cliente.";

            var reservasActivas = db.Reserva
                .Where(r => r.id_usuario == usuarioId &&
                            (r.estado_reserva == "Activa" || r.estado_reserva == "Confirmada"))
                .Include(r => r.Habitacion)
                .ToList();

            var historialReservas = db.Reserva
                .Where(r => r.id_usuario == usuarioId &&
                            (r.estado_reserva == "Finalizada" || r.estado_reserva == "Cancelada"))
                .Include(r => r.Habitacion)
                .OrderByDescending(r => r.fecha_fin_reserva)
                .Take(3)
                .ToList();

            var facturasPendientes = db.Factura
                .Where(f => f.Reserva.id_usuario == usuarioId && f.estado_pago == "Pendiente")
                .ToList();

            var habitaciones = db.Habitacion
                .Where(h => h.estado_habitacion == true)
                .OrderBy(h => h.precio_habitacion)
                .ToList();

            var servicios = db.Servicio.OrderBy(s => s.tipo_servicio).ToList();

            var serviciosPopulares = db.Reserva_Servicio
                .GroupBy(rs => rs.id_servicio)
                .Select(g => new { id = g.Key, total = g.Sum(x => x.cantidad) })
                .OrderByDescending(x => x.total)
                .Take(5)
                .ToList();

            var nombresPopulares = serviciosPopulares
                .Select(sp => servicios.FirstOrDefault(s => s.id_servicio == sp.id)?.nombre_servicio)
                .Where(n => n != null)
                .ToList();

            var idsReservasActivas = reservasActivas.Select(r => r.id_reserva).ToList();
            var serviciosContratados = db.Reserva_Servicio
                .Where(rs => idsReservasActivas.Contains(rs.id_reserva))
                .Include(rs => rs.Servicio)
                .ToList();

            string bloqueReservas = reservasActivas.Any()
                ? string.Join("\n", reservasActivas.Select(r =>
                    $"  • Reserva #{r.id_reserva}: {r.Habitacion?.tipo_habitacion} " +
                    $"({r.fecha_ini_reserva:dd/MM/yyyy} → {r.fecha_fin_reserva:dd/MM/yyyy}) [{r.estado_reserva}]"))
                : "  • Sin reservas activas";

            string bloqueHistorial = historialReservas.Any()
                ? string.Join("\n", historialReservas.Select(r =>
                    $"  • {r.Habitacion?.tipo_habitacion} ({r.estado_reserva}, " +
                    $"{r.fecha_ini_reserva:dd/MM/yyyy} → {r.fecha_fin_reserva:dd/MM/yyyy})"))
                : "  • Sin historial reciente";

            string bloqueFacturas = facturasPendientes.Any()
                ? string.Join("\n", facturasPendientes.Select(f =>
                    $"  • Factura #{f.id_factura}: ${f.total_factura:N0} COP — {f.descripcion_factura}"))
                : "  • Sin facturas pendientes";

            string bloqueHabitaciones = string.Join("\n", habitaciones.Select(h =>
                $"  • {h.tipo_habitacion} | ${h.precio_habitacion:N0} COP | " +
                $"Cap: {h.capacidad_habitacion} persona(s) | {h.descripcion_habitacion}"));

            var serviciosPorTipo = servicios
                .GroupBy(s => s.tipo_servicio)
                .Select(g => $"  [{g.Key}]: " +
                             string.Join(", ", g.Select(s => $"{s.nombre_servicio} (${s.coste_servicio:N0} COP)")));

            string bloqueServiciosContratados = serviciosContratados.Any()
                ? string.Join("\n", serviciosContratados.Select(rs =>
                    $"  • {rs.Servicio?.nombre_servicio} x{rs.cantidad}"))
                : "  • Ninguno aún";

            return $@"═══════════════════════════════════════
DATOS DEL CLIENTE:
═══════════════════════════════════════
  Nombre : {usuario.nombre_usuario} {usuario.apellido_usuario}
  Tipo ID: {usuario.tipo_id_usuario ?? "CC"}  |  N°: {usuario.numero_id_usuario}

RESERVAS ACTIVAS / CONFIRMADAS:
{bloqueReservas}

SERVICIOS CONTRATADOS EN RESERVAS ACTUALES:
{bloqueServiciosContratados}

HISTORIAL RECIENTE:
{bloqueHistorial}

FACTURAS PENDIENTES DE PAGO:
{bloqueFacturas}

═══════════════════════════════════════
CATÁLOGO DEL HOTEL:
═══════════════════════════════════════

HABITACIONES DISPONIBLES:
{bloqueHabitaciones}

SERVICIOS DISPONIBLES (por categoría):
{string.Join("\n", serviciosPorTipo)}

SERVICIOS MÁS POPULARES ENTRE HUÉSPEDES:
  {string.Join(", ", nombresPopulares)}";
        }

        // ─── Autenticación ─────────────────────────────────────────────────────────
        // IMPORTANTE: prueba TODAS las claves de sesión posibles que usa tu app.
        // Si tu helper SesionUsuario.ObtenerId() usa una clave diferente, agrégala aquí.

        private int ObtenerUsuarioId()
        {
            try
            {
                // 1. Header HTTP personalizado (enviado por el JS)
                if (Request.Headers.TryGetValues("X-Usuario-Id", out var headerValues))
                {
                    var valor = headerValues.FirstOrDefault();
                    if (int.TryParse(valor, out int idHeader) && idHeader > 0)
                    {
                        LogDebug("Auth", $"ID obtenido del header: {idHeader}");
                        return idHeader;
                    }
                }

                // 2. Sesión vía HttpContextWrapper (Web API en IIS)
                if (Request.Properties.TryGetValue("MS_HttpContext", out var ctxObj))
                {
                    var ctx = ctxObj as System.Web.HttpContextWrapper;
                    if (ctx?.Session != null)
                    {
                        // Intentar con TODAS las claves que puede usar tu app
                        foreach (var key in new[] { "UsuarioId", "UserId", "id_usuario", "IdUsuario", "usuario_id" })
                        {
                            if (ctx.Session[key] != null)
                            {
                                int id = Convert.ToInt32(ctx.Session[key]);
                                if (id > 0)
                                {
                                    LogDebug("Auth", $"ID obtenido de sesión wrapper ({key}): {id}");
                                    return id;
                                }
                            }
                        }
                    }
                }

                // 3. Sesión vía HttpContext.Current (fallback)
                var session = System.Web.HttpContext.Current?.Session;
                if (session != null)
                {
                    foreach (var key in new[] { "UsuarioId", "UserId", "id_usuario", "IdUsuario", "usuario_id" })
                    {
                        if (session[key] != null)
                        {
                            int id = Convert.ToInt32(session[key]);
                            if (id > 0)
                            {
                                LogDebug("Auth", $"ID obtenido de HttpContext.Current ({key}): {id}");
                                return id;
                            }
                        }
                    }
                }

                LogDebug("Auth", "No se encontró ID de usuario en ninguna fuente");
                return 0;
            }
            catch (Exception ex)
            {
                LogError("ObtenerUsuarioId", ex);
                return 0;
            }
        }

        // ─── Utilidades ────────────────────────────────────────────────────────────

        private static object RespuestaError(string mensaje) =>
            new MensajeResponse { success = false, error = mensaje };

        private static void LogError(string origen, Exception ex) =>
            System.Diagnostics.Debug.WriteLine($"[ERROR] ChatbotController.{origen}: {ex}");

        private static void LogDebug(string etiqueta, string valor) =>
            System.Diagnostics.Debug.WriteLine($"[DEBUG] ChatbotController.{etiqueta}: {valor}");
    }
}