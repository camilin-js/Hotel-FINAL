document.addEventListener('DOMContentLoaded', function () {
    if (typeof lucide !== 'undefined') lucide.createIcons();

    // ─── Referencias DOM ─────────────────────────────────────────────────────────
    var chatInput = document.getElementById('chat-input');
    var chatSend = document.getElementById('chat-send');
    var chatMessages = document.getElementById('chat-messages');
    var conversationsList = document.getElementById('conversations-list');
    var btnNuevaChat = document.getElementById('btn-nueva-chat');

    var typingIndicator = null;
    var idConversacionActual = null;
    var estaEsperandoRespuesta = false;

    // ── Leer el ID de usuario del atributo data del wrapper ──────────────────────
    var wrapper = document.querySelector('.chatbot-wrapper');
    var usuarioId = wrapper ? wrapper.getAttribute('data-usuario-id') : null;

    // DEBUG: verificar que el ID llegó correctamente
    console.log('[Chatbot] usuarioId leído del DOM:', usuarioId);

    if (!usuarioId || usuarioId === '0' || usuarioId === '') {
        console.error('[Chatbot] ERROR: usuarioId es inválido. La sesión puede haber expirado.');
        conversationsList.innerHTML = '<p class="sidebar-empty" style="color:#f87171;">Sesión no válida.<br>Por favor recarga la página.</p>';
        return; // No continuar si no hay usuario
    }

    function getHeaders() {
        return {
            'Content-Type': 'application/json',
            'X-Usuario-Id': usuarioId
        };
    }

    // ════════════════════════════════════════════════════════════════════════════
    // INICIO
    // ════════════════════════════════════════════════════════════════════════════
    iniciar();

    async function iniciar() {
        var conversaciones = await cargarSidebar();

        if (conversaciones && conversaciones.length > 0) {
            idConversacionActual = conversaciones[0].id;
            marcarActiva(idConversacionActual);
            await cargarMensajesConversacion(idConversacionActual);
        } else {
            await crearNuevaConversacionSilenciosa(false);
        }
    }

    // ════════════════════════════════════════════════════════════════════════════
    // SIDEBAR
    // ════════════════════════════════════════════════════════════════════════════
    async function cargarSidebar() {
        try {
            console.log('[Chatbot] Cargando sidebar con header X-Usuario-Id:', usuarioId);

            var resp = await fetch('/ChatbotApi/Historial', { 
                headers: getHeaders(),
                credentials: 'include'
            });

            console.log('[Chatbot] Respuesta HTTP historial:', resp.status, resp.statusText);

            if (!resp.ok) {
                var txt = await resp.text();
                console.error('[Chatbot] Error HTTP:', resp.status, txt.substring(0, 300));
                conversationsList.innerHTML = '<p class="sidebar-empty">Error ' + resp.status + ': ' + (txt.includes('<!DOCTYPE') ? 'Sesion expirada. <a href="/Home/Login">Recargar</a>' : txt.substring(0, 100)) + '</p>';
                return [];
            }

            var responseText = await resp.text();
            console.log('[Chatbot] Respuesta texto (primeros 200 chars):', responseText.substring(0, 200));

            if (responseText.startsWith('<')) {
                console.error('[Chatbot] La API devolvio HTML en vez de JSON.');
                conversationsList.innerHTML = '<p class="sidebar-empty">Sesion expirada. <a href="/Home/Login">Iniciar sesion</a></p>';
                return [];
            }

            var data = JSON.parse(responseText);
            console.log('[Chatbot] Data recibida:', data);

            conversationsList.innerHTML = '';

            if (!data.success) {
                console.warn('[Chatbot] API devolvió success=false:', data.error);
                conversationsList.innerHTML = '<p class="sidebar-empty">' + (data.error || 'Sin acceso') + '</p>';
                return [];
            }

            if (!data.conversaciones || data.conversaciones.length === 0) {
                conversationsList.innerHTML = '<p class="sidebar-empty">Sin conversaciones</p>';
                return [];
            }

            console.log('[Chatbot] Conversaciones encontradas:', data.conversaciones.length);

            data.conversaciones.forEach(function (conv) {
                conversationsList.appendChild(crearItemConversacion(conv));
            });

            if (idConversacionActual) {
                marcarActiva(idConversacionActual);
            }

            return data.conversaciones;

        } catch (e) {
            console.error('[Chatbot] Excepción en cargarSidebar:', e);
            conversationsList.innerHTML = '<p class="sidebar-empty">Error de conexión</p>';
            return [];
        }
    }

    function marcarActiva(id) {
        document.querySelectorAll('.conv-item').forEach(function (el) {
            el.classList.toggle('active', parseInt(el.dataset.id) === parseInt(id));
        });
    }

    function crearItemConversacion(conv) {
        var div = document.createElement('div');
        div.className = 'conv-item';
        div.dataset.id = conv.id;

        var icon = document.createElement('span');
        icon.className = 'conv-icon';
        icon.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';

        var info = document.createElement('div');
        info.className = 'conv-info';

        var preview = document.createElement('div');
        preview.className = 'conv-preview';
        preview.textContent = (conv.titulo && conv.titulo !== 'Nueva Conversacion')
            ? conv.titulo
            : 'Nueva conversación';

        var fecha = document.createElement('div');
        fecha.className = 'conv-fecha';
        fecha.textContent = formatearFechaRelativa(conv.fecha);

        info.appendChild(preview);
        info.appendChild(fecha);

        var deleteBtn = document.createElement('button');
        deleteBtn.className = 'conv-delete';
        deleteBtn.title = 'Eliminar conversación';
        deleteBtn.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

        deleteBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            eliminarConversacion(conv.id, div);
        });

        div.appendChild(icon);
        div.appendChild(info);
        div.appendChild(deleteBtn);

        div.addEventListener('click', function () {
            if (estaEsperandoRespuesta) return;
            seleccionarConversacion(conv.id);
        });

        return div;
    }

    // ════════════════════════════════════════════════════════════════════════════
    // SELECCIONAR CONVERSACIÓN
    // ════════════════════════════════════════════════════════════════════════════
    async function seleccionarConversacion(id) {
        if (idConversacionActual === parseInt(id)) return;

        idConversacionActual = parseInt(id);
        marcarActiva(idConversacionActual);
        await cargarMensajesConversacion(idConversacionActual);
    }

    async function cargarMensajesConversacion(idConv) {
        chatMessages.innerHTML = '';

        try {
            var resp = await fetch('/ChatbotApi/Historial?idConversacion=' + idConv, {
                headers: getHeaders(),
                credentials: 'include'
            });
            var data = await resp.json();

            if (!data.success) {
                mostrarPantallaVacia();
                return;
            }

            if (!data.mensajes || data.mensajes.length === 0) {
                mostrarPantallaVacia();
                return;
            }

            data.mensajes.forEach(function (m) {
                agregarMensajeAlDOM(m.rol, m.mensaje, m.fecha);
            });
            scrollAbajo();

        } catch (e) {
            console.error('[Chatbot] Error cargando mensajes:', e);
        }
    }
    // ════════════════════════════════════════════════════════════════════════════
    // PANTALLA VACÍA (bienvenida estilo GPT con Avatar)
    // ════════════════════════════════════════════════════════════════════════════
    function mostrarPantallaVacia() {
        // Obtenemos las iniciales y el nombre real desde el DOM (Navbar/Perfil)
        var iniciales = document.querySelector('.avatar-initials')?.innerText || "U";
        var nombreCompleto = document.querySelector('.perfil-name')?.innerText || "Usuario";
        var primerNombre = nombreCompleto.split(' ')[0];

        chatMessages.innerHTML = '';
        var welcome = document.createElement('div');
        welcome.className = 'chat-welcome';

        welcome.innerHTML = `
            <div class="welcome-avatar-container" style="margin-bottom: 20px; display: flex; justify-content: center;">
                <div class="avatar-lg" style="width: 64px; height: 64px; font-size: 1.6rem; display: flex; align-items: center; justify-content: center; background: #0B5FA5; color: white; border-radius: 50%; font-weight: 600; box-shadow: 0 4px 15px rgba(11, 95, 165, 0.2);">
                    ${iniciales}
                </div>
            </div>

            <h2 class="welcome-title">¡Hola, ${primerNombre}!</h2>
            <p class="welcome-subtitle">¿En qué puedo ayudarte hoy?<br>Soy Aris, tu asistente de HotelApp.</p>
            
            <div class="welcome-suggestions">
                <button class="suggestion-chip" data-msg="¿Qué habitaciones tienen disponibles y cuáles son sus precios?">🛏️ Ver habitaciones y precios</button>
                <button class="suggestion-chip" data-msg="¿Qué servicios adicionales ofrecen?">✨ Servicios disponibles</button>
                <button class="suggestion-chip" data-msg="¿Cuáles son los servicios más populares?">⭐ Los más populares</button>
                <button class="suggestion-chip" data-msg="¿Tengo alguna factura pendiente de pago?">📄 Mis facturas pendientes</button>
            </div>`;

        chatMessages.appendChild(welcome);

        // ─── CRÍTICO: Re-renderizar iconos de Lucide para que aparezca el bot-message-square ───
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }

        // Re-inicializar clics en sugerencias
        welcome.querySelectorAll('.suggestion-chip').forEach(function (btn) {
            btn.addEventListener('click', function () {
                chatInput.value = btn.dataset.msg;
                if (typeof sendMessage === 'function') sendMessage();
            });
        });
    }

    // ════════════════════════════════════════════════════════════════════════════
    // NUEVA CONVERSACIÓN
    // ════════════════════════════════════════════════════════════════════════════
    btnNuevaChat.addEventListener('click', async function () {
        if (estaEsperandoRespuesta) return;
        await crearNuevaConversacionSilenciosa(true);
    });

    async function crearNuevaConversacionSilenciosa(limpiarVacia) {
        try {
            var body = {};
            if (limpiarVacia && idConversacionActual) {
                body.previousConversationId = idConversacionActual;
            }

            var resp = await fetch('/ChatbotApi/Nueva', {
                method: 'POST',
                headers: getHeaders(),
                credentials: 'include',
                body: JSON.stringify(body)
            });
            var data = await resp.json();

            if (data.success) {
                idConversacionActual = data.idConversacion;
                await cargarSidebar();
                marcarActiva(idConversacionActual);
                mostrarPantallaVacia();
                chatInput.focus();
            }
        } catch (e) {
            console.error('[Chatbot] Error creando conversación:', e);
        }
    }
    // ════════════════════════════════════════════════════════════════════════════
    // ELIMINAR CONVERSACIÓN
    // ════════════════════════════════════════════════════════════════════════════
    async function eliminarConversacion(idConv, element) {
        const resultado = await Swal.fire({
            title: '¿Eliminar conversación?',
            text: 'Esta acción no se puede deshacer.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444', // Rojo usado en .conv-delete:hover
            cancelButtonColor: '#6b7280',  // Gris neutro de la paleta
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            background: '#ffffff',
            color: '#111827',
            customClass: {
                popup: 'swal2-custom-font' // Opcional: para que herede la fuente 'Inter'
            }
        });

        if (!resultado.isConfirmed) return;

        try {
            var resp = await fetch('/ChatbotApi/Eliminar?idConversacion=' + idConv, {
                method: 'DELETE',
                headers: getHeaders(),
                credentials: 'include'
            });
            var data = await resp.json();

            if (!data.success) return;

            element.remove();

            if (idConversacionActual === parseInt(idConv)) {
                var siguiente = conversationsList.querySelector('.conv-item');
                if (siguiente) {
                    var nextId = parseInt(siguiente.dataset.id);
                    idConversacionActual = nextId;
                    marcarActiva(nextId);
                    await cargarMensajesConversacion(nextId);
                } else {
                    idConversacionActual = null;
                    await crearNuevaConversacionSilenciosa(false);
                }
            }

            if (!conversationsList.querySelector('.conv-item')) {
                conversationsList.innerHTML = '<p class="sidebar-empty">Sin conversaciones</p>';
            }

        } catch (e) {
            console.error('[Chatbot] Error eliminando conversación:', e);
        }
    }

    // ════════════════════════════════════════════════════════════════════════════
    // ENVÍO DE MENSAJES
    // ════════════════════════════════════════════════════════════════════════════
    async function sendMessage() {
        var message = chatInput.value.trim();
        if (!message || estaEsperandoRespuesta) return;

        message = message.substring(0, 5000).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
        chatInput.value = '';

        var welcome = chatMessages.querySelector('.chat-welcome');
        if (welcome) welcome.remove();

        setEsperandoRespuesta(true);
        agregarMensajeAlDOM('user', message);
        mostrarTyping();

        try {
            var body = { mensaje: message };
            if (idConversacionActual) body.idConversacion = idConversacionActual;

            var resp = await fetch('/ChatbotApi/Enviar', {
                method: 'POST',
                headers: getHeaders(),
                credentials: 'include',
                body: JSON.stringify(body)
            });
            var data = await resp.json();

            ocultarTyping();

            if (data.success) {
                idConversacionActual = data.idConversacion;
                agregarMensajeAlDOM('bot', data.respuesta);
                await cargarSidebar();
                marcarActiva(idConversacionActual);
            } else {
                agregarMensajeAlDOM('bot', '⚠️ ' + (data.error || 'Error desconocido.'));
            }

        } catch (e) {
            ocultarTyping();
            agregarMensajeAlDOM('bot', 'Error de conexión. Verifica tu internet e intenta de nuevo.');
        }

        setEsperandoRespuesta(false);
        chatInput.focus();
    }

    function setEsperandoRespuesta(estado) {
        estaEsperandoRespuesta = estado;
        chatInput.disabled = estado;
        chatSend.disabled = estado;
        chatSend.textContent = estado ? '...' : 'Enviar';
    }

    // ════════════════════════════════════════════════════════════════════════════
    // RENDERIZADO DE MENSAJES
    // ════════════════════════════════════════════════════════════════════════════
    function agregarMensajeAlDOM(rol, texto, fechaISO) {
        var wrapper = document.createElement('div');
        wrapper.className = 'msg-wrapper ' + rol;

        if (rol === 'bot') {
            var avatar = document.createElement('div');
            avatar.className = 'msg-avatar bot-avatar';
            avatar.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M9 11V7a3 3 0 0 1 6 0v4"/><circle cx="12" cy="5" r="1" fill="currentColor"/></svg>';
            wrapper.appendChild(avatar);
        }

        var bubble = document.createElement('div');
        bubble.className = 'msg-bubble';

        var content = document.createElement('div');
        content.className = 'msg-content';

        if (rol === 'bot') {
            content.innerHTML = texto || '';
        } else {
            content.textContent = texto || '';
        }

        var time = document.createElement('span');
        time.className = 'msg-time';
        time.textContent = fechaISO ? formatearHora(fechaISO) : horaActual();

        bubble.appendChild(content);
        bubble.appendChild(time);
        wrapper.appendChild(bubble);
        chatMessages.appendChild(wrapper);
        scrollAbajo();
        return wrapper;
    }

    // ════════════════════════════════════════════════════════════════════════════
    // TYPING INDICATOR
    // ════════════════════════════════════════════════════════════════════════════
    function mostrarTyping() {
        if (typingIndicator) return;
        typingIndicator = document.createElement('div');
        typingIndicator.className = 'msg-wrapper bot';
        typingIndicator.innerHTML = `
            <div class="msg-avatar bot-avatar">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="11" width="18" height="10" rx="2"/>
                    <path d="M9 11V7a3 3 0 0 1 6 0v4"/>
                    <circle cx="12" cy="5" r="1" fill="currentColor"/>
                </svg>
            </div>
            <div class="msg-bubble">
                <div class="typing-dots">
                    <span class="dot"></span><span class="dot"></span><span class="dot"></span>
                </div>
            </div>`;
        chatMessages.appendChild(typingIndicator);
        scrollAbajo();
    }

    function ocultarTyping() {
        if (typingIndicator) { typingIndicator.remove(); typingIndicator = null; }
    }

    // ════════════════════════════════════════════════════════════════════════════
    // UTILIDADES
    // ════════════════════════════════════════════════════════════════════════════
    function scrollAbajo() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function horaActual() {
        return new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
    }

    function formatearHora(fechaISO) {
        if (!fechaISO) return '';
        return new Date(fechaISO).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
    }

    function formatearFechaRelativa(fecha) {
        if (!fecha) return '';
        var d = new Date(fecha);
        var hoy = new Date();
        var ayer = new Date(hoy);
        ayer.setDate(ayer.getDate() - 1);

        if (d.toDateString() === hoy.toDateString())
            return d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
        if (d.toDateString() === ayer.toDateString())
            return 'Ayer';
        return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
    }

    // ─── Eventos ─────────────────────────────────────────────────────────────────
    chatSend.addEventListener('click', sendMessage);
    chatInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) sendMessage();
    });
});