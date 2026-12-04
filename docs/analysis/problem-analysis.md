# ResourceHub - Análisis funcional aprobado

**Última actualización:** 2026-12-03  
**Estado:** Análisis funcional aprobado; queda pendiente definir duración mínima y granularidad de reserva.  
**Repositorio:** monorepo único `manypark/shared-resources-booking-system`

## 1. Descripción del producto

ResourceHub es una aplicación móvil Flutter respaldada por una API NestJS y una única base PostgreSQL. Permite que un grupo selecto de usuarios encuentre recursos compartidos y reserve intervalos dentro del horario laboral de la organización. No habrá multitenancy: todos pertenecen a una única instancia.

## 2. Actores y permisos

| Capacidad | USER | ADMIN |
|---|---:|---:|
| Registrarse e iniciar sesión | Sí | Sí |
| Consultar/editar su propio perfil | Sí | Sí |
| Consultar recursos activos | Sí | Sí |
| Crear y consultar sus reservas | Sí | Sí |
| Cancelar sus propias reservas elegibles | Sí | Sí |
| Cancelar reservas de otras personas | No | No |
| Crear/editar/desactivar/eliminar recursos | No | Sí |
| Consultar recursos activos e inactivos en su perfil | No | Sí |
| Cambiar roles desde la app | No | No |

La autorización se aplica en NestJS. Ocultar acciones en Flutter no es una medida de seguridad.

## 3. Registro, usuarios y roles

- El registro será accesible desde la app para las personas que tengan acceso a ella.
- Toda cuenta nueva recibe el rol `USER` por defecto.
- El formulario de registro **no muestra selector de rol**.
- No habrá pantalla ni endpoint de la app para cambiar roles en el MVP.
- La promoción de una cuenta a `ADMIN` se realiza manualmente por el responsable del sistema mediante un procedimiento controlado en la base de datos, después de que la cuenta se haya registrado.
- El usuario no puede cambiar su propio rol.
- El rol se muestra como solo lectura en el perfil.
- El correo debe ser único.
- La autenticación requiere contraseña; nunca se devuelve ni almacena en texto plano.

## 4. Datos personales

Todos los campos del perfil son obligatorios:

- Nombre(s)
- Apellidos
- Domicilio
- Teléfono
- Correo electrónico
- Departamento (selección de un catálogo cerrado)
- Rol (asignado por el sistema; solo lectura en la app)

El registro también solicita contraseña y confirmación. Cada usuario puede consultar y modificar sus propios datos personales, excepto el rol.

## 5. Catálogos controlados

### Departamentos
- Se elige de un catálogo cerrado.
- El responsable del sistema carga/actualiza las opciones manualmente en el sistema/base de datos.
- No habrá texto libre ni pantalla de administración de departamentos en el MVP.

### Categorías de recursos
- Se cargan manualmente como datos maestros.
- El formulario de recurso permite seleccionar una categoría existente; nunca escribir una categoría nueva.
- Cada categoría se asocia a un SVG predefinido (Sala → SVG de sala; Vehículo → SVG de vehículo).
- El SVG se resuelve mediante la categoría; no se sube una imagen por recurso.
- No habrá pantalla de administración de categorías en el MVP.

## 6. Recursos

- Los recursos son dados de alta y administrados por un ADMIN.
- Campos: nombre, categoría y ubicación condicional.
- Si la categoría es Sala, se muestra ubicación como campo opcional. Para otras categorías no se muestra ni se envía.
- El campo capacidad queda eliminado de UI, API, dominio y persistencia.
- El recurso tiene tres estados: `ACTIVE`, `INACTIVE` y `DELETED`.
- `ACTIVE`: aparece en el catálogo de usuarios y puede reservarse.
- `INACTIVE`: aparece en el panel ADMIN pero no acepta nuevas reservas.
- `DELETED`: no aparece en el catálogo ni en la lista admin; el detalle se muestra como no disponible.
- No existen periodos de mantenimiento; un recurso temporalmente no disponible se marca INACTIVE.
- La misma pantalla sirve para crear y editar. En edición se precargan los datos y aparece el botón Eliminar.
- El perfil ADMIN muestra todos los recursos ACTIVE e INACTIVE, creados por cualquier administrador; excluye DELETED.

## 7. Eliminación de recursos e historial

**Decisión para el MVP: eliminación lógica (soft delete), no borrado físico de la fila.**

El botón **Eliminar** cambia el estado del recurso a `DELETED` y establece `deleted_at`. La fila sigue existiendo en PostgreSQL, pero:
- No aparece en el catálogo de usuarios.
- No aparece en la lista admin de recursos activos/inactivos.
- No acepta nuevas reservas.
- Las reservas existentes conservan su relación con el recurso y el historial no se rompe.

### Modelo de datos recomendado

`resources`:
- `id`
- datos del recurso
- `status` = `ACTIVE | INACTIVE | DELETED`
- `deleted_at TIMESTAMPTZ NULL`

`reservations`:
- `resource_id NOT NULL` con FK a `resources.id` y `ON DELETE RESTRICT` para impedir borrado físico accidental.
- `resource_snapshot JSONB NOT NULL`, con los datos de presentación tal como eran al reservar: nombre, categoría (id y etiqueta), clave del SVG y ubicación si aplica.

La instantánea se captura al crear la reserva y no se modifica. El historial se presenta desde `resource_snapshot`, así que un cambio posterior en nombre/categoría/ubicación no reescribe el pasado.

La API `DELETE /admin/resources/:id` hará un **soft delete** (actualización de estado), no un `DELETE FROM`. No será necesario poner `resource_id` en NULL ni limpiar referencias de reservas. Un borrado físico, si algún día fuera necesario por retención de datos, deberá ser un proceso de mantenimiento separado y explícito; no forma parte del MVP.

## 8. Reservas

1. Una reserva pertenece al usuario autenticado que la crea y al recurso seleccionado.
2. Se confirma inmediatamente; no existe aprobación ni estado pendiente.
3. Solo el creador puede cancelarla. Un ADMIN no puede cancelar reservas ajenas.
4. La hora de inicio debe estar al menos 1 hora después del momento actual.
5. La hora de inicio debe estar dentro de los siguientes 15 días.
6. El horario permitido es lunes a viernes, 08:00–17:00 en la zona de negocio.
7. El intervalo completo debe quedar dentro del horario; puede terminar a las 17:00, no después.
8. No se permiten intervalos solapados para el mismo recurso.
9. El creador puede cancelar mientras falten al menos 15 minutos para el inicio. Dentro de los últimos 15 minutos no puede cancelar.
10. Un recurso INACTIVE o DELETED no acepta nuevas reservas.

### Calendario Flutter
Flutter deshabilita sábados y domingos, fechas anteriores al margen de una hora y posteriores al horizonte de 15 días; solo ofrece intervalos dentro de lunes-viernes 08:00–17:00 y slots no ocupados. La API vuelve a validar cada regla; Flutter no es la autoridad.

### Concurrencia y conflicto
Si dos solicitudes concurrentes intentan reservar intervalos solapados del mismo recurso, solo una se confirma y la otra obtiene HTTP 409. Flutter muestra un mensaje específico de que el horario acaba de ser reservado y actualiza automáticamente la disponibilidad. La garantía debe estar en la transacción/persistencia y probarse con concurrencia; no basta una consulta previa.

### Intervalos
Se usarán intervalos semiabiertos `[start, end)`, lo que permite reservas contiguas sin solapamiento. La duración mínima y la granularidad de inicio/fin siguen pendientes.

## 9. Tiempo y zona horaria

- Zona de negocio: `America/Mexico_City` (zona Centro, UTC-6).
- Persistir instantes en UTC.
- Convertir a la zona de negocio para aplicar horario laboral y mostrar fechas.
- No codificar únicamente el desplazamiento fijo `-06:00` en la lógica.

## 10. Autenticación y sesión

OWASP no prescribe un TTL numérico universal para JWT ni refresh tokens. Recomienda access tokens de corta duración, protección de refresh tokens mediante rotación o sender-constraining y expiraciones idle/absolute en servidor. Su guía de Session Management menciona rangos usuales de 15–30 minutos de inactividad para aplicaciones de bajo riesgo y 4–8 horas de timeout absoluto para una jornada de oficina.

### Política adoptada para ResourceHub
- **Access JWT:** 10 minutos.
- **Timeout por inactividad:** 30 minutos desde la última actividad autenticada, controlado en el servidor.
- **Duración absoluta de sesión:** 8 horas desde el inicio de sesión, aunque haya actividad.
- **Refresh token:** permite renovar el access JWT dentro de esos límites; se rota en cada renovación.
- El refresh token anterior se invalida inmediatamente. Si se detecta reutilización de un token ya rotado, se revoca la familia/sesión afectada.
- La revocación de sesión se mantiene en el servidor.
- Logout revoca la sesión/refresh token.
- Flutter guarda tokens en almacenamiento seguro.
- El refresh se centraliza para que varias peticiones concurrentes esperen una sola renovación.
- Ante cualquier fallo de refresh, incluso conectividad, Flutter limpia la sesión y redirige al login, según el requisito del producto.
- Antes de iniciar el refresh, Flutter registra persistentemente una marca de renovación en curso. Si el proceso se termina durante la renovación, el siguiente inicio detecta la marca, limpia tokens y vuelve al login.
- El backend aplica las expiraciones idle/absolute; Flutter refleja el cierre de sesión.

Los valores 10 min / 30 min / 8 h son la política elegida para el proyecto, no cifras fijas prescritas por OWASP. Se alinean con sus recomendaciones de tokens de acceso cortos y rangos genéricos de sesión.

## 11. Experiencia de usuario y errores

### Loading
No habrá pantallas de carga independientes. Las operaciones bloqueantes muestran un overlay animado sobre la pantalla actual e impiden interacciones duplicadas.

### Toasts
- Error general: toast genérico sin detalles internos ni datos sensibles.
- Conflicto de reserva HTTP 409: mensaje específico (“Este horario acaba de ser reservado. Actualizamos la disponibilidad”) y refresco automático de slots.
- Fallo de refresh token: limpiar sesión y navegar al login.

### Recurso no disponible
Si se abre un recurso INACTIVE, DELETED o inexistente, mostrar Resource Unavailable con SVG y mensaje centrado.

## 12. Tecnología y estructura

- Frontend: Flutter / Dart.
- Backend: NestJS / TypeScript.
- Base de datos: PostgreSQL 19.0 (baseline del proyecto al 2026-12-03).
- API REST.
- Un único monorepo para los 10 microproyectos.
- ResourceHub utilizará `apps/mobile` y `apps/api`.
- Documentación en archivos Markdown versionados dentro de `docs/`; no se utilizará GitHub Wiki.

## 13. Historias de usuario

| ID | Historia |
|---|---|
| US-01 | Iniciar sesión y mantener sesión segura |
| US-02 | Explorar recursos activos |
| US-03 | Consultar detalle y disponibilidad |
| US-04 | Crear una reserva |
| US-05 | Consultar mis reservas e historial |
| US-06 | Cancelar una reserva propia |
| US-07 | Administrar recursos |
| US-08 | Registrarse y consultar/editar el perfil propio |

La asignación de ADMIN se realiza mediante un procedimiento manual controlado y no es una capacidad dentro de la app.

## 14. Decisión pendiente

Solo queda por resolver la duración mínima de una reserva y la granularidad permitida para los horarios de inicio/fin (por ejemplo, incrementos de 30 minutos).

## 15. Definition of Done del análisis

- [x] Problema, actores y alcance definidos.
- [x] Registro público crea USER por defecto; no existe selector de rol.
- [x] Promoción a ADMIN fuera de la app mediante procedimiento manual.
- [x] Todos los campos personales son obligatorios.
- [x] Catálogos de departamentos y categorías se cargan manualmente.
- [x] Recursos con estados ACTIVE/INACTIVE/DELETED.
- [x] Eliminación lógica e historial persistente.
- [x] Restricciones de calendario, cancelación y concurrencia documentadas.
- [x] Access/refresh y expiración de sesión documentados.
- [x] Dirección visual de pantallas aprobada; registro sin selector de rol.
- [ ] Duración mínima y granularidad de reserva definidas.
