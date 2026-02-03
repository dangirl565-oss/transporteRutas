# Sistema de Login y Gestión de Usuarios Administradores

## Resumen
Se ha implementado un sistema completo de autenticación y gestión de usuarios administradores para el sistema de distribución.

## Características Implementadas

### 1. Login de Administradores ✅
- Página de login dedicada (`admin_login.html`)
- Autenticación con usuario y contraseña
- Contraseñas hasheadas con bcrypt
- Sesiones PHP seguras
- Redirección automática si no hay sesión

### 2. Gestión de Usuarios ✅
- Módulo completo en la barra lateral
- Crear nuevos usuarios administradores
- Editar usuarios existentes
- Eliminar usuarios
- Cambiar contraseñas
- Activar/desactivar usuarios

### 3. Roles y Permisos ✅
- **Super Administrador**: Acceso completo
- **Administrador**: Acceso estándar
- No se puede eliminar el último superadmin
- No se puede eliminar el propio usuario

## Archivos Creados

### Base de Datos
- `database/create_admin_users.sql` - Script SQL para crear tabla
- `create_admin_table.php` - Script PHP para ejecutar setup
- `setup_admin_users.php` - Script de configuración completo

### Frontend
- `admin_login.html` - Página de login para administradores
- `assets/js/admin_auth.js` - Verificación de sesión
- `assets/js/admin_users.js` - Gestión de usuarios
- Estilos agregados a `assets/css/styles.css`

### Backend (API)
- `api/admin_login.php` - Autenticación
- `api/admin_check_session.php` - Verificar sesión activa
- `api/admin_logout.php` - Cerrar sesión
- `api/admin_users.php` - CRUD de usuarios (GET, POST, PUT, DELETE)

### Modificaciones
- `index.html` - Agregado módulo y modales
- Barra lateral - Agregados items "Usuarios Administradores" y "Cerrar Sesión"

## Estructura de la Tabla

```sql
admin_users
├── id (INT, PRIMARY KEY)
├── username (VARCHAR(50), UNIQUE)
├── password (VARCHAR(255), HASHED)
├── full_name (VARCHAR(100))
├── email (VARCHAR(100))
├── role (VARCHAR(20): 'admin' | 'superadmin')
├── status (ENUM: 'active' | 'inactive')
├── last_login (DATETIME)
├── created_at (TIMESTAMP)
└── updated_at (TIMESTAMP)
```

## Credenciales Por Defecto

```
Usuario: admin
Contraseña: admin123
Rol: superadmin
```

⚠️ **IMPORTANTE**: Cambiar la contraseña después del primer login

## Flujo de Uso

### Primer Acceso

1. Ir a: `http://localhost/adTransporteRutasDici/admin_login.html`
2. Ingresar credenciales por defecto
3. Click en "Iniciar Sesión"
4. Redirige automáticamente a `index.html`

### Gestionar Usuarios

1. En el sistema, click en "Usuarios Administradores" en la barra lateral
2. Ver lista de usuarios existentes
3. Click en "Agregar Usuario" para crear nuevo
4. Click en ícono de editar para modificar
5. Click en ícono de eliminar para borrar

### Cerrar Sesión

1. Click en "Cerrar Sesión" en la barra lateral
2. Confirmar acción
3. Redirige a `admin_login.html`

## Seguridad Implementada

### Contraseñas
- ✅ Hasheadas con `password_hash()` (bcrypt)
- ✅ Mínimo 6 caracteres
- ✅ No se almacenan en texto plano
- ✅ No se muestran en respuestas API

### Sesiones
- ✅ Sesiones PHP con `session_start()`
- ✅ Verificación en cada carga de página
- ✅ Timeout automático (configuración PHP)
- ✅ Destrucción completa al cerrar sesión

### API
- ✅ Verificación de sesión en todos los endpoints
- ✅ Respuesta 401 si no hay sesión
- ✅ Validación de datos de entrada
- ✅ Sanitización de inputs

### Protecciones
- ✅ No se puede eliminar el propio usuario
- ✅ No se puede eliminar el último superadmin
- ✅ Usuarios inactivos no pueden hacer login
- ✅ Verificación de usuario único al crear

## API Endpoints

### POST /api/admin_login.php
Autenticar usuario administrador

**Request:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login exitoso",
  "user": {
    "id": 1,
    "username": "admin",
    "full_name": "Administrador Principal",
    "role": "superadmin"
  }
}
```

### GET /api/admin_check_session.php
Verificar sesión activa

**Response:**
```json
{
  "logged_in": true,
  "user": {
    "id": 1,
    "username": "admin",
    "full_name": "Administrador Principal",
    "role": "superadmin"
  }
}
```

### GET /api/admin_logout.php
Cerrar sesión

**Response:**
```json
{
  "success": true,
  "message": "Sesión cerrada exitosamente"
}
```

### GET /api/admin_users.php
Obtener todos los usuarios

**Response:**
```json
{
  "success": true,
  "users": [
    {
      "id": 1,
      "username": "admin",
      "full_name": "Administrador Principal",
      "email": "admin@sistema.com",
      "role": "superadmin",
      "status": "active",
      "last_login": "2026-01-20 15:30:00",
      "created_at": "2026-01-20 10:00:00"
    }
  ]
}
```

### POST /api/admin_users.php
Crear nuevo usuario

**Request:**
```json
{
  "username": "usuario1",
  "password": "password123",
  "full_name": "Usuario Uno",
  "email": "usuario1@sistema.com",
  "role": "admin",
  "status": "active"
}
```

### PUT /api/admin_users.php
Actualizar usuario

**Request:**
```json
{
  "id": 2,
  "full_name": "Usuario Uno Actualizado",
  "email": "nuevo@email.com",
  "password": "nuevapassword",
  "role": "admin",
  "status": "active"
}
```

### DELETE /api/admin_users.php
Eliminar usuario

**Request:**
```json
{
  "id": 2
}
```

## Interfaz de Usuario

### Página de Login
- Diseño moderno con gradientes
- Iconos Font Awesome
- Animaciones suaves
- Mensajes de error claros
- Loading spinner durante autenticación

### Módulo de Gestión
- Tabla responsive con todos los usuarios
- Badges de colores para roles y estados
- Botones de acción (editar/eliminar)
- Modal para agregar/editar usuarios
- Validaciones en tiempo real

### Barra Lateral
- Nuevo item "Usuarios Administradores" con ícono de escudo
- Nuevo item "Cerrar Sesión" al final
- Iconos consistentes con el resto del sistema

## Validaciones

### Al Crear Usuario
- ✅ Username requerido y único
- ✅ Password requerido (mínimo 6 caracteres)
- ✅ Nombre completo requerido
- ✅ Email opcional pero validado si se proporciona
- ✅ Rol requerido (admin o superadmin)
- ✅ Estado requerido (active o inactive)

### Al Editar Usuario
- ✅ ID requerido
- ✅ Password opcional (mantiene actual si no se proporciona)
- ✅ Validación de longitud si se cambia password
- ✅ Verificación de permisos

### Al Eliminar Usuario
- ✅ No se puede eliminar el propio usuario
- ✅ No se puede eliminar el último superadmin
- ✅ Confirmación requerida

## Comandos Útiles

### Crear/Recrear Tabla
```bash
php create_admin_table.php
```

### Verificar Usuarios
```sql
SELECT * FROM admin_users;
```

### Resetear Contraseña Manualmente
```sql
-- Contraseña: admin123
UPDATE admin_users 
SET password = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi' 
WHERE username = 'admin';
```

### Crear Usuario Manualmente
```sql
INSERT INTO admin_users (username, password, full_name, email, role) 
VALUES ('nuevo', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Nuevo Usuario', 'nuevo@email.com', 'admin');
```

## Solución de Problemas

### No puedo hacer login - "Usuario o contraseña incorrectos"
**Problema**: El hash de contraseña en la base de datos no coincide con la contraseña esperada.

**Solución**:
1. Ejecutar el script de diagnóstico:
   ```bash
   php test_admin_login.php
   ```
2. El script verificará el hash actual y ofrecerá actualizarlo
3. Responder 's' cuando pregunte si quieres actualizar
4. Intentar login nuevamente con: admin / admin123

**Causa**: El script `create_admin_table.php` original tenía un hash hardcodeado incorrecto. Esto ya fue corregido.

### No puedo hacer login - Otros casos
1. Verificar que la tabla existe: `SHOW TABLES LIKE 'admin_users';`
2. Verificar que el usuario existe: `SELECT * FROM admin_users WHERE username = 'admin';`
3. Recrear tabla: `php create_admin_table.php`
4. Verificar que WAMP esté corriendo

### Redirige constantemente al login
1. Verificar que las sesiones PHP estén habilitadas
2. Verificar permisos de carpeta de sesiones
3. Revisar configuración de cookies en navegador
4. Probar en modo incógnito

### No puedo eliminar un usuario
1. Verificar que no sea tu propio usuario
2. Verificar que no sea el último superadmin
3. Revisar consola del navegador para errores

### Olvidé la contraseña
1. Ejecutar: `php create_admin_table.php`
2. Esto recreará el usuario admin con contraseña admin123

## Mejoras Futuras Sugeridas

1. **Recuperación de Contraseña**
   - Sistema de reset por email
   - Tokens temporales

2. **Autenticación de Dos Factores**
   - Código por SMS o email
   - Aplicación autenticadora

3. **Logs de Auditoría**
   - Registrar todas las acciones
   - Historial de cambios

4. **Permisos Granulares**
   - Permisos por módulo
   - Roles personalizados

5. **Sesiones Múltiples**
   - Ver sesiones activas
   - Cerrar sesiones remotas

6. **Políticas de Contraseña**
   - Expiración de contraseñas
   - Historial de contraseñas
   - Complejidad configurable

## Conclusión

✅ Sistema de login y gestión de usuarios administradores completamente funcional e integrado en el sistema de distribución. Los administradores ahora tienen control total sobre quién puede acceder al sistema y con qué permisos.

**Próximo paso**: Cambiar la contraseña por defecto después del primer login.
