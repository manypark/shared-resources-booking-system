# ResourceHub — Dominio, contratos y arquitectura

**Estado:** baseline arquitectónico aprobado al cierre del Día 2.  
**Stack:** Flutter/Dart · NestJS/TypeScript · PostgreSQL.

> **Repositorios:** este repositorio está dedicado exclusivamente a ResourceHub. Cada proyecto de aprendizaje tendrá su propio repositorio independiente. El portafolio podrá crecer según los objetivos; no existe el compromiso de desarrollar diez proyectos ni de alojarlos todos aquí.

## 1. Decisiones arquitectónicas

- DDD + Clean Architecture en backend y frontend.
- Backend: NestJS/TypeScript, organizado como monolito modular.
- Frontend: Flutter/Dart con MVVM y Riverpod.
- Capas Flutter: Presentation, Domain e Infrastructure; no se usará Data como nombre de capa.
- Tres Bounded Contexts lógicos; no son microservicios.
- Una base PostgreSQL compartida, respetando la propiedad lógica de datos de cada contexto.
- Hexagonal Architecture se reserva para un proyecto posterior.
- El backend es la autoridad para las reglas del negocio; Flutter anticipa validaciones y presenta resultados, pero no sustituye las validaciones del servidor.
- No se comparten entidades de dominio entre contextos.

## 2. Dominio y subdominios

**Dominio principal:** administración y reserva de recursos compartidos dentro de una organización.

| Subdominio | Clasificación | Responsabilidad |
|---|---|---|
| Gestión de reservas | Core | Programación, disponibilidad, cancelación, solapamientos y concurrencia. |
| Gestión de recursos | Supporting | Catálogo y ciclo de vida administrativo de recursos. |
| Identidad y acceso | Supporting | Cuentas, perfiles, roles, autenticación y sesiones. |
| Mecanismos de autenticación | Capacidad genérica dentro de Identity & Access | Mecanismos conocidos de autenticación; no es un contexto independiente en el MVP. |

## 3. Bounded Contexts

### Identity & Access
Gestiona cuentas, perfiles, departamentos, roles, autenticación y sesiones. El registro asigna USER por defecto. La promoción a ADMIN es manual y controlada en base de datos; no hay pantalla ni endpoint de la app para cambiar roles.

Lenguaje ubicuo: User, UserProfile, Email, Role, Department, Credentials, Session, AuthenticatedActor.

### Resource Management
Administra recursos y categorías controladas, su clave SVG y el ciclo de vida de cada recurso. Solo ADMIN puede crear, editar, activar, desactivar o eliminar lógicamente recursos.

Lenguaje ubicuo: Resource, ResourceCategory, ResourceStatus, ResourceLocation, ResourceCatalog.

Estados: ACTIVE (visible y elegible para reservar), INACTIVE (visible para administración, no reservable) y DELETED (soft delete, oculto en listados y no reservable). ResourceStatus no equivale a disponibilidad horaria.

### Reservations
Consulta disponibilidad y crea/cancela reservas, valida reglas temporales, evita solapamientos concurrentes y conserva el snapshot del recurso al reservar.

Lenguaje ubicuo: Reservation, ReservationPeriod, Availability, ReservationSnapshot, ReservationStatus, Cancellation, ReservationConflict, ReservationHorizon.

Estados: CONFIRMED y CANCELLED. No hay PENDING ni COMPLETED en el MVP.

## 4. Context Map

- Identity & Access → Resource Management: proporciona la identidad autenticada mínima y el rol. Resource Management exige ADMIN para operaciones administrativas.
- Identity & Access → Reservations: proporciona userId para asociar la reserva con su creador y comprobar la propiedad al cancelar.
- Resource Management → Reservations: proporciona identificador, estado y datos descriptivos del recurso. Reservations acepta reservas nuevas solo si el recurso está ACTIVE.
- Los intercambios son contratos dentro del mismo proceso; no son llamadas de red.
- No se comparte User ni Resource como entidad de dominio entre contextos.

## 5. Aggregates y Value Objects

Un Aggregate es un límite de consistencia. Su Aggregate Root controla modificaciones externas y protege sus invariantes.

### User — Identity & Access

**Aggregate Root:** User.

Propiedades: UserId, Email, PasswordHash, Role, Profile (UserProfile), CreatedAt, UpdatedAt.

UserProfile agrupa nombres, apellidos, domicilio, teléfono y DepartmentId. Email tiene un único valor canónico en User; el perfil lo presenta como dato de contacto, pero no lo duplica.

Comportamientos: registrar cuenta y actualizar el perfil propio. El registro asigna siempre USER; el rol no se cambia desde la app. Un flujo de cambio/recuperación de contraseña no se agrega al MVP sin definir antes sus requisitos.

Invariantes:
- Correo válido y único; la unicidad global se protege también con UNIQUE en PostgreSQL.
- Campos personales requeridos completos.
- El cliente no puede elegir ADMIN durante el registro.
- La contraseña se almacena solo como hash seguro.

Value Objects: UserId, Email, PasswordHash, UserProfile.

### Session — Identity & Access

**Aggregate Root:** Session.

Propiedades: SessionId, UserId (referencia, no Aggregate User embebido), CreatedAt, LastActivityAt, AbsoluteExpiresAt y RevokedAt (nullable).

Comportamientos: registrar actividad, comprobar vigencia/expiración y revocar.

Invariantes:
- La expiración absoluta es posterior a la creación.
- Una sesión revocada no se reactiva.
- Una sesión expirada por inactividad o por límite absoluto no es válida.
- Una sesión revocada se rechaza aunque un token aún no haya expirado.

Política: access JWT de 10 minutos; inactividad máxima de 30 minutos; duración absoluta de 8 horas; refresh token rotativo. Los identificadores/hashes e historial de rotación se gestionan en un componente técnico de seguridad, no como propiedades del Aggregate Session. La reutilización de un token rotado revoca la sesión/familia.

### Resource — Resource Management

**Aggregate Root:** Resource.

Propiedades: ResourceId, Name, CategoryId, Location (ResourceLocation opcional), Status, CreatedAt, UpdatedAt y DeletedAt (nullable).

Comportamientos: crear, actualizar detalles, activar, desactivar y softDelete.

Invariantes:
- Nombre válido y categoría existente.
- La ubicación se solicita solo para categoría Sala y es opcional.
- Un recurso DELETED no se reactiva mediante el flujo normal.
- Un recurso INACTIVE o DELETED no acepta nuevas reservas.
- El borrado normal es lógico; no elimina la fila ni el historial.

Value Objects: ResourceId, ResourceName, ResourceLocation, ResourceStatus.

Department y ResourceCategory son catálogos controlados y cargados manualmente; no necesitan Aggregates complejos en el MVP.

### Reservation — Reservations

**Aggregate Root:** Reservation.

Propiedades: ReservationId, UserId, ResourceId, Period (ReservationPeriod), Snapshot (ReservationSnapshot), Status, CreatedAt y CancelledAt (nullable).

Comportamientos: crear confirmada y cancelar bajo las condiciones permitidas.

Invariantes:
- Pertenece a un usuario creador y a un recurso.
- Se confirma inmediatamente; no tiene estado pendiente.
- Solo el creador puede cancelarla, incluso si el solicitante es ADMIN.
- La cancelación solo se permite hasta el umbral temporal definido.
- El historial y el snapshot se conservan.

Value Objects: ReservationId, ReservationPeriod, ReservationSnapshot, ReservationStatus.

## 6. Políticas y reglas de reserva

### ReservationPeriod — Value Object
Representa StartAt y EndAt; es inmutable. Valida EndAt > StartAt, calcula duración y detecta solapamientos. Se usan intervalos semiabiertos [start, end), así que 10:00–11:00 y 11:00–12:00 son contiguos, no solapados.

### ReservationSchedulingPolicy — Domain Policy
- Inicio al menos 1 hora después del momento actual.
- Inicio dentro de los próximos 15 días.
- Solo lunes a viernes.
- Inicio no antes de 08:00; fin no después de 17:00 (17:00 exactas se permite).
- Duración mínima de 30 minutos.
- Inicio y fin en el mismo día calendario local; sin cruzar medianoche.
- Precisión de minutos, sin incrementos fijos de 30 minutos.
- Sin duración máxima independiente: limita el cierre diario.
- Zona de negocio America/Mexico_City; persistir instantes UTC y convertir con la zona IANA para validar y mostrar.
- La política recibe now como parámetro para hacer deterministas las pruebas.

### Cancelación
Es comportamiento de Reservation, por ejemplo cancel(actorId, now): verifica estado CONFIRMED, propietario y al menos 15 minutos antes del inicio. Exactamente 15 minutos antes todavía se permite. La cancelación cambia a CANCELLED, registra CancelledAt y libera el intervalo.

### Disponibilidad y concurrencia
Availability es un resultado de consulta, no un Aggregate. GetResourceAvailability obtiene los intervalos confirmados para recurso/fecha. La API revalida todo al crear.

PostgreSQL protege la regla entre reservas con una restricción de exclusión por recurso e intervalo temporal semiabierto, aplicada solo a reservas CONFIRMED. Las canceladas no bloquean horarios. Si dos solicitudes concurrentes se solapan, solo una se confirma; la otra se traduce a HTTP 409 Conflict. La coordinación con una desactivación simultánea del recurso deberá protegerse transaccionalmente.

## 7. Contratos entre contextos

Los siguientes son contratos de integración TypeScript, no entidades compartidas ni implementaciones.

### Actor autenticado — Identity & Access → otros contextos

    export interface AuthenticatedActor {
      userId: string;
      sessionId: string;
      role: 'USER' | 'ADMIN';
    }

Se construye tras autenticar la sesión. Resource Management usa role para autorizar operaciones administrativas; Reservations usa userId como creador.

### Resource Management → Reservations

    export interface ReservableResource {
      resourceId: string;
      name: string;
      status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
      categoryId: string;
      categoryLabel: string;
      svgKey: string;
      location?: string;
    }

    export interface ResourceReservationReader {
      findById(resourceId: string): Promise<ReservableResource | null>;
    }

Reservations consume este contrato para validar estado y crear ReservationSnapshot. El contrato lo consume Reservations; un adaptador consulta las capacidades de Resource Management sin leer sus tablas directamente.

## 8. Contratos de Repository y puertos

Las interfaces no exponen ORM ni SQL. Las implementaciones viven en Infrastructure.

    // Identity & Access
    export interface UserRepository {
      findById(id: string): Promise<User | null>;
      findByEmail(email: Email): Promise<User | null>;
      save(user: User): Promise<void>;
    }

    export interface SessionRepository {
      findById(id: string): Promise<Session | null>;
      save(session: Session): Promise<void>;
      revokeAllByUserId(userId: string): Promise<void>;
    }

    // Contrato técnico de rotación/detección de reutilización.
    export interface RefreshTokenStore {
      rotate(sessionId: string, presentedToken: string): Promise<string>;
      revokeFamily(sessionId: string): Promise<void>;
    }

    // Resource Management
    export interface ResourceRepository {
      findById(id: string): Promise<Resource | null>;
      save(resource: Resource): Promise<void>;
      findActive(): Promise<Resource[]>;
      findVisibleToAdmin(): Promise<Resource[]>;
    }

    export interface ResourceCategoryRepository {
      findById(id: string): Promise<ResourceCategory | null>;
      existsById(id: string): Promise<boolean>;
    }

    // Reservations
    export interface ReservationRepository {
      findById(id: string): Promise<Reservation | null>;
      findByCreatorId(userId: string): Promise<Reservation[]>;
      findConfirmedOverlapping(
        resourceId: string,
        period: ReservationPeriod,
      ): Promise<Reservation[]>;
      save(reservation: Reservation): Promise<void>;
    }

    export interface ReservationAvailabilityReader {
      findConfirmedPeriods(
        resourceId: string,
        localDate: string,
      ): Promise<ReservationPeriod[]>;
    }

Notas:
- RefreshTokenStore es técnico, no un Aggregate.
- ReservationAvailabilityReader es una abstracción de lectura; Availability no se convierte en entidad.
- La rotación debe ser atómica y la restricción de PostgreSQL garantiza que no se confirmen solapamientos concurrentes.
- Cada Repository pertenece a su contexto; no existe un repositorio genérico compartido.

## 9. Clean Architecture

### Backend — NestJS

| Capa | Responsabilidad |
|---|---|
| Presentation | Controllers, DTOs HTTP, Guards, filtros y respuestas. |
| Application | Use Cases, coordinación, contratos de integración y transacciones. |
| Domain | Aggregates, Entities, Value Objects, Domain Policies y contratos de Repository. |
| Infrastructure | PostgreSQL, ORM/SQL, implementaciones Repository, JWT, hashing, refresh-token store y adaptadores. |

Dependencias: Presentation → Application → Domain. Infrastructure implementa los contratos internos mediante inyección de dependencias. Domain no depende de NestJS, PostgreSQL ni ORM.

### Frontend — Flutter

| Capa | Responsabilidad |
|---|---|
| Presentation | Screens, Widgets y ViewModels (Riverpod Notifiers). |
| Domain | Entidades, Value Objects, Use Cases y contratos Repository. En esta estructura móvil de tres capas, los casos de uso se agrupan aquí. |
| Infrastructure | Repositories concretos, API clients, data sources, DTOs, Mappers y almacenamiento seguro. |

MVVM: View = Screens/Widgets; ViewModel = Notifier de Riverpod que administra estado y llama a Use Cases; Model = conceptos/modelos de dominio. Los Widgets no llaman directamente a HTTP ni contienen reglas de negocio.

## 10. Patrones seleccionados

**Backend:** Repository (aislar persistencia); Use Case/Interactor (coordinar acciones); Aggregate/Aggregate Root (proteger invariantes); Value Object (modelar conceptos validados); Domain Policy/Service (reglas que no pertenecen a una entidad); Dependency Injection (desacoplar implementaciones); Mapper (separar DTO, dominio y persistencia).

**Frontend:** Repository (aislar HTTP/almacenamiento); Use Case (acciones fuera de Widgets); MVVM (separar View y lógica de presentación); Value Object (tipos validados); Mapper (DTO ↔ dominio); Dependency Injection mediante Riverpod.

**Solo si aparece necesidad real:** Factory para creación compleja; Domain Events si existen consumidores de eventos; Specification para reglas combinables/reutilizadas; Strategy para políticas intercambiables. No se implementa CQRS formal ni microservicios en el MVP.

## 11. Árboles de carpetas propuestos

Son estructuras objetivo; se completarán al implementar, conservando los límites de capas y contextos.

### Backend — apps/api

    apps/api/
    └── src/
        ├── main.ts
        ├── app.module.ts
        ├── shared/                         # solo utilidades técnicas
        │   ├── config/
        │   ├── exceptions/
        │   ├── filters/
        │   └── utilities/
        └── contexts/
            ├── identity-access/
            │   ├── identity-access.module.ts
            │   ├── presentation/
            │   │   ├── controllers/
            │   │   ├── guards/
            │   │   └── dtos/
            │   ├── application/
            │   │   ├── use-cases/
            │   │   └── contracts/
            │   ├── domain/
            │   │   ├── aggregates/
            │   │   │   ├── user/
            │   │   │   └── session/
            │   │   ├── value-objects/
            │   │   └── repositories/
            │   └── infrastructure/
            │       ├── authentication/
            │       ├── persistence/
            │       │   ├── entities/
            │       │   ├── mappers/
            │       │   └── migrations/
            │       └── repositories/
            ├── resource-management/
            │   ├── resource-management.module.ts
            │   ├── presentation/
            │   │   ├── controllers/
            │   │   └── dtos/
            │   ├── application/use-cases/
            │   ├── domain/
            │   │   ├── aggregates/resource/
            │   │   ├── value-objects/
            │   │   └── repositories/
            │   └── infrastructure/
            │       ├── integrations/
            │       ├── persistence/
            │       │   ├── entities/
            │       │   ├── mappers/
            │       │   └── migrations/
            │       └── repositories/
            └── reservations/
                ├── reservations.module.ts
                ├── presentation/
                │   ├── controllers/
                │   └── dtos/
                ├── application/
                │   ├── use-cases/
                │   └── contracts/
                ├── domain/
                │   ├── aggregates/reservation/
                │   ├── value-objects/
                │   ├── policies/
                │   └── repositories/
                └── infrastructure/
                    ├── integrations/
                    ├── persistence/
                    │   ├── entities/
                    │   ├── mappers/
                    │   └── migrations/
                    └── repositories/

### Frontend — apps/mobile

    apps/mobile/
    └── lib/
        ├── main.dart
        ├── app/
        │   ├── router/
        │   ├── theme/
        │   └── providers/
        ├── core/                           # utilidades técnicas y UI genérica
        │   ├── errors/
        │   ├── networking/
        │   ├── storage/
        │   └── widgets/
        └── features/
            ├── identity_access/
            │   ├── presentation/
            │   │   ├── screens/
            │   │   ├── widgets/
            │   │   └── view_models/
            │   ├── domain/
            │   │   ├── entities/
            │   │   ├── value_objects/
            │   │   ├── use_cases/
            │   │   └── repositories/
            │   └── infrastructure/
            │       ├── repositories/
            │       ├── data_sources/
            │       ├── dtos/
            │       └── mappers/
            ├── resource_management/
            │   ├── presentation/
            │   │   ├── screens/
            │   │   ├── widgets/
            │   │   └── view_models/
            │   ├── domain/
            │   │   ├── entities/
            │   │   ├── value_objects/
            │   │   ├── use_cases/
            │   │   └── repositories/
            │   └── infrastructure/
            │       ├── repositories/
            │       ├── data_sources/
            │       ├── dtos/
            │       └── mappers/
            └── reservations/
                ├── presentation/
                │   ├── screens/
                │   ├── widgets/
                │   └── view_models/
                ├── domain/
                │   ├── entities/
                │   ├── value_objects/
                │   ├── use_cases/
                │   └── repositories/
                └── infrastructure/
                    ├── repositories/
                    ├── data_sources/
                    ├── dtos/
                    └── mappers/

## 12. Documentación relacionada

- Requisitos funcionales: docs/analysis/problem-analysis.md.
- Mapa estratégico: docs/architecture/domain-map.md.
- ADR-001: gestión de sesiones.
- ADR-002: soft delete de recursos.
- ADR-003: ventanas de reserva.
- Procedimiento de promoción a ADMIN: docs/operations/admin-provisioning.md.

Este documento consolida el baseline arquitectónico del Día 2. El esquema SQL, migraciones, implementaciones y pruebas se concretarán en los siguientes días.
