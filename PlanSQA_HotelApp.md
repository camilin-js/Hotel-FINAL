# Plan SQA de HotelApp (ISO 29119)

## 1. Introducción
**Propósito:** Este Plan de Aseguramiento de la Calidad (SQA) define las estrategias y procedimientos para garantizar la calidad del sistema HotelApp, un sistema de gestión de hoteles con funcionalidades de reservas, servicios, reportes y gestión de usuarios. El objetivo es cumplir con los estándares ISO 29119 y IEEE 730, asegurando que el software cumpla con los requisitos funcionales y no funcionales.

**Alcance:** Cubre todas las funcionalidades del sistema, incluyendo:
- Gestión de usuarios (registro, login, roles)
- Reservas de habitaciones
- Servicios (spa, restaurante)
- Reportes de ocupación, facturación y rendimiento
- Sistema de chat para atención al cliente

**Definiciones:** 
- **SQA:** Plan de aseguramiento de calidad
- **ISO 29119:** Estándar internacional para pruebas de software
- **IEEE 730:** Guía para la preparación de planes de SQA

## 2. Contexto del Proyecto
**Arquitectura:** 
- **Frontend:** ASP.NET MVC 5, Bootstrap 5, jQuery
- **Backend:** Entity Framework 6, SQL Server 2019
- **Herramientas:** Visual Studio 2022, SQL Server Management Studio

**Entornos:**
- **Desarrollo:** SQL Server LocalDB
- **Pruebas:** SQL Server Developer Edition
- **Producción:** SQL Server 2019 en Azure

**Dependencias:**
- API de facturación externa
- Servicio de chat en tiempo real (WebSockets)
- Integración con sistemas de pago

## 3. Requisitos de Calidad
**Funcionales:**
1. Autenticación de usuarios (login, registro)
2. Gestión de reservas (creación, cancelación, búsqueda)
3. Gestión de servicios (agregar, editar, eliminar)
4. Generación de reportes (ocupación, facturación, rendimiento)

**No Funcionales:**
- Rendimiento: < 2 segundos en operaciones críticas
- Disponibilidad: > 99.9% uptime
- Seguridad: Cifrado de datos sensibles (AES-256)
- Compatibilidad: IE11+, Chrome, Firefox

## 4. Enfoque de Pruebas
**Niveles de Pruebas:**
1. **Pruebas Unitarias:** 
   - Frameworks: NUnit, Moq
   - Métricas: Cobertura de código > 80%
2. **Pruebas de Integración:** 
   - Herramientas: Postman, Fiddler
   - Enfoque: API endpoints, bases de datos
3. **Pruebas de Sistema:**
   - Herramientas: Selenium, TestComplete
   - Enfoque: Pruebas de caja negra
4. **Pruebas de Aceptación:**
   - Métodos: Escenarios de usuario, pruebas de usuario final

**Técnicas:**
- **Pruebas E2E:** Simulación de flujos completos (reservación + pago)
- **Pruebas de Regresión:** Antes de cada release
- **Pruebas de Stress:** Carga máxima de usuarios simultáneos

## 5. Entorno de Pruebas
**Hardware:**
- Servidores: 4 vCPU, 8GB RAM
- Bases de datos: SQL Server 2019 (2GB RAM)

**Software:**
- **IDE:** Visual Studio 2022
- **DB:** SQL Server Management Studio
- **Herramientas:** Postman, Selenium, TestRail

**Configuración:**
- Entorno de desarrollo: Visual Studio + SQL Server LocalDB
- Entorno de pruebas: SQL Server Developer Edition
- Entorno de producción: SQL Server 2019 en Azure

## 6. Diseño de Pruebas
**Casos de Prueba Clave:**
1. **Registro de Usuario:**
   - Validar campos obligatorios (nombre, email)
   - Verificar envío de confirmación por email
2. **Reserva de Habitación:**
   - Validar disponibilidad de fechas
   - Verificar pago con tarjeta
3. **Generación de Reporte de Ocupación:**
   - Validar datos correctos (fecha, habitaciones ocupadas)
   - Exportar a PDF con formato profesional
4. **Pruebas de Integración:**
   - Integración con API de facturación externa
   - Pruebas de WebSockets para chat en tiempo real

**Datos de Prueba:**
- Usuarios: Admin, Cliente, Usuario Invitado
- Habitaciones: 1-100 (estado: disponible, ocupada)
- Servicios: Spa, Restaurante, Gimnasio

## 7. Ejecución de Pruebas
**Cronograma:**
- **Fase 1:** Pruebas unitarias (2 semanas)
- **Fase 2:** Pruebas de integración (1 semana)
- **Fase 3:** Pruebas de sistema (3 semanas)
- **Fase 4:** Pruebas de aceptación (1 semana)

**Metodología:**
- **Planificación:** Sprint de 2 semanas
- **Diseño:** 3 días por sprint
- **Ejecución:** 5 días por sprint
- **Reparación:** 2 días por sprint

**Defección de Calidad:**
- **Categorías:** Crítico, Alto, Medio, Bajo
- **Criterios:** 
  - Crítico: Fallo en funcionalidad esencial
  - Alto: Fallo en funcionalidad importante
  - Medio: Fallo en funcionalidad secundaria
  - Bajo: Fallo en interfaz o experiencia

## 8. Reporting
**Métricas Clave:**
- **Cobertura de Código:** > 80%
- **Tasa de Defectos:** < 0.5 por 1000 líneas
- **Tiempo de Respuesta:** < 2 segundos
- **Tasa de Fallos:** < 0.1% en producción

**Reportes:**
- **Diario:** Resumen de pruebas ejecutadas
- **Semanal:** Resumen de defectos y progreso
- **Final:** Resumen de calidad del sistema

## 9. Cierre del Plan
**Autorización:** 
- **Revisión:** Equipo de QA y desarrollo
- **Aprobación:** Líder del proyecto

**Siguientes Pasos:**
1. Implementar métricas de calidad en el sistema
2. Crear plan de mantenimiento post-lanzamiento
3. Documentar procedimientos de escalabilidad

**Referencias:**
- ISO/IEC 29119-1:2013 (Software and systems engineering - Software testing - Part 1: Concepts and definitions)
- IEEE 730-2002 (Standard for Software Quality Assurance Plans)
- ISO/IEC/IEEE 12207:2017 (Systems and software engineering - Software life cycle processes)

**Anexos:**
- Matriz de trazabilidad de requisitos
- Plan de mantenimiento post-lanzamiento
- Procedimientos de escalabilidad