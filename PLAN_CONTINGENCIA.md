# PLAN DE CONTINGENCIA - Sistema de Gestión Hotelera

## 1. INFORMACIÓN GENERAL

| Campo | Detalle |
|-------|---------|
| **Proyecto** | Hotel-System |
| **Tipo** | Aplicación web ASP.NET MVC |
| **Versión** | 1.0 |
| **Fecha de elaboración** | Marzo 2026 |
| **Elaborado por** | Equipo de desarrollo |

---

## 2. OBJETIVO

Establecer los procedimientos y acciones de contingencia para garantizar la continuidad del servicio del Sistema de Gestión Hotelera ante posibles fallas, minimizando el impacto en las operaciones del hotel y asegurando una rápida recuperación.

---

## 3. ALCANCE

Este plan aplica a todas las fallas que afecten el funcionamiento del aplicativo, incluyendo:

- Fallos en el servidor de aplicaciones
- Fallos en la base de datos
- Errores en la lógica de negocio
- Problemas de rendimiento
- Fallos de seguridad
- Problemas de conectividad
- Fallos en servicios externos (chatbot, email, pagos)

---

## 4. CLASIFICACIÓN DE INCIDENTES

### 4.1 Por Severidad

| Nivel | Descripción | Ejemplos |
|-------|-------------|----------|
| **Crítico** | Sistema fuera de línea o pérdida de datos | Caída total del servidor, base de datos corrupta |
| **Alto** | Funcionalidad principal afectada | No se pueden hacer reservas, error en pagos |
| **Medio** | Funcionalidad secundaria afectada | Chatbot no responde, errores en facturas |
| **Bajo** | Problemas menores | Errores visuales, lentitud menor |

### 4.2 Por Tipo de Falla

| Tipo | Descripción |
|------|-------------|
| **Falla de Infraestructura** | Problemas de servidor, red, base de datos |
| **Falla de Aplicación** | Errores de código, excepciones no controladas |
| **Falla de Seguridad** | Accesos no autorizados, inyección SQL, ataques |
| **Falla de Integración** | Servicios externos no disponibles |
| **Falla de Datos** | Pérdida o corrupción de información |

---

## 5. ROLES Y RESPONSABILIDADES

| Rol | Responsabilidad |
|-----|-----------------|
| **Administrador del Sistema** | Monitoreo, detección de problemas, activación del plan |
| **Desarrollador** | Diagnóstico, resolución de errores de código |
| **DBA** | Gestión de base de datos, recuperación de datos |
| **Gerente del Hotel** | Comunicación con usuarios, decisiones operativas |
| **Soporte Técnico** | Atención a usuarios afectados |

---

## 6. PROCEDIMIENTOS DE CONTINGENCIA

### 6.1 FALLA: CAÍDA TOTAL DEL SERVIDOR

**Tiempo máximo de respuesta:** 15 minutos

**Acciones:**

| Paso | Acción | Responsable |
|------|--------|-------------|
| 1 | Verificar estado del servidor (IIS/Apache) | Administrador |
| 2 | Reiniciar servicios del servidor web | Administrador |
| 3 | Verificar conexión a base de datos | DBA |
| 4 | Revisar logs de error (Event Viewer, archivos .log) | Desarrollador |
| 5 | Si es error de código, restaurar última versión estable | Desarrollador |
| 6 | Notificar a usuarios sobre el incidente | Gerente |
| 7 | Documentar incidente | Administrador |

**Alternativa operativa:**
- Mantener registro manual de reservas en papel
- Comunicación telefónica para reservas urgentes

---

### 6.2 FALLA: BASE DE DATOS NO DISPONIBLE

**Tiempo máximo de respuesta:** 30 minutos

**Acciones:**

| Paso | Acción | Responsable |
|------|--------|-------------|
| 1 | Verificar servicio de SQL Server | DBA |
| 2 | Probar conexión desde la aplicación | Desarrollador |
| 3 | Si hay corrupción, restaurar desde último backup | DBA |
| 4 | Verificar integridad de datos después de restauración | DBA |
| 5 | Reiniciar aplicación | Administrador |
| 6 | Confirmar funcionamiento | Desarrollador |

**Prevención:**
- Backups diarios automáticos
- Backups antes de cada despliegue

---

### 6.3 FALLA: ERRORES EN PROCESO DE RESERVAS

**Tiempo máximo de respuesta:** 10 minutos

**Acciones:**

| Paso | Acción | Responsable |
|------|--------|-------------|
| 1 | Identificar el tipo de error (disponibilidad, validación, pago) | Desarrollador |
| 2 | Verificar disponibilidad en base de datos | DBA |
| 3 | Si hay deadlock, liberar conexiones bloqueadas | DBA |
| 4 | Corregir error de código si es necesario | Desarrollador |
| 5 | Reducir carga si es problema de rendimiento | Administrador |
| 6 | Probar funcionalidad | Desarrollador |

**Mensaje para usuario:**
> "En este momento estamos experimentando dificultades técnicas. Por favor intente nuevamente en unos minutos. Para reservas urgentes, contacte recepción."

---

### 6.4 FALLA: SERVICIO DE PAGO NO FUNCIONA

**Tiempo máximo de respuesta:** 15 minutos

**Acciones:**

| Paso | Acción | Responsable |
|------|--------|-------------|
| 1 | Verificar configuración de pasarela de pago | Desarrollador |
| 2 | Probar conectividad con servicio de pago | Desarrollador |
| 3 | Habilitar modo "pago offline" si es necesario | Desarrollador |
| 4 | Registrar pagos manualmente | Gerente |
| 5 | Notificar a usuarios sobre método alternativo | Soporte |

**Modo Offline:**
- Aceptar reservas con pago en recepción
- Generar comprobante manual
- Procesar pago cuando servicio se restaure

---

### 6.5 FALLA: CHATBOT NO RESPONDE

**Tiempo máximo de respuesta:** 20 minutos

**Acciones:**

| Paso | Acción | Responsable |
|------|--------|-------------|
| 1 | Verificar API de Gemini AI | Desarrollador |
| 2 | Revisar clave API y configuración | Desarrollador |
| 3 | Si no hay respuesta, mostrar mensaje automático | Desarrollador |
| 4 | Redirigir consultas a correo/soporte | Administrador |
| 5 | Documentar incidente | Administrador |

**Mensaje automático:**
> "El asistente virtual está temporalmente indisponible. Por favor contacte a nuestro equipo de soporte hotel@hotel.com o llame a recepción."

---

### 6.6 FALLA: ERRORES EN GENERACIÓN DE FACTURAS PDF

**Tiempo máximo de respuesta:** 15 minutos

**Acciones:**

| Paso | Acción | Responsable |
|------|--------|-------------|
| 1 | Verificar servicio Rotativa | Desarrollador |
| 2 | Revisar permisos de carpeta temporal | Administrador |
| 3 | Probar generación manual | Desarrollador |
| 4 | Si persiste, usar alternativa (HTML to PDF) | Desarrollador |
| 5 | Emitir factura en formato HTML para impresión | Desarrollador |

---

### 6.7 FALLA: USUARIOS NO PUEDEN INICIAR SESIÓN

**Tiempo máximo de respuesta:** 10 minutos

**Acciones:**

| Paso | Acción | Responsable |
|------|--------|-------------|
| 1 | Verificar servicio de autenticación | Desarrollador |
| 2 | Revisar bloqueos de cuentas (5 intentos) | DBA |
| 3 | Desbloquear cuenta afectada si es necesario | DBA |
| 4 | Verificar conexión a base de datos de usuarios | DBA |
| 5 | Probar recuperación de contraseña | Desarrollador |

**Solución temporal:**
- Proporcionar acceso temporal manual
- Restablecer contraseña del usuario

---

### 6.8 FALLA: PÉRDIDA DE DATOS

**Tiempo máximo de respuesta:** 1 hora

**Acciones:**

| Paso | Acción | Responsable |
|------|--------|-------------|
| 1 | ConfirmarScope de pérdida de datos | DBA |
| 2 | Detener aplicación para evitar más pérdida | Administrador |
| 3 | Restaurar desde backup más reciente | DBA |
| 4 | Verificar integridad de datos restaurados | DBA |
| 5 | Reconstruir datos perdidos desde registros | Equipo |
| 6 | Reactivar aplicación | Administrador |
| 7 | Notificar a usuarios afectados | Gerente |

**Prevención:**
- Backups cada 4 horas
- Logs de todas las transacciones

---

### 6.9 FALLA: RENDIMIENTO LENTO

**Tiempo máximo de respuesta:** 20 minutos

**Acciones:**

| Paso | Acción | Responsable |
|------|--------|-------------|
| 1 | Identificar origen (CPU, memoria, base de datos) | Desarrollador |
| 2 | Revisar consultas lentas | DBA |
| 3 | Limpiar caché si es necesario | Administrador |
| 4 | Reiniciar aplicación si hay memory leak | Administrador |
| 5 | Escalar servidor si es necesario | Administrador |

---

### 6.10 FALLA: ERROR 404/500 FRECUENTES

**Tiempo máximo de respuesta:** 15 minutos

**Acciones:**

| Paso | Acción | Responsable |
|------|--------|-------------|
| 1 | Revisar configuración de rutas (RouteConfig) | Desarrollador |
| 2 | Verificar archivos perdidos o corruptos | Desarrollador |
| 3 | Revisar web.config | Desarrollador |
| 4 | Restaurar archivos desde control de versiones | Desarrollador |
| 5 | Probar todas las páginas principales | Desarrollador |

---

## 7. ESCALAMIENTO

| Nivel de severidad | Tiempo de escalamiento | Contacto |
|-------------------|----------------------|----------|
| Crítico | Inmediato | Gerente + Desarrollador líder |
| Alto | 15 minutos | Desarrollador + Gerente |
| Medio | 30 minutos | Desarrollador |
| Bajo | 1 hora | Equipo de soporte |

---

## 8. COMUNICACIÓN

### 8.1 Comunicación Interna

| Cuando | Que | Canal |
|--------|-----|-------|
| Detección de incidente | Alerta inicial | Teléfono / Chat |
| Durante incidente | Actualizaciones cada 15 min | Email / Chat |
| Resolución | Informe final | Email |

### 8.2 Comunicación Externa

| Cuando | Que | Canal |
|--------|-----|-------|
| Incidente crítico | Sistema fuera de línea | Web / Email a clientes |
| Incidente medio | Problemas menores | Mensaje en aplicación |
| Resolución | Sistema restored | Notificación a usuarios |

### 8.3 Plantilla de Comunicación

**Para usuarios (ejemplo):**
> "Estimado cliente, actualmente estamos experimentando dificultades técnicas con nuestro sistema de reservas. Nuestro equipo está trabajando para resolverlo. Tiempo estimado de solución: XX minutos. Disculpe las molestias."

---

## 9. RECUPERACIÓN Y VERIFICACIÓN

### 9.1 Post-Incidente

1. **Verificación:** Confirmar que todas las funcionalidades operan correctamente
2. **Revisión de datos:** Verificar integridad de transacciones durante el incidente
3. **Documentación:** Completar informe del incidente
4. **Análisis:** Identificar causa raíz
5. **Mejora:** Actualizar plan si es necesario

### 9.2 Checklist de Recuperación

- [ ] Aplicación responde correctamente
- [ ] Base de datos operativa
- [ ] Funcionalidad de reservas disponible
- [ ] Proceso de pago operativo
- [ ] Chatbot disponible
- [ ] Facturación operativa
- [ ] Usuarios pueden iniciar sesión
- [ ] Todos los servicios integrados funcionan

---

## 10. PREVENCIÓN

### 10.1 Monitoreo

- Revisión diaria de logs de aplicación
- Monitoreo de uso de recursos (CPU, memoria, disco)
- Alertas automáticas por email ante errores

### 10.2 Mantenimiento

| Actividad | Frecuencia |
|-----------|------------|
| Backup de base de datos | Diario |
| Actualización de dependencias | Mensual |
| Revisión de seguridad | Trimestral |
| Prueba del plan de contingencia | Semestral |

### 10.3 Buenas Prácticas

- Usar control de versiones
- Mantener documentación actualizada
- Realizar pruebas antes de despliegue
- Tener ambiente de pruebas separado
- Documentar todos los cambios

---

## 11. ANEXOS

### 11.1 Contactos de Emergencia

| Rol | Nombre | Teléfono | Email |
|-----|--------|----------|-------|
| Desarrollador líder | [Por definir] | [Por definir] | [Por definir] |
| DBA | [Por definir] | [Por definir] | [Por definir] |
| Gerente del Hotel | [Por definir] | [Por definir] | [Por definir] |

### 11.2 Rutas de Logs

- IIS: `C:\inetpub\logs\LogFiles`
- Aplicación: `C:\Users\LENOVO\Downloads\SENA\MARISTELLA\ASP.NET\Hotel-System\Hotel\App_Data\Logs`
- SQL Server: SQL Server Error Logs

### 11.3 Herramientas de Diagnóstico

- Visual Studio Debugger
- SQL Server Management Studio
- Browser Developer Tools (F12)
- Postman (para probar APIs)

---

## 12. HISTORIAL DE REVISIONES

| Versión | Fecha | Descripción | Autor |
|---------|-------|-------------|-------|
| 1.0 | Marzo 2026 | Versión inicial del plan | Equipo de desarrollo |

---

*Documento elaborado como parte del proyecto Hotel-System*
