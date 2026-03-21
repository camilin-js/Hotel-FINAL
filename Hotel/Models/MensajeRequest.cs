using System;

namespace Hotel.Models
{
    public class MensajeRequest
    {
        public string mensaje { get; set; }
        public int? idConversacion { get; set; }
    }

    public class MensajeResponse
    {
        public bool success { get; set; }
        public string respuesta { get; set; }
        public int idConversacion { get; set; }
        public string error { get; set; }
    }

    public class ChatLogDto
    {
        public int id_log { get; set; }
        public string rol { get; set; }
        public string mensaje { get; set; }
        public DateTime fecha { get; set; }
    }

    public class HistorialResponse
    {
        public bool success { get; set; }
        public int idConversacion { get; set; }
        public string titulo { get; set; }
        public DateTime? fechaInicio { get; set; }
        public System.Collections.Generic.List<ChatLogDto> mensajes { get; set; }
    }

    public class NuevaConversacionResponse
    {
        public bool success { get; set; }
        public int idConversacion { get; set; }
    }

    public class NuevaConversacionRequest
    {
        public int? previousConversationId { get; set; }
    }
}
