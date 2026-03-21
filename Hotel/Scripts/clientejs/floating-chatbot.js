document.addEventListener('DOMContentLoaded', function () {
    var chatFab = document.getElementById('fcb-chat-fab');
    var chatPanel = document.getElementById('fcb-chat-panel');
    var chatClose = document.getElementById('fcb-chat-close');
    var chatInput = document.getElementById('fcb-chat-input');
    var chatSend = document.getElementById('fcb-chat-send');
    var chatMessages = document.getElementById('fcb-chat-messages');
    var typingIndicator = null;
    var idConversacionActual = null;
    var panelAbierto = false;

    cargarConversacion();

    async function cargarConversacion() {
        try {
            var resp = await fetch('/api/chatbot/historial');
            var data = await resp.json();
            if (data.success && data.conversaciones && data.conversaciones.length > 0) {
                idConversacionActual = data.conversaciones[0].id;
            }
        } catch (e) { }
    }

    function abrirPanel() {
        chatPanel.classList.add('show');
        chatFab.style.display = 'none';
        panelAbierto = true;
    }

    function cerrarPanel() {
        chatPanel.classList.remove('show');
        chatFab.style.display = 'flex';
        panelAbierto = false;
    }

    if (chatFab) chatFab.addEventListener('click', abrirPanel);
    if (chatClose) chatClose.addEventListener('click', cerrarPanel);

    async function sendMessage() {
        var message = chatInput.value.trim();
        if (!message) return;

        chatInput.value = '';
        chatInput.disabled = true;
        chatSend.disabled = true;

        agregarMensaje('user', message);
        mostrarTyping();

        try {
            var body = { mensaje: message };
            if (idConversacionActual) body.idConversacion = idConversacionActual;

            var resp = await fetch('/api/chatbot/enviar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            var data = await resp.json();
            ocultarTyping();

            if (data.success) {
                if (data.idConversacion && !idConversacionActual) {
                    idConversacionActual = data.idConversacion;
                }
                agregarMensaje('bot', data.respuesta);
            } else {
                agregarMensaje('bot', 'Lo siento, tube un problema. (' + (data.error || '') + ')');
            }
        } catch (e) {
            ocultarTyping();
            agregarMensaje('bot', 'Error de conexion.');
        }

        chatInput.disabled = false;
        chatSend.disabled = false;
        chatInput.focus();
    }

    function agregarMensaje(rol, texto) {
        var div = document.createElement('div');
        div.className = 'fcb-msg ' + rol;
        div.innerHTML = '<div class="fcb-msg-text">' + escapeHtml(texto) + '</div>';
        chatMessages.appendChild(div);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function mostrarTyping() {
        if (typingIndicator) return;
        typingIndicator = document.createElement('div');
        typingIndicator.className = 'fcb-msg bot typing';
        typingIndicator.innerHTML = '<div class="fcb-msg-text"><span class="fcb-dot"></span><span class="fcb-dot"></span><span class="fcb-dot"></span></div>';
        chatMessages.appendChild(typingIndicator);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function ocultarTyping() {
        if (typingIndicator) {
            typingIndicator.remove();
            typingIndicator = null;
        }
    }

    function escapeHtml(texto) {
        if (!texto) return '';
        var div = document.createElement('div');
        div.textContent = texto;
        return div.innerHTML;
    }

    if (chatSend) chatSend.addEventListener('click', sendMessage);
    if (chatInput) {
        chatInput.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') sendMessage();
        });
    }
});
