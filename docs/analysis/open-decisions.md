# ResourceHub - Decisiones funcionales

No quedan decisiones funcionales abiertas para el MVP a fecha 2026-12-03.

## Reglas de reserva confirmadas

- Duración mínima: 30 minutos.
- No existe una duración máxima fija. El límite máximo es el cierre diario a las 17:00, por lo que depende de la hora de inicio elegida.
- El inicio y el fin se pueden seleccionar libremente con precisión de minutos; no se fuerza una cuadrícula de incrementos de 30 minutos.
- La hora de inicio debe ser al menos una hora posterior al momento de creación.
- El inicio debe quedar dentro de los siguientes 15 días.
- Toda reserva debe comenzar y terminar en la misma fecha local.
- Las reservas solo se permiten de lunes a viernes, 08:00–17:00, zona `America/Mexico_City`.
- Si el usuario requiere un recurso durante varios días, crea una reserva independiente por cada día.
- El fin debe ser mayor que el inicio, la duración debe ser de al menos 30 minutos y el fin no puede superar las 17:00.

## Ejemplo de límite diario y anticipación

- Si una reserva fue creada con anticipación para iniciar a las 12:00, puede terminar a las 17:00: máximo 5 horas.
- Si son las 12:00 en el momento de crear la reserva, el inicio más próximo permitido es 13:00 debido a la anticipación mínima de 1 hora. Ese día quedan como máximo 4 horas disponibles (13:00–17:00).

## Otras decisiones ya cerradas

- Registro público; toda cuenta nueva recibe USER.
- No hay selector de rol ni gestión de roles en la app. La promoción a ADMIN se realiza manualmente mediante un procedimiento controlado en la base de datos.
- Todos los campos personales son obligatorios: nombres, apellidos, domicilio, teléfono, correo y departamento.
- Los catálogos de departamentos/categorías se cargan manualmente; la app selecciona valores existentes.
- Horizonte: 15 días, medido por la fecha/hora de inicio de la reserva.
- Zona horaria: `America/Mexico_City`; los timestamps se guardan en UTC.
- Los recursos usan soft delete: status DELETED y deleted_at; la fila permanece en PostgreSQL.
- Las reservas conservan FK al recurso y snapshot JSONB inmutable.
- El perfil ADMIN lista todos los recursos ACTIVE e INACTIVE, pero no DELETED.
- Sesión: access JWT de 10 min, idle timeout de 30 min, absoluto de 8 h y refresh token rotativo.

## Seguridad

La política de sesión está justificada en [ADR-001](../decisions/ADR-001-session-management.md). La eliminación lógica de recursos está justificada en [ADR-002](../decisions/ADR-002-resource-soft-delete.md). Las reglas de intervalo de reserva están formalizadas en [ADR-003](../decisions/ADR-003-reservation-time-windows.md).
