# CHECKLIST DE REQUISITOS - ADMINISTRACIÓN HOTEL

## PARTE 1: AUTENTICACIÓN Y SEGURIDAD ADMIN

### 1.1 Control de Acceso
- [ ] Verificación de sesión al entrar al panel admin
- [ ] Verificación de rol "Admin" o "Administrador"
- [ ] Redirección a login si no hay sesión
- [ ] Redirección a área de cliente si no es admin
- [ ] Protección de todas las rutas de admin

### 1.2 Sesión
- [ ] Timeout de sesión configurado (30 minutos)
- [ ] Datos de sesión: UsuarioId, UsuarioRol, UsuarioNombre
- [ ] Cierre de sesión desde el panel admin

---

## PARTE 2: DASHBOARD ADMINISTRATIVO

### 2.1 Estadísticas Generales
- [ ] Total de reservas del sistema
- [ ] Reservas activas actualmente
- [ ] Reservas pendientes
- [ ] Total facturado (suma de todas las facturas)
- [ ] Gráficos de ocupación (Chart.js)

### 2.2 Indicadores Visuales
- [ ] Tarjetas de resumen (summary cards)
- [ ] Colores diferenciados por tipo de stat
- [ ] Actualización en tiempo real de datos
- [ ] Iconos representativos por métrica

### 2.3 Navegación del Dashboard
- [ ] Acceso a Gestión de Habitaciones
- [ ] Acceso a Gestión de Reservas
- [ ] Acceso a Gestión de Clientes
- [ ] Acceso a Gestión de Servicios
- [ ] Botón de cerrar sesión

---

## PARTE 3: GESTIÓN DE HABITACIONES (ADMIN)

### 3.1 Listado de Habitaciones
- [ ] Tabla con todas las habitaciones
- [ ] Columnas: ID, Tipo, Capacidad, Precio, Estado, Descripción
- [ ] Indicador de estado (Activa/Mantenimiento)
- [ ] Indicador de ocupación actual (ocupada/disponible)
- [ ] Búsqueda de habitaciones por tipo o ID
- [ ] Filtrado por estado (todas, disponibles, ocupadas, mantenimiento)

### 3.2 Estadísticas de Habitaciones
- [ ] Total de habitaciones
- [ ] Habitaciones disponibles
- [ ] Habitaciones ocupadas hoy
- [ ] Habitaciones en mantenimiento

### 3.3 Crear Habitación (CRUD)
- [ ] Modal o formulario para nueva habitación
- [ ] Campo: Tipo de habitación (estándar, suite, etc.)
- [ ] Campo: Capacidad (número de huéspedes)
- [ ] Campo: Precio por noche
- [ ] Campo: Descripción
- [ ] Campo: Estado inicial (Activa/Mantenimiento)
- [ ] Guardar id_admin_creador
- [ ] Validación de campos obligatorios
- [ ] Mensaje de éxito/error

### 3.4 Editar Habitación
- [ ] Botón de editar en cada fila
- [ ] Modal con datos actuales precargados
- [ ] Edición de todos los campos
- [ ] Validación de datos
- [ ] Mensaje de éxito/error

### 3.5 Eliminar Habitación
- [ ] Botón de eliminar
- [ ] Confirmación antes de eliminar
- [ ] Validación: no eliminar si tiene reservas asociadas
- [ ] Mensaje de éxito/error

### 3.6 Cambiar Estado (Activa ↔ Mantenimiento)
- [ ] Toggle o switch para cambiar estado
- [ ] Validación: no pasar a mantenimiento si está ocupada hoy
- [ ] Mensaje de error si tiene reserva activa
- [ ] Actualización en tiempo real

---

## PARTE 4: GESTIÓN DE RESERVAS (ADMIN)

### 4.1 Listado de Reservas
- [ ] Tabla con todas las reservas
- [ ] Columnas: ID, Cliente, Habitación, Fecha Entrada, Fecha Salida, Estado, Total
- [ ] Información del cliente (nombre completo)
- [ ] Tipo de habitación reservada
- [ ] Fechas de hospedaje
- [ ] Estado de la reserva
- [ ] Total de la factura

### 4.2 Estadísticas de Reservas
- [ ] Total de reservas del sistema
- [ ] Reservas activas
- [ ] Reservas pendientes
- [ ] Total facturado acumulado

### 4.3 Filtrado y Búsqueda
- [ ] Filtrar por estado (todas, activas, pendientes, finalizadas, canceladas)
- [ ] Búsqueda por ID de reserva
- [ ] Filtrar por fecha
- [ ] Ordenamiento por fecha (más recientes primero)

### 4.4 Cambiar Estado de Reserva
- [ ] Selector de nuevo estado
- [ ] Estados disponibles: Pendiente, Activa, Finalizada, Cancelada
- [ ] Validación de transición de estados
- [ ] Actualización en base de datos
- [ ] Mensaje de éxito/error

### 4.5 Cancelar Reserva (Admin)
- [ ] Botón para cancelar reserva
- [ ] Confirmación antes de cancelar
- [ ] Cambio de estado a "Cancelada"
- [ ] Validación: no cancelar si ya está finalizada
- [ ] Mensaje de éxito/error

### 4.6 Detalle de Reserva
- [ ] Ver detalle completo de una reserva
- [ ] Datos del cliente
- [ ] Datos de la habitación
- [ ] Fechas de hospedaje
- [ ] Servicios adicionales contratados
- [ ] Total pagado

---

## PARTE 5: GESTIÓN DE CLIENTES/HUÉSPEDES (ADMIN)

### 5.1 Listado de Clientes
- [ ] Tabla con todos los clientes registrados
- [ ] Columnas: Iniciales, Nombre, Email, Teléfono, Reservas, Gasto Total, Estado
- [ ] Avatar con iniciales del nombre
- [ ] Color aleatorio para cada avatar
- [ ] Número de reservas por cliente
- [ ] Total gastado por cliente

### 5.2 Estadísticas de Clientes
- [ ] Total de clientes registrados
- [ ] Clientes activos
- [ ] Clientes inactivos
- [ ] Ingresos totales del sistema

### 5.3 Filtrado y Búsqueda
- [ ] Búsqueda por nombre o email
- [ ] Filtrar por estado (activos/inactivos)
- [ ] Ordenamiento por nombre, reservas o gasto

### 5.4 Cambiar Estado de Cliente
- [ ] Toggle para activar/desactivar cliente
- [ ] Validación: no desactivar si tiene reservas activas
- [ ] Mensaje de error si tiene reservas activas
- [ ] Actualización en tiempo real

### 5.5 Editar Cliente
- [ ] Botón de editar
- [ ] Modal con datos actuales
- [ ] Edición de tipo y número de documento
- [ ] No permitir cambio de rol desde aquí
- [ ] Guardar cambios en DB
- [ ] Mensaje de éxito/error

### 5.6 Eliminar Cliente
- [ ] Botón de eliminar
- [ ] Confirmación antes de eliminar
- [ ] Validación: no eliminar si tiene reservas
- [ ] Validación: no eliminar cuentas admin
- [ ] Eliminación permanente de DB
- [ ] Mensaje de éxito/error

---

## PARTE 6: GESTIÓN DE SERVICIOS (ADMIN)

### 6.1 Listado de Servicios
- [ ] Tabla con todos los servicios disponibles
- [ ] Columnas: ID, Nombre, Tipo, Descripción, Costo
- [ ] Tipos de servicio: Restaurante, Spa, Tours, Gym, etc.

### 6.2 Crear Servicio
- [ ] Modal para nuevo servicio
- [ ] Campo: Nombre del servicio
- [ ] Campo: Tipo de servicio
- [ ] Campo: Descripción
- [ ] Campo: Costo/precio
- [ ] Validación de campos obligatorios
- [ ] Mensaje de éxito/error

### 6.3 Editar Servicio
- [ ] Botón de editar
- [ ] Modal con datos actuales
- [ ] Edición de todos los campos
- [ ] Guardar cambios en DB
- [ ] Mensaje de éxito/error

### 6.4 Eliminar Servicio
- [ ] Botón de eliminar
- [ ] Confirmación antes de eliminar
- [ ] Validación: no eliminar si está en uso (reservas)
- [ ] Mensaje de éxito/error

### 6.5 Estados de Servicio
- [ ] Activar/desactivar servicio
- [ ] Servicios visibles para clientes cuando están activos

---

## PARTE 7: INTERFAZ DE USUARIO ADMIN

### 7.1 Diseño General
- [ ] Layout consistente con el sistema
- [ ] Sidebar de navegación
- [ ] Header con nombre de usuario y rol
- [ ] Indicador de página actual
- [ ] Diseño responsive

### 7.2 Sidebar de Navegación
- [ ] Logo del sistema
- [ ] Menú: Dashboard
- [ ] Menú: Habitaciones
- [ ] Menú: Reservas
- [ ] Menú: Clientes
- [ ] Menú: Servicios
- [ ] Opción cerrar sesión
- [ ] Iconos en cada menú

### 7.3 Tablas de Datos
- [ ] Estilos profesionales
- [ ] Encabezados claros
- [ ] Filas con hover
- [ ] Botones de acción por fila
- [ ] Paginación si hay muchos datos

### 7.4 Modales
- [ ] Diseño limpio y profesional
- [ ] Campos bien organizados
- [ ] Botones de confirmar/cancelar
- [ ] Botón de cerrar (X)
- [ ] Backdrop al hacer click fuera

### 7.5 Formularios
- [ ] Labels claros
- [ ] Placeholders informativos
- [ ] Validación visual (colores)
- [ ] Mensajes de error
- [ ] Campos requeridos marcados

### 7.6 Notificaciones
- [ ] Toasts de éxito
- [ ] Toasts de error
- [ ] Toasts de advertencia
- [ ] Posicionamiento correcto
- [ ] Auto-cierre después de segundos

### 7.7 Indicadores de Carga
- [ ] Spinner al cargar datos
- [ ] Mensaje "Cargando..."
- [ ] Deshabilitar botones durante procesamiento

---

## PARTE 8: INTEGRACIÓN Y API

### 8.1 Endpoints del Admin
- [ ] GET /api/admin/reservas - Listar reservas
- [ ] GET /api/admin/habitaciones - Listar habitaciones
- [ ] POST /api/admin/habitaciones/crear - Crear habitación
- [ ] PUT /api/admin/habitaciones/actualizar - Actualizar habitación
- [ ] DELETE /api/admin/habitaciones/eliminar - Eliminar habitación
- [ ] POST /api/admin/reservas/cambiarEstado - Cambiar estado
- [ ] POST /api/admin/reservas/cancelar - Cancelar reserva

### 8.2 Formato de Respuestas
- [ ] JSON estructurado
- [ ] Campo "success": true/false
- [ ] Campo "data" para resultados
- [ ] Campo "message" para mensajes
- [ ] Campo "error" para errores

### 8.3 Manejo de Errores
- [ ] try-catch en todos los endpoints
- [ ] Mensajes de error claros
- [ ] Código de estado HTTP apropiado
- [ ] Log de errores en servidor

---

## PARTE 9: SEGURIDAD ADMIN

### 9.1 Validaciones
- [ ] Verificar propiedad antes de editar/eliminar
- [ ] Validar que no tenga reservas antes de eliminar habitación/cliente
- [ ] Validar estado de habitación antes de poner en mantenimiento
- [ ] No permitir eliminar cuentas admin

### 9.2 Control de Acceso
- [ ] Solo admins pueden acceder al panel
- [ ] Solo admins pueden crear/editar/eliminar
- [ ] Sesión requerida para todas las acciones

### 9.3 Validación de Datos
- [ ] Sanitización de inputs
- [ ] Validación de tipos de datos
- [ ] Validación de rangos (precios, capacidades)
- [ ] Validación de formato (emails, números)

---

## PARTE 10: RENDIMIENTO

### 10.1 Optimización
- [ ] Consultas optimizadas con Include()
- [ ] No cargar datos innecesarios
- [ ] Paginación si hay muchos registros
- [ ] Cache de datos frecuentes

### 10.2 Carga
- [ ] Carga rápida de páginas admin
- [ ] Datos cargados vía AJAX
- [ ] Loading states visibles

---

## PARTE 11: COMPATIBILIDAD

### 11.1 Navegadores
- [ ] Chrome
- [ ] Firefox
- [ ] Edge
- [ ] Safari

### 11.2 Dispositivos
- [ ] Escritorio
- [ ] Tablet
- [ ] Móvil (funcionalidad básica)

---

## RESUMEN DE ESTADOS

### Estado de Habitación:
- **Activa**: Disponible para reservar
- **Mantenimiento**: No disponible, en reparación

### Estado de Reserva:
- **Pendiente**: Esperando fecha de entrada
- **Activa**: En curso (fecha de entrada <= hoy <= fecha salida)
- **Finalizada**: Pasó la fecha de salida
- **Cancelada**: Cancelada por usuario o admin

### Estado de Cliente:
- **Activo**: Puede iniciar sesión y reservar
- **Inactivo**: No puede iniciar sesión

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

*Documento generado para proyecto Hotel-System v1.0 - Módulo Administración*
