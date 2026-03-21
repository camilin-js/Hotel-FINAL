document.addEventListener('DOMContentLoaded', function () {
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    var chatInput = document.getElementById('chat-input');
    var chatSend = document.getElementById('chat-send');
    var chatMessages = document.getElementById('chat-messages');
    var conversationsList = document.getElementById('conversations-list');
    var btnNuevaChat = document.getElementById('btn-nueva-chat');
    var typingIndicator = null;
    var idConversacionActual = null;
    
    var chatbotWrapper = document.querySelector('.chatbot-wrapper');
    var usuarioId = chatbotWrapper ? chatbotWrapper.dataset.usuarioId : null;
    
    function getHeaders() {
        return {
            'Content-Type': 'application/json',
            'X-Usuario-Id': usuarioId || ''
        };
    }

    cargarSidebar();

    async function cargarSidebar() {
        try {
            var resp = await fetch('/api/chatbot/historial', {
                headers: getHeaders()
            });
            var data = await resp.json();
            if (data.success && data.conversaciones) {
                conversationsList.innerHTML = '';
                
                if (data.conversaciones.length === 0) {
                    conversationsList.innerHTML = '<p style="font-size:0.82rem;color:var(--gray-500);padding:12px;text-align:center;">Sin conversaciones guardadas</p>';
                    idConversacionActual = null;
                    return;
                }
                
                data.conversaciones.forEach(function (conv) {
                    var div = document.createElement('div');
                    div.className = 'conv-item';
                    if (conv.id === idConversacionActual) {
                        div.classList.add('active');
                    }
                    
                    var preview = document.createElement('div');
                    preview.className = 'conv-preview';
                    preview.textContent = conv.titulo || 'Sin titulo';
                    
                    var fecha = document.createElement('div');
                    fecha.className = 'conv-fecha';
                    fecha.textContent = formatearFecha(conv.fecha);
                    
                    var deleteBtn = document.createElement('button');
                    deleteBtn.className = 'conv-delete';
                    deleteBtn.innerHTML = '×';
                    deleteBtn.title = 'Eliminar conversacion';
                    deleteBtn.addEventListener('click', function(e) {
                        e.stopPropagation();
                        eliminarConversacion(conv.id, div);
                    });
                    
                    div.appendChild(preview);
                    div.appendChild(fecha);
                    div.appendChild(deleteBtn);
                    
                    div.addEventListener('click', function () {
                        seleccionarConversacion(conv.id, div);
                    });
                    conversationsList.appendChild(div);
                });

                if (!idConversacionActual && data.conversaciones.length > 0) {
                    idConversacionActual = data.conversaciones[0].id;
                    var primerItem = conversationsList.querySelector('.conv-item');
                    if (primerItem) {
                        primerItem.classList.add('active');
                    }
                }
            } else if (data.error) {
                console.log('Error del servidor:', data.error);
            }
        } catch (e) {
            console.log('Error cargando sidebar:', e);
        }
    }

    async function seleccionarConversacion(id, el) {
        document.querySelectorAll('.conv-item').forEach(function (e) {
            e.classList.remove('active');
        });
        el.classList.add('active');
        idConversacionActual = id;
        await cargarMensajes(id);
    }

    async function cargarMensajes(idConv) {
        try {
            var resp = await fetch('/api/chatbot/historial?idConversacion=' + idConv, {
                headers: getHeaders()
            });
            var data = await resp.json();
            if (data.success && data.mensajes) {
                chatMessages.innerHTML = '';
                if (data.mensajes.length === 0) {
                    chatMessages.innerHTML = '<div class="chat-message bot"><div class="msg-text">Conversacion vacia. En que puedo ayudarte?</div></div>';
                } else {
                    data.mensajes.forEach(function (m) {
                        agregarMensaje(m.rol, m.mensaje);
                    });
                }
            }
        } catch (e) {
            console.log('Error cargando mensajes');
        }
    }

    async function eliminarConversacion(idConv, element) {
        if (!confirm('Eliminar esta conversacion?')) return;
        
        try {
            var resp = await fetch('/api/chatbot/eliminar?idConversacion=' + idConv, {
                method: 'DELETE',
                headers: getHeaders()
            });
            var data = await resp.json();
            
            if (data.success) {
                if (idConversacionActual === idConv) {
                    idConversacionActual = null;
                    chatMessages.innerHTML = '<div class="chat-message bot"><div class="msg-text">Conversacion eliminada. En que puedo ayudarte?</div></div>';
                }
                element.remove();
                
                if (conversationsList.children.length === 0) {
                    conversationsList.innerHTML = '<p style="font-size:0.82rem;color:var(--gray-500);padding:12px;text-align:center;">Sin conversaciones guardadas</p>';
                }
            }
        } catch (e) {
            console.log('Error eliminando conversacion');
        }
    }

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
            if (idConversacionActual) {
                body.idConversacion = idConversacionActual;
            }

            var resp = await fetch('/api/chatbot/enviar', {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(body)
            });

            var data = await resp.json();
            ocultarTyping();

            if (data.success) {
                if (data.idConversacion && !idConversacionActual) {
                    idConversacionActual = data.idConversacion;
                }
                agregarMensaje('bot', data.respuesta);
                cargarSidebar();
            } else {
                agregarMensaje('bot', 'Lo siento, tube un problema. (' + (data.error || 'Error desconocido') + ')');
            }
        } catch (e) {
            ocultarTyping();
            agregarMensaje('bot', 'Error de conexion. Verifica tu internet e intenta de nuevo.');
        }

        chatInput.disabled = false;
        chatSend.disabled = false;
        chatInput.focus();
    }

    btnNuevaChat.addEventListener('click', async function () {
        try {
            var previousId = idConversacionActual;
            idConversacionActual = null;

            chatMessages.innerHTML = '<div class="chat-message bot"><div class="msg-text">Creando nueva conversacion...</div></div>';

            var body = {};
            if (previousId) {
                body.previousConversationId = previousId;
            }

            var resp = await fetch('/api/chatbot/nueva', {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(body)
            });
            var data = await resp.json();
            
            if (data.success) {
                idConversacionActual = data.idConversacion;
                chatMessages.innerHTML = '<div class="chat-message bot"><div class="msg-text">Nueva conversacion iniciada! En que puedo ayudarte?</div></div>';
                chatInput.focus();
                cargarSidebar();
            } else {
                chatMessages.innerHTML = '<div class="chat-message bot"><div class="msg-text">Error al crear nueva conversacion. Intenta de nuevo.</div></div>';
            }
        } catch (e) {
            console.log('Error creando nueva conversacion:', e);
            chatMessages.innerHTML = '<div class="chat-message bot"><div class="msg-text">Error de conexion. Intenta de nuevo.</div></div>';
        }
    });

    function agregarMensaje(rol, texto) {
        var div = document.createElement('div');
        div.className = 'chat-message ' + rol;
        div.innerHTML = '<div class="msg-text">' + escapeHtml(texto) + '</div>';
        chatMessages.appendChild(div);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function mostrarTyping() {
        if (typingIndicator) return;
        typingIndicator = document.createElement('div');
        typingIndicator.className = 'chat-message bot typing';
        typingIndicator.innerHTML = '<div class="msg-text"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>';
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

    function formatearFecha(fecha) {
        if (!fecha) return '';
        var d = new Date(fecha);
        return d.toLocaleDateString('es-CO', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    chatSend.addEventListener('click', sendMessage);
    chatInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') sendMessage();
    });
});
