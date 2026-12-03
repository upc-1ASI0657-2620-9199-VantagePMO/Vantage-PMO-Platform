# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Semantic Versioning](https://semver.org/lang/es/).

## [1.3.0] - 2026-12-03 — Sprint 4

### Added
- **Reporting Service** (puerto 3007): read models propios alimentados por eventos (CQRS) y consultas de tablero y reportes.
  - Semáforo de salud por proyecto según el porcentaje de tareas vencidas: verde < 10 %, ámbar desde 10 %, rojo desde 25 % o fecha de fin vencida con tareas abiertas (US07, US52).
  - Tareas vencidas o por vencer en los próximos días, ordenadas por fecha y prioridad (US13).
  - KPIs del portafolio: proyectos por estado y salud, cumplimiento y puntualidad de tareas, riesgos abiertos y críticos, presupuesto en ejecución (US16).
  - Reporte consolidado del proyecto en JSON (US54) y resumen ejecutivo descargable en PDF con PDFKit (US08).
  - Desempeño por miembro: tareas asignadas, terminadas, a tiempo y vencidas; solo ADMIN, PMO_LEAD y PROJECT_MANAGER (US18).
- **Project & Task Service**: eventos `projects.task-created`, `task-completed` y `task-reopened`; presupuesto en los snapshots de proyecto; reenvío de tareas al iniciar.
- **Risk Service**: evento `risks.risk-updated` al reevaluar o cambiar el estado de un riesgo y reenvío de riesgos abiertos al iniciar.
- **API Gateway**: rutas `/api/v1/dashboard` y `/api/v1/reports`, circuit breaker y Swagger agregado con siete servicios.
- Pruebas unitarias, 14 escenarios BDD nuevos y colección Postman del Sprint 4. Datos de demostración con fechas de vencimiento.
- Docker Compose, CI y Blueprint de Render con la base y el servicio de reporting.

## [1.2.1] - 2026-11-12

### Fixed
- **Document Service**: los campos opcionales vacíos de la subida multipart (`taskId`, `milestoneId`, `requirementId`, `name`), que envían Swagger UI y los formularios HTML, se ignoran en lugar de responder 400.

## [1.2.0] - 2026-11-12 — Sprint 3

### Added
- **Document Service**: subida multipart de documentos a proyectos, tareas o hitos con URL de acceso (US45, US05), historial de versiones por nombre y rechazo de contenido duplicado (US35), documentos obligatorios por hito (US21). Almacenamiento detrás del puerto `FileStorage` (adaptador PostgreSQL).
- **Risk Service**: registro de riesgos con severidad probabilidad × impacto (US28), reevaluación con historial y ciclo de vida (US29), registro ordenado por severidad (US55) y vista priorizada del portafolio con riesgos críticos resaltados (US30).
- **Project & Task Service**: cierre de hitos `PATCH /projects/{id}/milestones/{mid}/completion` bloqueado mientras falten documentos obligatorios (US22, US49), réplica de requisitos documentales y eventos `projects.milestone-added` / `milestone-completed`.
- **Notification Service**: aviso `CRITICAL_RISK` al responsable del proyecto y al responsable del riesgo (canal in-app y correo).
- **API Gateway**: rutas y circuit breakers para Document y Risk; Swagger agregado con seis servicios.
- Pruebas unitarias, 18 escenarios BDD nuevos y colección Postman del Sprint 3 con archivos de prueba.

## [1.1.0] - 2026-11-05 — Sprint 2

### Added
- **libs/event-bus** (`@vantage-pmo/event-bus`): librería propia de publicación/suscripción con puertos `EventPublisher`/`EventSubscriber` y adaptadores Redis Streams (consumer groups, ACK explícito, reintentos) e in-memory.
- **Resource Service**: asignación de miembros a proyectos con rol, porcentaje de dedicación y periodo (US14), detección de sobreasignación y disponibilidad por periodo (US15). Réplicas locales de miembros y proyectos sincronizadas por eventos.
- **Notification Service**: notificaciones in-app generadas a partir de eventos, consumo idempotente, campanita con contador de no leídas (US63) y canal de correo para alertas urgentes.
- **Project & Task Service**: eventos de integración (proyecto registrado/actualizado/cambio de estado, tarea asignada) y tarea programada de alertas: hitos que vencen en 24 h (US09) y proyectos sin cambios en 72 h (US10, US53), con `POST /api/v1/alerts/scan`.
- **IAM Service**: evento `iam.user-registered` y reenvío del directorio de usuarios al iniciar.
- **API Gateway**: rutas y circuit breakers para Resource y Notification; Swagger agregado con los cuatro servicios.
- Pruebas unitarias, 23 escenarios BDD nuevos y colección Postman del Sprint 2.
- Render: instancia Key Value (`vantage-pmo-event-broker`) y dos nuevos web services.

### Changed
- Las imágenes Docker de los servicios que usan la librería se construyen desde la raíz del repositorio.

## [1.0.3] - 2026-10-10

### Fixed
- Project & Task Service: la consulta del portafolio (read model) califica las tablas con el esquema del servicio cuando se configura `DB_SCHEMA`.

## [1.0.2] - 2026-10-10

### Fixed
- Blueprint de Render: se reutiliza la instancia PostgreSQL gratuita existente del workspace (el plan gratuito permite solo una); cada microservicio mantiene su esquema privado.

## [1.0.1] - 2026-10-10

### Fixed
- Blueprint de Render: rutas explícitas de `dockerContext`/`dockerfilePath` por servicio, región fija y `buildFilter` para que cada microservicio solo se redespliegue cuando cambia su carpeta.

## [1.0.0] - 2026-10-10 — Sprint 1

### Added
- **API Gateway**: punto único de entrada, validación centralizada de JWT, enrutamiento por bounded context, circuit breaker por servicio y Swagger UI agregado.
- **IAM Service**: registro con contraseña cifrada con BCrypt (US51), inicio de sesión (US20) y emisión de JWT (US41), consulta de usuarios.
- **Project & Task Service**: registro de proyectos con cliente, fechas y presupuesto (US01, US43, US46), portafolio paginado con KPIs (US47), cambio de fase con máquina de estados (US26, US48), hitos, creación de tareas, asignación de responsables (US04) y marcado de tareas completadas (US58).
- Pruebas unitarias (Jest), pruebas de aceptación BDD en Gherkin (Cucumber.js) y colección Postman.
- Docker Compose (una base de datos por servicio), pipeline de GitHub Actions y Blueprint de Render.
