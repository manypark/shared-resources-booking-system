# ResourceHub - Decisión de producto pendiente

Solo queda una decisión funcional por resolver antes de cerrar completamente el análisis:

| ID | Tema | Pregunta | Ejemplo de opciones |
|---|---|---|---|
| PD-01 | Duración y granularidad de la reserva | ¿Cuál es la duración mínima y qué incrementos se permiten al iniciar/finalizar? | Mínimo 30 o 60 minutos; inicio/fin cada 30 o 60 minutos |

## Decisiones ya cerradas

- Registro público; toda cuenta nueva se crea como USER.
- No hay selector de rol ni gestión de roles en la app. La promoción a ADMIN se hace manualmente mediante procedimiento controlado en base de datos.
- Todos los campos personales son obligatorios: nombres, apellidos, domicilio, teléfono, correo y departamento.
- Los catálogos de departamentos/categorías se cargan manualmente; la app selecciona valores existentes.
- El horizonte limita el inicio de la reserva a los próximos 15 días.
- Zona horaria: `America/Mexico_City`; los timestamps se guardan en UTC.
- Los recursos usan soft delete: status DELETED y deleted_at; el registro permanece en la base de datos.
- Las reservas conservan FK al recurso y snapshot JSONB inmutable.
- El perfil ADMIN lista todos los recursos ACTIVE e INACTIVE, pero no DELETED.
- Sesión: access JWT de 10 min, idle timeout de 30 min, absoluto de 8 h y refresh token rotativo.

## Fuente de seguridad

OWASP OAuth2 recomienda tokens de acceso de corta duración y proteger los refresh tokens con rotación o sender-constraining. OWASP Session Management indica rangos comunes de 15–30 min de inactividad para bajo riesgo y 4–8 h de timeout absoluto para una jornada de oficina. ResourceHub adopta 10 min / 30 min / 8 h como política concreta del producto.
