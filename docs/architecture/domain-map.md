# ResourceHub - Mapa del dominio y Context Map

- Estado: Bounded Contexts aprobados; lenguaje ubicuo y relaciones definidos como baseline estratégico v1
- Fecha: 2026-12-04
- Alcance: diseño estratégico DDD. El modelo táctico (entidades, Value Objects, Aggregates y Domain Services) se documenta por separado.

## 1. Dominio

ResourceHub administra y permite reservar recursos compartidos dentro de una organización.

### Subdominios

| Subdominio | Clasificación | Motivo |
|---|---|---|
| Gestión de reservas | Core | Concentra las reglas diferenciadoras: intervalos, disponibilidad, anticipación, duración, cancelación y concurrencia. |
| Gestión de recursos | Supporting | Mantiene el catálogo y el ciclo de vida administrativo de los recursos. |
| Identidad y acceso | Supporting | Gestiona cuentas, perfiles, roles y autorización. |
| Mecanismos de autenticación | Generic capability dentro de Identity & Access | Utiliza mecanismos de autenticación y sesión conocidos; no constituye un Bounded Context independiente en el MVP. |

La clasificación guía dónde invertir mayor esfuerzo de modelado; no determina por sí sola los límites de módulos o despliegue.

## 2. Bounded Contexts aprobados

### 2.1 Identity & Access

**Propósito:** administrar la identidad de las personas, los perfiles, los permisos y las sesiones autenticadas.

Responsabilidades:
- Registrar usuarios con rol USER por defecto.
- Mantener el perfil propio y su departamento.
- Administrar el rol asignado por el sistema (USER o ADMIN).
- Autenticar credenciales.
- Crear, renovar, expirar y revocar sesiones.
- Proporcionar la identidad autenticada mínima para ejecutar operaciones en otros contextos.

Conceptos propios:
- User
- UserProfile
- Role
- Department
- Credentials
- Session
- AuthenticatedActor

No administra recursos ni reservas. La promoción a ADMIN sigue siendo una operación manual controlada fuera de la app.

### 2.2 Resource Management

**Propósito:** mantener el catálogo de recursos y controlar su ciclo de vida administrativo.

Responsabilidades:
- Crear y editar recursos.
- Activar, desactivar y eliminar lógicamente recursos.
- Mantener la asociación con una categoría controlada.
- Exponer los datos y el estado de un recurso para consultas de otros contextos.
- Aplicar autorización ADMIN a las operaciones administrativas.

Conceptos propios:
- Resource
- ResourceCategory
- ResourceStatus
- ResourceLocation
- ResourceCatalog

No calcula la disponibilidad horaria ni mantiene reservas. El estado ACTIVE significa que el recurso puede ser considerado para nuevas reservas; no garantiza que un intervalo concreto esté libre.

### 2.3 Reservations

**Propósito:** controlar el uso de recursos mediante reservas y aplicar las reglas de tiempo y concurrencia.

Responsabilidades:
- Consultar disponibilidad por recurso y fecha.
- Crear reservas confirmadas inmediatamente.
- Aplicar anticipación mínima, horizonte, días laborables, horario, duración mínima y límites diarios.
- Evitar solapamientos, incluso ante solicitudes concurrentes.
- Permitir que el creador cancele su propia reserva dentro del límite permitido.
- Conservar el snapshot descriptivo del recurso al momento de reservar.

Conceptos propios:
- Reservation
- ReservationPeriod
- Availability
- ReservationSnapshot
- ReservationStatus
- Cancellation
- ReservationConflict
- ReservationHorizon

No administra el catálogo ni modifica el estado administrativo de los recursos. Una reserva pasada se identifica por su intervalo temporal; no se incorpora un estado COMPLETED en el MVP.

## 3. Lenguaje ubicuo

Los nombres de tipos, clases y propiedades del código se escribirán en inglés. Las definiciones funcionales se mantienen en español.

### Identity & Access

| Término | Definición |
|---|---|
| User | Persona que tiene una cuenta en ResourceHub. |
| UserProfile | Datos personales del usuario: nombres, apellidos, domicilio, teléfono, correo y departamento. |
| Role | Clasificación de autorización asignada por el sistema: USER o ADMIN. |
| Department | Elemento de un catálogo controlado que clasifica al usuario dentro de la organización. |
| Credentials | Datos utilizados para demostrar la identidad, principalmente correo y contraseña. |
| Session | Periodo autenticado sujeto a expiración, renovación y revocación. |
| AuthenticatedActor | Identidad mínima del usuario autenticado que una operación necesita para determinar quién la ejecuta. |

### Resource Management

| Término | Definición |
|---|---|
| Resource | Elemento compartido que puede ponerse a disposición de los usuarios para reservarse. |
| ResourceCategory | Categoría controlada que determina la clasificación y el SVG asociado al recurso. |
| ResourceStatus | Estado administrativo: ACTIVE, INACTIVE o DELETED. |
| ResourceLocation | Ubicación del recurso, cuando corresponde a la categoría Sala. |
| ResourceCatalog | Conjunto de recursos consultables según el estado y los permisos del usuario. |

### Reservations

| Término | Definición |
|---|---|
| Reservation | Registro que representa el uso de un recurso por parte de un usuario durante un intervalo. |
| ReservationPeriod | Intervalo con fecha y hora de inicio y fin, con precisión de minutos. |
| Availability | Resultado de determinar si un recurso puede reservarse durante un intervalo solicitado. |
| ReservationSnapshot | Copia histórica de los datos descriptivos del recurso en el momento de crear la reserva. |
| ReservationStatus | Estado de la reserva: CONFIRMED o CANCELLED. |
| Cancellation | Acción mediante la cual el creador cancela una reserva elegible. |
| ReservationConflict | Conflicto cuando otra reserva ocupa total o parcialmente el intervalo solicitado. |
| ReservationHorizon | Límite de 15 días para la fecha/hora de inicio de una reserva. |

### Términos que no deben confundirse

- ResourceStatus no es Availability. El estado administrativo no expresa si un intervalo horario está libre.
- ReservationPeriod no es un slot fijo. El usuario selecciona minutos libremente; 30 minutos es la duración mínima, no el incremento obligatorio.
- ReservationSnapshot no es Resource. Es la representación histórica que conserva una reserva.
- AuthenticatedActor no es un User completo. Es la identidad mínima que necesita una operación.
- Cancellation no es eliminación física. La reserva conserva su registro histórico y cambia a CANCELLED.

## 4. Context Map

Los tres contextos se implementarán como módulos de un único backend NestJS. Las relaciones siguientes son límites lógicos y contratos de módulo; no representan microservicios ni implican llamadas de red.

```mermaid
flowchart LR
    IA["Identity & Access<br/>Supporting"]
    RM["Resource Management<br/>Supporting"]
    RSV["Reservations<br/>Core"]

    IA -->|"AuthenticatedActor<br/>userId + role"| RM
    IA -->|"AuthenticatedActor<br/>userId"| RSV
    RM -->|"BookableResourceDetails<br/>resourceId + status + snapshot data"| RSV

    style RSV stroke-width:3px
```

### 4.1 Identity & Access -> Resource Management

El contexto de identidad autentica al actor y proporciona los datos mínimos de identidad/rol que necesita el caso de uso administrativo. Resource Management aplica la política de que las operaciones de creación, edición, activación, desactivación y eliminación requieren ADMIN.

No se comparte ni se pasa la entidad User completa a Resource Management.

### 4.2 Identity & Access -> Reservations

El contexto de identidad proporciona el userId del actor autenticado. Reservations lo utiliza como creador de la reserva y para verificar la propiedad al cancelar.

La regla de cancelación es de propiedad: solo el creador puede cancelar, incluso si el solicitante tiene rol ADMIN.

### 4.3 Resource Management -> Reservations

Resource Management es propietario del catálogo, los datos descriptivos y el estado administrativo del recurso. Reservations necesita consultar esos datos antes de aceptar una nueva reserva.

Contrato conceptual de consulta:
- resourceId
- status
- name
- categoryId y categoryLabel
- svgKey
- location, cuando aplica

Reservations acepta nuevas reservas únicamente cuando el recurso está ACTIVE. Al confirmar la reserva, captura los datos descriptivos recibidos en ReservationSnapshot, que conserva el historial aunque los datos actuales del recurso cambien.

Resource Management no calcula la disponibilidad por intervalo. Reservations es responsable de esa regla porque depende del conjunto de reservas y sus intervalos.

## 5. Reglas de integración

- Los contextos no comparten entidades de dominio internas.
- Las comunicaciones entre contextos se realizan mediante contratos de aplicación explícitos.
- No se introduce un Shared Kernel en el MVP.
- No se crean microservicios ni bases de datos separadas: se mantiene un monolito modular y una base PostgreSQL.
- Las implementaciones no deben consultar directamente tablas internas de otro contexto saltándose su contrato.
- Los identificadores y DTOs de integración no sustituyen ni filtran los modelos de dominio de cada contexto.
- El mecanismo técnico para coordinar una reserva concurrente con un cambio simultáneo del estado del recurso se resolverá durante el diseño táctico y de persistencia. La regla funcional permanece: una reserva nueva solo puede aceptarse para un recurso ACTIVE.

## 6. Decisiones que se desarrollarán en el diseño táctico

Este documento no declara todavía los Aggregates definitivos. El siguiente diseño debe determinar:
- Aggregate Roots y límites transaccionales.
- Entidades y Value Objects por contexto.
- Invariantes que deben protegerse dentro de cada Aggregate.
- Reglas que cruzan Aggregates y su garantía en PostgreSQL.
- Domain Services y contratos de aplicación necesarios.

Los principales candidatos iniciales son User, Session, Resource y Reservation, pero cada uno debe justificarse por sus invariantes y ciclo de vida, no solo por ser una entidad.

## 7. Restricciones funcionales de referencia

Las reglas detalladas continúan teniendo como fuente de verdad:
- `docs/analysis/problem-analysis.md`
- `docs/analysis/open-decisions.md`
- `docs/decisions/ADR-002-resource-soft-delete.md`
- `docs/decisions/ADR-003-reservation-time-windows.md`

Este mapa organiza conceptualmente esas reglas; no las reemplaza.
