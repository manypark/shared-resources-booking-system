# Procedimiento manual para promover una cuenta a ADMIN

## Propósito

Las cuentas creadas mediante registro público reciben siempre el rol USER. No existe selector de rol, pantalla de administración de roles ni endpoint de promoción en el MVP.

El responsable del sistema puede promover manualmente una cuenta previamente registrada.

## Procedimiento operativo

1. La persona crea su cuenta normalmente desde la app.
2. Confirma al responsable el correo exacto asociado a su cuenta.
3. El responsable verifica que ese usuario es el destinatario correcto.
4. Se ejecuta una operación manual controlada en PostgreSQL, dentro de una transacción, que cambia únicamente ese usuario de USER a ADMIN.
5. Se verifica que exactamente una fila haya sido actualizada.
6. Se revocan las sesiones/refresh-token families activas de esa cuenta, de modo que la siguiente autenticación emita tokens/claims con el nuevo rol.
7. Se registra quién solicitó y ejecutó la promoción, cuándo se realizó y a qué cuenta se aplicó. Nunca se registran tokens ni contraseñas.

## Protección

- No exponer esta operación en la API de registro.
- No aceptar un campo role del cliente en POST /auth/register.
- Aplicar least privilege: toda cuenta nueva es USER.
- No modificar roles desde Flutter.
- Proteger el acceso a la base de datos con credenciales administrativas fuera de la app.
- No guardar contraseñas ni tokens en el registro de cambios.

## SQL

El SQL ejecutable se añadirá después de definir el esquema final y el nombre exacto de la tabla/columna de roles. No debe ejecutarse una instrucción genérica sobre una tabla supuesta. La operación final tendrá que filtrar por correo único y rol actual USER, ejecutarse en transacción y comprobar el número de filas afectadas.

## Rollback

La reversión se realiza mediante la operación controlada inversa, después de verificar la cuenta, y revocando también sus sesiones activas.
