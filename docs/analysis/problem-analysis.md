# ResourceHub - Análisis funcional aprobado (Día 1)

**Última actualización:** 2026-12-03  
**Estado:** Reglas del producto consolidadas; decisiones técnicas y algunas políticas de detalle pendientes.  
**Repositorio único:** `manypark/shared-resources-booking-system`

## 1. Descripción del producto

ResourceHub es una aplicación móvil Flutter respaldada por una API NestJS y una única base de datos PostgreSQL. Permite que usuarios registrados encuentren recursos compartidos y creen reservas dentro de un horario laboral común. Los administradores mantienen el catálogo de recursos y pueden administrar roles de otros usuarios.

El sistema no será multitenant. Todos los usuarios y recursos pertenecen a una única organización/instancia de ResourceHub.

## 2. Actores y permisos

| Capacidad | USER | ADMIN |
|---|---:|---:|
| Registrarse e iniciar sesión | Sí | Sí |
| Consultar/editar su propio perfil | Sí | Sí |
| Consultar recursos activos | Sí | Sí |
| Crear y consultar sus reservas | Sí | Sí |
| Cancelar sus propias reservas conforme a la regla de 15 min | Sí | Sí |
| Cancelar una reserva de otra persona | No | No |
| Crear/editar/desactivar/eliminar recursos | No | Sí |
| Consultar recursos activos e inactivos desde el perfil/admin | No | Sí |
| Cambiar el rol de otra persona | No | Sí |
| Cambiar su propio rol | No | No |

La autorización se aplica en NestJS. Ocultar botones en Flutter no sustituye las validaciones del backend.

### Registro y roles

- El registro será público.
- Los datos básicos del perfil se recopilan al registrar la cuenta.
- El rol no se puede modificar desde el perfil propio después del alta.
- Un administrador puede cambiar el rol de otro usuario.
- **Control de seguridad pendiente de confirmación:** no se debe permitir que una persona anónima se autoproclame ADMIN durante el registro. La propuesta segura es registrar cuentas nuevas como USER y permitir que un ADMIN otorgue el rol ADMIN a otra cuenta. Una alternativa sería exigir una invitación/clave de aprovisionamiento de administrador.

## 3. Datos personales del usuario

El perfil contempla:

- Nombre(s)
- Apellidos
- Domicilio
- Teléfono
- Correo electrónico
- Departamento (selección de un catálogo controlado)
- Rol (lectura en el perfil propio; modificable por otro ADMIN)

El correo debe ser único. La autenticación requiere además una contraseña; la contraseña nunca se muestra ni se almacena en texto plano. La pantalla de registro deberá solicitarla y confirmarla.

Cada usuario puede editar su propia información personal, excepto el rol. Un ADMIN puede cambiar el rol de otro usuario, pero no el suyo propio.

La obligatoriedad de domicilio y teléfono queda pendiente de definición; no se asumirá que son opcionales sin validarlo.

## 4. Catálogos controlados

### Categorías de recursos
- La categoría se elige desde un catálogo; no es texto libre.
- Cada categoría se asocia a un SVG predefinido (por ejemplo, Sala → SVG de sala; Vehículo → SVG de vehículo).
- El usuario ADMIN selecciona la categoría; no escribe una categoría arbitraria.
- El catálogo de categorías será administrado como datos maestros controlados, no como texto libre.

### Departamentos
- El departamento se selecciona de un catálogo cerrado.
- Los departamentos serán cargados/administrados manualmente como datos maestros. No habrá campo de texto libre.

La forma definitiva de alta/actualización de ambos catálogos queda pendiente: seed/migración o una herramienta administrativa explícita. No se incluye una pantalla de CRUD de catálogos en el MVP actual.

## 5. Recursos

- Los recursos son dados de alta por un ADMIN.
- Campos funcionales confirmados: nombre y categoría.
- Si la categoría es Sala, se muestra un campo de ubicación; la ubicación es opcional. Para las demás categorías no se muestra.
- No existe campo de capacidad; debe omitirse de pantallas, API, dominio y persistencia.
- La categoría determina automáticamente el SVG de representación.
- Un recurso puede estar activo o inactivo. Desactivar un recurso impide nuevas reservas.
- No se administran periodos de mantenimiento. Cuando el recurso no pueda reservarse, se desactiva.
- La misma pantalla/formulario se utiliza para crear y editar. En modo edición se precargan datos y aparece una acción de eliminar.
- El perfil ADMIN incluye un listado de recursos activos e inactivos.
- La vista de detalle de un recurso que esté inactivo o haya sido eliminado muestra una pantalla de recurso no disponible con un SVG centrado.

### Eliminación y preservación del historial

La eliminación de un recurso no debe romper el historial de reservas ni provocar errores al consultar las reservas del usuario.

**Propuesta técnica:** al crear una reserva, guardar una instantánea inmutable de los datos mínimos de presentación del recurso (nombre, categoría, clave del SVG y ubicación si aplica). Al eliminar físicamente el recurso, la referencia `resource_id` de la reserva puede quedar en `NULL` mediante una FK `ON DELETE SET NULL`; la reserva conserva su instantánea. La lista de reservas debe usar esa instantánea y no depender de que el recurso todavía exista. La consulta de detalle por una referencia antigua devuelve un resultado controlado de recurso no disponible/404, no un error interno.

Esto mantiene la semántica de “recurso huérfano” para el historial sin romper la integridad referencial ni perder la información que el usuario necesita consultar.

## 6. Reservas

### Reglas confirmadas
1. Toda reserva pertenece a un usuario y a un recurso al momento de su creación.
2. Se confirma inmediatamente; no existe un usuario aprobador ni un estado pendiente de aprobación.
3. El usuario que crea una reserva es el único que puede cancelarla. Un ADMIN no puede cancelar reservas ajenas.
4. La reserva debe comenzar al menos 1 hora después del momento de creación.
5. La reserva debe programarse como máximo a 15 días en el futuro.
6. El horario permitido es de lunes a viernes, de 08:00 a 17:00, hora local de la organización.
7. El intervalo completo debe quedar dentro del horario permitido; por tanto, puede terminar a las 17:00, pero no después.
8. No se permiten reservas que se solapen para el mismo recurso.
9. La cancelación solo se permite cuando faltan al menos 15 minutos para el inicio. Dentro de los últimos 15 minutos ya no se puede cancelar.
10. No hay periodos de mantenimiento. Un recurso indisponible se marca inactivo.

### Restricciones de calendario en Flutter
Flutter debe deshabilitar fechas no reservables (sábado, domingo, fechas anteriores al mínimo de anticipación y fechas posteriores al horizonte de 15 días) y no ofrecer horas fuera de 08:00–17:00 ni intervalos ocupados. La API debe volver a validar todas las reglas; el cliente no es autoridad de disponibilidad.

### Concurrencia y conflicto
Si dos solicitudes concurrentes intentan reservar intervalos solapados del mismo recurso:
- Solo una se confirma.
- La otra recibe una respuesta de conflicto controlada (HTTP 409).
- Flutter muestra un mensaje específico indicando que el recurso acaba de ser reservado.
- La pantalla refresca automáticamente la disponibilidad y representa el intervalo ocupado.

No basta con consultar disponibilidad antes de insertar. La garantía debe protegerse en la base de datos/transacción y verificarse con pruebas de concurrencia.

### Intervalos
El diseño inicial usa intervalos semiabiertos `[start, end)`, lo que permite reservas consecutivas sin solapamiento (por ejemplo, 10:00–11:00 y 11:00–12:00). La duración mínima y la granularidad de inicio/fin siguen pendientes.

## 7. Tiempo y zona horaria

- Zona de negocio: zona Centro de México, correspondiente a UTC-6 para la ubicación inicial.
- Identificador recomendado para la aplicación: `America/Mexico_City`.
- Persistir instantes en UTC y convertir a la zona de negocio al validar calendario/horario y al mostrar datos.
- Evitar codificar `-06:00` como única regla en todas las capas; utilizar reglas de zona horaria para que el comportamiento sea explícito y mantenible.
- La ley mexicana establece zonas horarias estándar y limita el horario estacional a municipios de la frontera norte. La sede de operación debe pertenecer a la zona Centro para utilizar `America/Mexico_City`.

## 8. Autenticación y sesión

- Habrá access token JWT y refresh token para USER y ADMIN.
- Requisito recibido: el JWT tendrá una vida de 2 días; al expirar, se utilizará el refresh token para obtener uno nuevo.
- Si falla la renovación por cualquier motivo (incluida falta de conectividad o una interrupción de la aplicación), la sesión local se elimina y el usuario se redirige al login.
- Flutter debe centralizar la renovación de tokens para evitar que varias peticiones disparen refresh concurrentes.
- Antes de iniciar el refresh, la app registra de forma persistente que hay una renovación en curso; al completarse correctamente guarda los nuevos tokens y limpia la marca.
- Si el proceso de la app es terminado por el sistema operativo durante el refresh, al siguiente inicio la presencia de esa marca indica una renovación incompleta: se limpian tokens y se redirige al login. La app no puede ejecutar código de logout mientras el proceso está terminado.
- Ante cualquier error de refresh mientras la app está activa, se limpian los tokens locales y se redirige al login.
- Los tokens deben almacenarse en almacenamiento seguro del dispositivo.
- La duración del refresh token, la rotación, revocación y estrategia ante reutilización de un refresh token quedan pendientes.
- Nota de seguridad: un access token con vigencia de 2 días tiene una ventana de exposición mayor que un JWT de vida corta. Se conserva como requisito indicado, pero se recomienda reconsiderar la duración antes de producción.

## 9. Experiencia de usuario y errores

### Loading
No habrá pantallas independientes de carga. Las operaciones asíncronas que bloqueen una acción mostrarán un overlay con animación encima de la pantalla actual. El overlay debe impedir interacciones duplicadas mientras la operación está en curso.

### Toasts
- Los errores generales utilizarán un mensaje genérico, sin exponer detalles internos ni información sensible.
- El conflicto de reserva (HTTP 409) es una excepción: mostrar mensaje específico, por ejemplo, “Este horario acaba de ser reservado. Actualizamos la disponibilidad”, y refrescar la pantalla.
- Si el refresh token falla, limpiar sesión y redirigir al login; no se mantiene una sesión que ya no pueda renovarse.

### Recurso no disponible
Si se intenta abrir un recurso inactivo, eliminado o inexistente, mostrar una pantalla centrada con SVG y mensaje de recurso no disponible. No dejar una pantalla rota ni un error de navegación sin gestionar.

## 10. Plataforma y arquitectura prevista

- Frontend: Flutter / Dart.
- Backend: NestJS / TypeScript.
- Base de datos: PostgreSQL **19.0** como versión mayor estable más reciente al 2026-12-03.
- Comunicación: API REST para el MVP.
- Repositorio: un único monorepo para todos los proyectos; ResourceHub utilizará `apps/mobile` y `apps/api`, con documentación versionada en `docs/`.
- No se creará un repositorio separado para frontend o backend.

## 11. Historias de usuario

| ID | Historia |
|---|---|
| US-01 | Iniciar sesión y mantener la sesión |
| US-02 | Explorar recursos activos |
| US-03 | Consultar detalle y disponibilidad |
| US-04 | Crear una reserva |
| US-05 | Consultar mis reservas e historial |
| US-06 | Cancelar una reserva propia |
| US-07 | Administrar recursos |
| US-08 | Registrarse y consultar/editar el perfil propio |
| US-09 | Administrar el rol de otro usuario |

Cada historia y sus tareas técnicas se rastrean en GitHub Issues. Ver `docs/github-backlog-index.md`.

## 12. Decisiones pendientes

1. Política de selección de rol en el registro: se recomienda que los registros públicos creen USER y que solo un ADMIN existente eleve a otra persona a ADMIN. Si se requiere registro ADMIN, debe haber invitación o bootstrap controlado.
2. Duración del refresh token y confirmación de que los 2 días aplican al access JWT.
3. Duración mínima de una reserva e incrementos permitidos para hora de inicio/fin (por ejemplo, cada 30 minutos).
4. Si el límite de 15 días aplica al inicio de la reserva o exige que el intervalo completo termine dentro de esos 15 días.
5. Si categorías y departamentos se cargan exclusivamente de manera manual/seed o si se necesita una herramienta de administración.
6. Confirmar si domicilio y teléfono son obligatorios en registro/perfil.
7. Confirmar si el formulario descrito como “crear una reserva” se refiere al alta/edición del recurso (nombre, categoría y ubicación). El modelo propuesto lo interpreta como formulario de recurso.
8. Confirmar si el listado de recursos del perfil ADMIN debe mostrar todos los recursos del sistema o solo los que dio de alta ese administrador.

## 13. Definition of Done del análisis

- [x] Problema, actores y objetivo del producto definidos.
- [x] Alcance de organización única definido.
- [x] Restricciones de calendario, cancelación y concurrencia documentadas.
- [x] Datos personales y campos controlados documentados.
- [x] Comportamiento de recursos inactivos/eliminados e historial documentado.
- [x] Manejo global de carga, errores y sesión documentado.
- [ ] Política de rol en el registro resuelta.
- [ ] Duración del refresh token y política de renovación resueltas.
- [ ] Duración mínima y granularidad de reserva resueltas.
- [ ] Catálogos y obligatoriedad de campos personales confirmados.
- [ ] Pantallas actualizadas revisadas.
