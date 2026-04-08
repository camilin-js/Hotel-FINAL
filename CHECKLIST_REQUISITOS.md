# CHECKLIST DE REQUISITOS - Hotel-System

## PARTE 1: REQUISITOS FUNCIONALES

### 1.1 Autenticación y Usuario
- [ ] Registro de nuevos usuarios
- [ ] Inicio de sesión con email y contraseña
- [ ] Recuperación de contraseña por email
- [ ] Cambio de contraseña
- [ ] Cierre de sesión
- [ ] Validación de credenciales (seguridad con bloqueo tras 5 intentos)
- [ ] Gestión de perfil de usuario (ver/editar datos)
- [ ] Verificación de usuario activo/inactivo

### 1.2 Búsqueda de Habitaciones
- [ ] Búsqueda por fecha de entrada y salida
- [ ] Filtrado por número de huéspedes
- [ ] Visualización de disponibilidad en tiempo real
- [ ] Mostrar precio por noche
- [ ] Mostrar tipo de habitación (estándar, suite, etc.)
- [ ] Mostrar capacidad de la habitación
- [ ] Mostrar servicios/instalaciones de la habitación
- [ ] Imágenes de la habitación

### 1.3 Reserva de Habitaciones
- [ ] Selección de habitación
- [ ] Elección de fecha de entrada y salida
- [ ] Cálculo automático de número de noches
- [ ] Cálculo automático de total (precio × noches)
- [ ] Verificación de disponibilidad antes de confirmar
- [ ] Reserva en estado "Pendiente" (fecha futura)
- [ ] Reserva en estado "Activa" (fecha actual o pasada)
- [ ] Confirmación de reserva exitosa

### 1.4 Servicios Adicionales
- [ ] Selección de servicios extra (restaurante, spa, tours, etc.)
- [ ] Cálculo de costo de servicios adicionales
- [ ] Agregar servicios al total de la reserva
- [ ] Visualización de servicios contratados en factura

### 1.5 Proceso de Pago
- [ ] Formulario de datos del huésped (nombre, email, teléfono, documento)
- [ ] Simulación de pago con tarjeta de crédito/débito
- [ ] Validación de datos de pago
- [ ] Procesamiento exitoso de pago
- [ ] Generación automática de factura tras pago
- [ ] Guardar fecha de pago en Session (para cancelación)

### 1.6 Gestión de Reservas del Cliente
- [ ] Listado de todas las reservas del usuario
- [ ] Filtrado por estado (Activa, Pendiente, Finalizada, Cancelada)
- [ ] Búsqueda de reservas por ID o fecha
- [ ] Ver detalle de cada reserva
- [ ] Información de habitación reservada
- [ ] Fechas de entrada y salida
- [ ] Estado actual de la reserva
- [ ] Total pagado

### 1.7 Cancelación de Reservas
- [ ] Botón para cancelar reserva (solo en reservas activas/pendientes)
- [ ] Validación de tiempo (solo dentro de las 2 horas siguientes al pago)
- [ ] Confirmación antes de cancelar (modal de confirmación)
- [ ] Cambio de estado a "Cancelada"
- [ ] Mensaje de error si pasan más de 2 horas
- [ ] Mensaje de error si no hay sesión de pago válida

### 1.8 Facturación
- [ ] Visualización de factura después de reserva
- [ ] Datos del hotel en factura (nombre, NIT, dirección)
- [ ] Datos del cliente
- [ ] Datos de la habitación reservada
- [ ] Fechas de hospedaje
- [ ] Desglose de precio por noche
- [ ] Servicios adicionales con precios
- [ ] Subtotal, IVA (19%), Total
- [ ] Número de factura
- [ ] Descarga de factura en PDF
- [ ] Impresión de factura

### 1.9 Chatbot (Asistente Virtual)
- [ ] Acceso al chatbot desde la interfaz
- [ ] Envío de mensajes de texto
- [ ] Respuestas automáticas del asistente "Aris"
- [ ] Integración con Gemini AI
- [ ] Historial de conversaciones
- [ ] Recordatorio de reservas próximas
- [ ] Información sobre servicios del hotel
- [ ] Soporte para preguntas frecuentes

---

## PARTE 2: REQUISITOS DE INTERFAZ DE USUARIO

### 2.1 Diseño General
- [ ] Diseño responsive (adaptable a móviles, tablets, escritorio)
- [ ] Consistencia visual en todas las páginas
- [ ] Paleta de colores coherente (azul institucional #0B5FA5)
- [ ] Tipografía legible y profesional
- [ ] Iconos claros y representativos
- [ ] Espaciado adecuado entre elementos
- [ ] Loading states (indicadores de carga)

### 2.2 Página de Login
- [ ] Campo de email con validación
- [ ] Campo de contraseña con visibilidad toggle
- [ ] Botón de inicio de sesión
- [ ] Enlace a "¿Olvidaste tu contraseña?"
- [ ] Enlace a registro de nuevos usuarios
- [ ] Mensajes de error visibles
- [ ] Mensaje de bloqueo si intenta más de 5 veces

### 2.3 Página de Registro
- [ ] Formulario de registro completo
- [ ] Validación de email (formato correcto)
- [ ] Validación de contraseña (mínimo 6 caracteres)
- [ ] Confirmación de contraseña
- [ ] Selección de tipo de documento
- [ ] Campo de número de documento
- [ ] Nombres y apellidos
- [ ] Teléfono
- [ ] Términos y condiciones (checkbox)
- [ ] Botón de registro
- [ ] Redirección a login tras registro exitoso

### 2.4 Catálogo de Habitaciones
- [ ] Barra de búsqueda visible
- [ ] Campos de fecha de entrada y salida
- [ ] Selector de número de huéspedes
- [ ] Botón de búsqueda
- [ ] Grid/listado de habitaciones disponibles
- [ ] Cards con imagen, nombre, precio, capacidad
- [ ] Botón "Ver detalles" en cada habitación
- [ ] Paginación si hay muchas habitaciones

### 2.5 Detalle de Habitación
- [ ] Imagen grande de la habitación
- [ ] Nombre y tipo de habitación
- [ ] Precio por noche
- [ ] Capacidad de huéspedes
- [ ] Descripción de la habitación
- [ ] Lista de servicios/instalaciones
- [ ] Calendario para seleccionar fechas
- [ ] Selector de servicios adicionales
- [ ] Cálculo en tiempo real del total
- [ ] Botón "Reservar ahora"
- [ ] Botón "Volver" al catálogo

### 2.6 Página de Pago
- [ ] Resumen de la reserva (habitación, fechas, noches)
- [ ] Total a pagar
- [ ] Formulario de datos del huésped
- [ ] Campos: nombre, email, teléfono, documento
- [ ] Método de pago (tarjeta)
- [ ] Campos de tarjeta: número, mes, año, CVV, titular
- [ ] Validación de tarjeta (simulada)
- [ ] Checkbox de términos y condiciones
- [ ] Botón "Pagar ahora"
- [ ] Indicador de procesamiento
- [ ] Modal de éxito/fracaso

### 2.7 Mis Reservas
- [ ] Encabezado con nombre del usuario
- [ ] Menú de navegación (mis reservas, perfil, cerrar sesión)
- [ ] Filtros por estado (todos, activas, pendientes, finalizadas, canceladas)
- [ ] Barra de búsqueda por ID
- [ ] Listado de reservas en cards
- [ ] Badge de estado con colores diferenciados:
  - [ ] Verde para "Activa"
  - [ ] Amarillo para "Pendiente"
  - [ ] Rojo para "Cancelada"
  - [ ] Azul para "Finalizada"
- [ ] Información en cada card: ID, habitación, fechas, total
- [ ] Botón "Ver detalle"
- [ ] Botón "Cancelar" (si aplica)
- [ ] Paginación si hay muchas reservas
- [ ] Notificaciones de reservas recientes

### 2.8 Detalle de Reserva
- [ ] Información completa de la reserva
- [ ] Datos de la habitación
- [ ] Fechas de hospedaje
- [ ] Servicios contratados
- [ ] Total pagado
- [ ] Estado actual
- [ ] Botón "Ver factura"
- [ ] Botón "Descargar PDF" (si implementado)
- [ ] Botón "Cancelar reserva" (si aplica)
- [ ] Botón "Volver a mis reservas"

### 2.9 Factura
- [ ] Diseño profesional de factura
- [ ] Logo del hotel
- [ ] Datos del hotel (nombre, NIT, dirección)
- [ ] Datos del cliente
- [ ] Número de factura
- [ ] Fecha de emisión
- [ ] Detalle de hospedaje (habitación, noches, precio)
- [ ] Servicios adicionales
- [ ] Subtotal
- [ ] IVA (19%)
- [ ] Total
- [ ] Botón "Imprimir"
- [ ] Botón "Descargar PDF"
- [ ] Botón "Volver"

### 2.10 Perfil de Usuario
- [ ] Datos del usuario (nombre, email, teléfono, documento)
- [ ] Botón de editar perfil
- [ ] Formulario de edición
- [ ] Guardar cambios
- [ ] Cambio de contraseña
- [ ] Historial de reservas del usuario

### 2.11 Chatbot
- [ ] Ícono flotante de chat
- [ ] Panel de chat expandible
- [ ] Campo de mensaje
- [ ] Botón de enviar
- [ ] Historial de mensajes en la conversación
- [ ] Indicador de "escribiendo..."
- [ ] Integración con Gemini AI
- [ ] Botón para minimizar/cerrar

### 2.12 Navegación
- [ ] Menú principal accesible
- [ ] Indicador de página actual
- [ ] Breadcrumbs (migas de pan) si es necesario
- [ ] Botón de cerrar sesión
- [ ] Nombre del usuario en el header
- [ ] Acceso al perfil desde el header

### 2.13 Mensajes y Notificaciones
- [ ] Alertas/toasts para mensajes de éxito
- [ ] Alertas/toasts para mensajes de error
- [ ] Alertas/toasts para advertencias
- [ ] Modal de confirmación para acciones importantes
- [ ] Tooltips en botones unclear

### 2.14 Gestión de Errores
- [ ] Página 404 personalizada
- [ ] Página de error 500
- [ ] Manejo de errores de conexión
- [ ] Mensajes de error amigables
- [ ] Sugerencias de solución al usuario

---

## PARTE 3: ESTADOS DE RESERVA (Lógica)

### Estados definidos:
- [ ] **Pendiente**: Reserva creada, fecha de entrada futura
- [ ] **Activa**: Check-in realizado o fecha de entrada = hoy
- [ ] **Finalizada**: Fecha de salida < hoy
- [ ] **Cancelada**: Cancelada por el usuario

### Transiciones de estado:
- [ ] Pendiente → Activa (automático al llegar fecha)
- [ ] Activa → Finalizada (automático al pasar fecha de salida)
- [ ] Pendiente/Activa → Cancelada (por usuario, solo primeras 2 horas)

---

## PARTE 4: SEGURIDAD

- [ ] Contraseñas hasheadas en base de datos
- [ ] Bloqueo de cuenta tras 5 intentos fallidos
- [ ] Tokens de recuperación con expiración (15 min)
- [ ] Validación de sesión en páginas protegidas
- [ ] Validación de propietario en acciones de reservas
- [ ] Sanitización de inputs para evitar inyección SQL
- [ ] Uso de HTTPS (configuración en web.config)

---

## PARTE 5: RENDIMIENTO

- [ ] Carga rápida de páginas (< 3 segundos)
- [ ] Imágenes optimizadas
- [ ] Lazy loading de imágenes
- [ ] Bundling de CSS y JS
- [ ] Caché de consultas frecuentes
- [ ] Conexión eficiente a base de datos (Entity Framework)

---

## PARTE 6: COMPATIBILIDAD

- [ ] Navegadores modernos (Chrome, Firefox, Edge, Safari)
- [ ] Dispositivos móviles (iOS, Android)
- [ ] Tablets
- [ ] Diferentes resoluciones de pantalla

---

## NOTAS:

- Este checklist debe ser completado y firmado por el cliente
- Cada ítem marcado debe ser verificado mediante pruebas
- Los ítems no completados deben ser documentados con fecha estimada
- Cambios posteriores requieren nueva revisión

### Firmas:

| Rol | Nombre | Fecha | Firma |
|-----|--------|-------|-------|
| Cliente | | | |
| Desarrollador | | | |

---

*Documento generado para proyecto Hotel-System v1.0*
