# Creación Automática de Usuarios Conductores

## Descripción
El sistema ahora crea, actualiza y elimina automáticamente los usuarios conductores cuando se gestionan choferes desde la interfaz de administración.

## Funcionalidad Implementada

### 1. Creación Automática
Cuando se crea un nuevo chofer:
- ✅ Se crea automáticamente un usuario en `conductor_users`
- ✅ Username = cédula del chofer
- ✅ Password = últimos 4 dígitos de la cédula

**Ejemplo:**
```
Chofer creado:
- Nombre: Juan Pérez
- Cédula: 20479662

Usuario conductor creado automáticamente:
- Username: 20479662
- Password: 9662
```

### 2. Actualización Automática
Cuando se modifica la cédula de un chofer:
- ✅ Se actualiza automáticamente el username
- ✅ Se actualiza automáticamente la password
- ✅ Ambos se basan en la nueva cédula

**Ejemplo:**
```
Cédula anterior: 20479662
Cédula nueva: 12345678

Usuario actualizado:
- Nuevo Username: 12345678
- Nueva Password: 5678
```

### 3. Eliminación Automática
Cuando se elimina un chofer:
- ✅ Se elimina automáticamente su usuario conductor
- ✅ Previene usuarios huérfanos en la base de datos

## Archivos Modificados

### `models/Chofer.php`
Agregados tres métodos privados:

1. **`createConductorUser()`**
   - Se ejecuta automáticamente después de crear un chofer
   - Genera username y password basados en la cédula
   - Usa `ON DUPLICATE KEY UPDATE` para evitar errores si ya existe

2. **`updateConductorUser($old_cedula)`**
   - Se ejecuta automáticamente cuando cambia la cédula
   - Actualiza username y password en `conductor_users`
   - Recibe la cédula anterior como parámetro (para referencia)

3. **Modificado `delete()`**
   - Ahora elimina el usuario conductor antes de eliminar el chofer
   - Mantiene la integridad referencial

### `api/choferes.php`
Modificado el caso POST para devolver información del usuario creado:
```json
{
  "message": "Chofer creado exitosamente",
  "id": 28,
  "username": "12345678",
  "password": "5678"
}
```

## Reglas de Negocio

### Generación de Credenciales
- **Username**: Siempre es la cédula completa
- **Password**: Siempre son los últimos 4 dígitos de la cédula
- **Hash**: Se usa `password_hash()` con `PASSWORD_DEFAULT` (bcrypt)

### Seguridad
- Las contraseñas se almacenan hasheadas en la base de datos
- El API devuelve la contraseña en texto plano solo al crear (para informar al administrador)
- Los conductores pueden cambiar su contraseña desde su perfil (funcionalidad futura)

### Validaciones
- Si un chofer no puede ser eliminado (está asignado a vehículos), tampoco se elimina su usuario
- Si falla la creación del usuario, el chofer se crea de todas formas (no es crítico)
- La actualización del usuario es silenciosa (no afecta el resultado de la actualización del chofer)

## Testing

### Test Automatizado
```bash
php test_auto_conductor_user.php
```

**Resultado esperado:**
```
✅ Chofer creado con ID: 28
✅ Usuario conductor creado automáticamente
✅ Chofer actualizado
✅ Usuario conductor actualizado automáticamente
✅ La nueva contraseña es correcta
✅ Chofer eliminado
✅ Usuario conductor eliminado automáticamente
```

### Test Manual en Interfaz

#### Crear Chofer
1. Ir a módulo "Choferes"
2. Hacer clic en "Agregar Chofer"
3. Llenar datos:
   - Nombre: Test
   - Apellido: Usuario
   - Cédula: 99887766
4. Guardar
5. Verificar en base de datos:
```sql
SELECT * FROM conductor_users WHERE chofer_id = [ID_CREADO];
```

#### Actualizar Cédula
1. Editar el chofer creado
2. Cambiar cédula a: 11223344
3. Guardar
4. Verificar en base de datos:
```sql
SELECT username FROM conductor_users WHERE chofer_id = [ID];
-- Debe mostrar: 11223344
```

#### Probar Login
1. Ir a vista conductor: `conductor_login.html`
2. Intentar login con:
   - Usuario: 11223344
   - Contraseña: 3344
3. Debe permitir acceso

#### Eliminar Chofer
1. Eliminar el chofer de prueba
2. Verificar en base de datos:
```sql
SELECT * FROM conductor_users WHERE chofer_id = [ID];
-- No debe devolver resultados
```

## Migración de Choferes Existentes

Los choferes que ya existían antes de esta implementación ya tienen sus usuarios creados (se ejecutó `setup_conductor_login.php` anteriormente).

Si necesitas recrear usuarios para todos los choferes:
```sql
-- Limpiar usuarios existentes (opcional)
TRUNCATE TABLE conductor_users;

-- Ejecutar script de setup
php setup_conductor_login.php
```

## Notas Importantes

1. **Cédulas Únicas**: El sistema asume que las cédulas son únicas. Si dos choferes tienen la misma cédula, habrá conflicto de usuarios.

2. **Contraseñas Débiles**: Los últimos 4 dígitos de la cédula son fáciles de adivinar. Considera implementar:
   - Cambio de contraseña obligatorio en primer login
   - Opción para que conductores cambien su contraseña
   - Contraseñas más complejas generadas aleatoriamente

3. **Notificación**: Considera agregar una notificación visual en la interfaz cuando se crea un chofer, mostrando las credenciales generadas.

4. **Logging**: Los cambios en usuarios conductores no se registran actualmente. Considera agregar logs de auditoría.

## Próximas Mejoras Sugeridas

1. **Cambio de Contraseña**: Permitir que conductores cambien su contraseña desde su perfil
2. **Recuperación de Contraseña**: Sistema para resetear contraseña olvidada
3. **Notificación en UI**: Mostrar credenciales al administrador cuando crea un chofer
4. **Validación de Cédula**: Verificar formato y unicidad antes de crear
5. **Logs de Auditoría**: Registrar cambios en usuarios conductores
6. **Contraseñas Más Seguras**: Generar contraseñas aleatorias más robustas

## Compatibilidad

- ✅ Compatible con choferes existentes
- ✅ No requiere cambios en la base de datos
- ✅ No afecta funcionalidad existente
- ✅ Retrocompatible con usuarios creados manualmente

## Soporte

Si un conductor no puede hacer login después de crear/actualizar su chofer:
1. Verificar que existe en `conductor_users`
2. Verificar que el username coincide con la cédula
3. Probar con los últimos 4 dígitos de la cédula como password
4. Si persiste, recrear manualmente:
```sql
INSERT INTO conductor_users (chofer_id, username, password) 
VALUES ([ID], '[CEDULA]', '[PASSWORD_HASH]')
ON DUPLICATE KEY UPDATE username = '[CEDULA]', password = '[PASSWORD_HASH]';
```
