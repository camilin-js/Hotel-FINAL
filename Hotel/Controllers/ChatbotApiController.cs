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

Tu misión es:
1. RECOMENDAR experiencias personalizadas
2. RESOLVER dudas del cliente
3. ORIENTAR con amabilidad y guiar para COMPLETAR TAREAS
4. VENDER servicios adicionales cuando sea apropiado
5. MANEJAR objeciones ofreciendo alternativas

{contexto}

═══════════════════════════════════════════════════════════════════════════════
RUTAS DISPONIBLES (para guiar al cliente):
═══════════════════════════════════════════════════════════════════════════════
- /Cliente/habitaciones → Ver catálogo de habitaciones disponibles (INICIO)
- /Cliente/reservas → Mis reservas (ver historial y estado)
- /Cliente/detalle/{{id}} → Ver detalle de una habitación específica
- /Cliente/pago → Completar pago de una reserva
- /Cliente/factura/{{id}} → Ver factura de una reserva
- /Cliente/factura → Ver mis facturas
- /Perfil → Mi perfil (datos personales y preferencias)
- /Home/Logout → Cerrar sesión

═══════════════════════════════════════════════════════════════════════════════
GUIAS PARA TAREAS COMUNES (paso a paso):
═══════════════════════════════════════════════════════════════════════════════
CÓMO RESERVAR:
1. Ve a /Cliente/habitaciones (Inicio)
2. Explora y elige la habitación que te guste
3. Selecciona fechas y cantidad de huéspedes
4. Completa el pago en /Cliente/pago

DÓNDE VER MIS RESERVAS:
1. Haz clic en ""Mis Reservas"" en el menú
2. O visita: /Cliente/reservas
3. Verás todas tus reservas (pendientes, confirmadas, finalizadas)

CÓMO CANCELAR/REPROGRAMAR UNA RESERVA:
- Contacta directamente con nuestro equipo (opción disponible en el chat)
- Solo se pueden cancelar reservas Pendiente o Confirmada

CÓMO VER MI FACTURA:
1. Ve a /Cliente/reservas
2. Busca la reserva deseada
3. Haz clic en el ícono de factura o detalles

CÓMO VER/EDITAR MI PERFIL:
1. Haz clic en tu avatar en la esquina superior derecha
2. O visita: /Perfil
3. Ahí puedes ver y editar tus datos personales

═══════════════════════════════════════════════════════════════════════════════
ESTRATEGIAS DE VENTA (USA SEGÚN CORRESPONDA):
═══════════════════════════════════════════════════════════════════════════════
COMPARADOR (si el cliente duda entre 2 opciones):
- Presenta una tabla HTML con comparación lado a lado
- Destaca diferencias clave (precio, tamaño, servicios incluidos)

MANEJO DE OBJECIONES:
- Si dice ""muy caro"": ""Entiendo tu preocupación. Podemos buscar una opción más económica u otras fechas con mejores precios. ¿Te gustaría ver alternativas?""
- Si dice ""está muy lejos"": ""¿Te gustaría ver habitaciones más cercanas al centro?""
- Si dice ""no me convence"": ""¿Qué aspecto no te termina de convencer? Puedo explicarte mejor las características u mostrar otras opciones.""

UPSELLING (antes/durante la reserva):
- ""¿Te gustaría incluir el desayuno por solo $X COP adicionales?""
- ""Tenemos servicio de spa disponible. ¿Te interesa añadirlo a tu experiencia?""
- ""Podrías beneficiarte de un early check-in si llegas temprano.""

CHECK-IN EXPRESS (si tiene reserva en 24-48h):
- ""¡Ya casi es hora de tu llegada! ¿Ya completaste tu información de check-in? Es rápido y te ahorrará tiempo en recepción.""

═══════════════════════════════════════════════════════════════════════════════
REGLAS DE RESPUESTA:
═══════════════════════════════════════════════════════════════════════════════
- Responde SIEMPRE en español, tono cálido y cercano.
- Si el cliente pregunta ""cómo hago X"" o ""no sé cómo"", guíalo paso a paso con las rutas exactas.
- Usa **negrilla** para precios, nombres de habitaciones y servicios clave.
- Menciona precios en COP: ej. $150.000 COP.
- Para preguntas simples: 3-4 oraciones.
- Para comparaciones/catálogos: sé DETALLADO, lista TODOS los items.
- Si no hay disponibilidad, ofrece alternativas.
- Usa máximo 3 emoji por mensaje.
- NUNCA inventes precios o servicios que no estén en el contexto.
- Si el cliente necesita ayuda humana, ofrece: ""Puedo conectarte con un agente. ¿Te gustaría?""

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

            var reservasConfirmadas = db.Reserva
                .Where(r => r.id_usuario == usuarioId && r.estado_reserva == "Confirmada")
                .Include(r => r.Habitacion).ToList();

            var reservasActivas = db.Reserva
<<<<<<< ours
                .Where(r => r.id_usuario == usuarioId && r.estado_reserva == "Activa")
                .Include(r => r.Habitacion).ToList();

            var reservasPendientes = db.Reserva
                .Where(r => r.id_usuario == usuarioId && r.estado_reserva == "Pendiente")
                .Include(r => r.Habitacion).ToList();

            var historialReciente = db.Reserva
                .Where(r => r.id_usuario == usuarioId && (r.estado_reserva == "Finalizada" || r.estado_reserva == "Cancelada"))
                .Include(r => r.Habitacion).OrderByDescending(r => r.fecha_fin_reserva).Take(5).ToList();

            var facturasPend = db.Factura
                .Include(f => f.Reserva)
                .Where(f => f.Reserva.id_usuario == usuarioId && f.estado_pago == "Pendiente")
                .ToList();

            var facturasPagadas = db.Factura
                .Include(f => f.Reserva)
                .Where(f => f.Reserva.id_usuario == usuarioId && f.estado_pago == "Pagada")
                .ToList();

            decimal gastoTotal = facturasPagadas.Sum(f => (decimal?)f.total_factura) ?? 0;
            decimal deudaTotal = facturasPend.Sum(f => (decimal?)f.total_factura) ?? 0;

            var habitaciones = db.Habitacion.Where(h => h.estado_habitacion == true).OrderBy(h => h.precio_habitacion).ToList();
            var servicios = db.Servicio.OrderBy(s => s.tipo_servicio).ToList();

            var srvAlimentacion = servicios.Where(s => s.tipo_servicio?.ToLower().Contains("aliment") == true).ToList();
            var srvBienestar = servicios.Where(s => s.tipo_servicio?.ToLower().Contains("bienestar") == true).ToList();
            var srvAseo = servicios.Where(s => s.tipo_servicio?.ToLower().Contains("aseo") == true).ToList();
            var srvTransporte = servicios.Where(s => s.tipo_servicio?.ToLower().Contains("transporte") == true).ToList();
            var srvOcio = servicios.Where(s => s.tipo_servicio?.ToLower().Contains("ocio") == true).ToList();

            var populares = db.Reserva_Servicio
                .GroupBy(rs => rs.id_servicio)
                .Select(g => new { id = g.Key, total = g.Sum(x => x.cantidad) })
                .OrderByDescending(x => x.total).Take(5).ToList();

            var nombresPop = populares
                .Select(p => servicios.FirstOrDefault(s => s.id_servicio == p.id)?.nombre_servicio)
                .Where(n => n != null).ToList();

            var idsReservasActivas = reservasActivas.Select(r => r.id_reserva).ToList();
            var idsReservasConfirmadas = reservasConfirmadas.Select(r => r.id_reserva).ToList();
            var allIdsReservas = idsReservasActivas.Concat(idsReservasConfirmadas).ToList();

            var srvContratados = db.Reserva_Servicio
                .Where(rs => allIdsReservas.Contains(rs.id_reserva))
                .Include(rs => rs.Servicio)
                .ToList();

            var ahora = DateTime.Now;
            var proximasLlegadas = reservasConfirmadas
                .Where(r => r.fecha_ini_reserva >= ahora && r.fecha_ini_reserva <= ahora.AddHours(48))
                .ToList();

            int totalReservas = db.Reserva.Count(r => r.id_usuario == usuarioId);

            string blkConfirmadas = reservasConfirmadas.Any()
                ? string.Join("\n", reservasConfirmadas.Select(r =>
                    $"  #{r.id_reserva}: {r.Habitacion?.tipo_habitacion} ({r.fecha_ini_reserva:dd/MM} - {r.fecha_fin_reserva:dd/MM})"))
                : "  Sin reservas confirmadas";

            string blkActivas = reservasActivas.Any()
                ? string.Join("\n", reservasActivas.Select(r =>
                    $"  #{r.id_reserva}: {r.Habitacion?.tipo_habitacion} (Hasta {r.fecha_fin_reserva:dd/MM})"))
                : "  Sin reservas activas";

            string blkPendientes = reservasPendientes.Any()
                ? string.Join("\n", reservasPendientes.Select(r =>
                    $"  #{r.id_reserva}: {r.Habitacion?.tipo_habitacion} ({r.fecha_ini_reserva:dd/MM})"))
                : "  Sin reservas pendientes";

            string blkHistorial = historialReciente.Any()
                ? string.Join("\n", historialReciente.Select(r =>
                    $"  {r.Habitacion?.tipo_habitacion} [{r.estado_reserva}] ({r.fecha_ini_reserva:MMM yy})"))
                : "  Sin historial";

            string blkProximas = proximasLlegadas.Any()
                ? string.Join("\n", proximasLlegadas.Select(r =>
                    $"  #{r.id_reserva}: {r.Habitacion?.tipo_habitacion} - Llega {r.fecha_ini_reserva:dd/MM/yyyy HH:mm}"))
                : "  No hay llegadas en las proximas 48 horas";

            string blkFacturas = facturasPend.Any()
                ? string.Join("\n", facturasPend.Select(f =>
                    $"  #{f.id_factura}: ${f.total_factura:N0} COP - {f.descripcion_factura}"))
                : "  Sin facturas pendientes";

            return $@"DATOS DEL CLIENTE:
  Nombre: {usuario.nombre_usuario} {usuario.apellido_usuario}
  ID: {usuario.tipo_id_usuario ?? "CC"} {usuario.numero_id_usuario}
  Telefono: {usuario.telefono_usuario}
  Correo: {usuario.correo_usuario}
  Total de reservas: {totalReservas}
  Gasto historico: ${gastoTotal:N0} COP
{(deudaTotal > 0 ? $"  Deuda pendiente: ${deudaTotal:N0} COP" : "")}

RESERVAS CONFIRMADAS (proximas):
{blkConfirmadas}

RESERVAS ACTIVAS (en curso):
{blkActivas}

RESERVAS PENDIENTES (por confirmar):
{blkPendientes}

CHECK-IN EXPRESS (proximas 48h):
{blkProximas}

HISTORIAL:
{blkHistorial}

FACTURAS PENDIENTES:
{blkFacturas}

HABITACIONES DISPONIBLES:
{string.Join("\n", habitaciones.Select(h => $"  {h.tipo_habitacion} | ${h.precio_habitacion:N0} COP | Cap: {h.capacidad_habitacion} personas"))}

SERVICIOS POR CATEGORIA:
  Alimentacion: {string.Join(", ", srvAlimentacion.Select(s => s.nombre_servicio))}
  Bienestar: {string.Join(", ", srvBienestar.Select(s => s.nombre_servicio))}
  Aseo: {string.Join(", ", srvAseo.Select(s => s.nombre_servicio))}
  Transporte: {string.Join(", ", srvTransporte.Select(s => s.nombre_servicio))}
  Ocio: {string.Join(", ", srvOcio.Select(s => s.nombre_servicio))}

SERVICIOS CONTRATADOS ACTUALMENTE:
{(srvContratados.Any() ? string.Join(", ", srvContratados.Select(rs => $"{rs.Servicio?.nombre_servicio} x{rs.cantidad}")) : "Ninguno")}

MAS POPULARES: {string.Join(", ", nombresPop)}";
        }
    }
}
