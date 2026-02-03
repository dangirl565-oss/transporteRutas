# 🛠️ Guía de Instalación - Sistema de Distribución

## 📋 Requisitos Previos

### Servidor Web
- **PHP 7.4+** con extensiones: PDO, MySQL, JSON, Session, cURL
- **MySQL 5.7+** o MariaDB 10.2+
- **Apache/Nginx** con mod_rewrite habilitado

### Para Namecheap Shared Hosting
- Plan de hosting con PHP y MySQL
- Acceso a cPanel o File Manager
- Capacidad de crear bases de datos

## 🚀 Instalación Paso a Paso

### 1. Preparar Archivos

#### Opción A: Desde GitHub
```bash
git clone https://github.com/tu-usuario/sistema-distribucion.git
cd sistema-distribucion
```

#### Opción B: Descarga Directa
1. Descargar ZIP desde GitHub
2. Extraer archivos
3. Subir vía FTP/File Manager

### 2. Configurar Base de Datos

#### En cPanel (Namecheap)
1. Ir a **MySQL Databases**
2. Crear base de datos: `tu_usuario_sistema_distribucion`
3. Crear usuario de BD con todos los permisos
4. Anotar credenciales

#### Importar Estructura
```sql
-- Ejecutar en phpMyAdmin o línea de comandos
mysql -u usuario -p tu_base_datos < database/schema.sql
mysql -u usuario -p tu_base_datos < database/add_kilometraje_system.sql
```

### 3. Configurar Aplicación

#### Copiar Archivos de Configuración
```bash
cp config/database.example.php config/database.php
cp .env.example .env
```

#### Editar config/database.php
```php
// Para producción, las credenciales se toman de .env automáticamente
// Solo editar si necesitas configuración específica
```

#### Editar .env
```env
# Base de datos (Namecheap)
DB_HOST=localhost
DB_NAME=tu_usuario_sistema_distribucion
DB_USER=tu_usuario_db
DB_PASS=tu_password_seguro

# URL de tu sitio
APP_URL=https://tu-dominio.com
APP_ENV=production
```

### 4. Ejecutar Instalación

#### Desde Línea de Comandos (Recomendado)
```bash
cd install/
php setup.php
```

#### Desde Navegador (Alternativo)
1. Subir `install/web_setup.php` temporalmente
2. Acceder a `https://tu-dominio.com/install/web_setup.php`
3. Seguir instrucciones
4. **ELIMINAR** archivo después de la instalación

### 5. Configurar Permisos

#### Linux/Unix
```bash
chmod 755 -R .
chmod 644 config/database.php
chmod 600 .env
chmod 755 api/
```

#### Windows/Namecheap
- Los permisos suelen estar configurados correctamente
- Verificar que PHP puede escribir en directorio de sesiones

## ✅ Verificación de Instalación

### 1. Acceso al Sistema
- **Admin**: `https://tu-dominio.com/admin_login.html`
- **Conductor**: `https://tu-dominio.com/conductor_login.html`

### 2. Credenciales Iniciales
- **Admin**: `admin` / `admin123`
- **Conductor**: Se crean desde el panel de admin

### 3. Funcionalidades a Probar
1. ✅ Login de administrador
2. ✅ Crear conductor y vehículo
3. ✅ Asignar ruta
4. ✅ Login de conductor
5. ✅ Confirmar entrega con kilometraje
6. ✅ Ver historial en admin

## 🔧 Configuración Avanzada

### Variables de Entorno (.env)

```env
# Aplicación
APP_ENV=production
APP_DEBUG=false
APP_URL=https://tu-dominio.com

# Base de datos
DB_HOST=localhost
DB_NAME=tu_base_datos
DB_USER=tu_usuario
DB_PASS=tu_password

# Seguridad
SESSION_LIFETIME=7200
SESSION_SECURE=true

# APIs externas
OSRM_API_URL=https://router.project-osrm.org

# Logs
LOG_LEVEL=error
LOG_FILE=logs/app.log
```

### Configuración de Apache (.htaccess)

El sistema incluye archivos `.htaccess` para:
- Redirecciones amigables
- Seguridad de archivos sensibles
- Compresión GZIP
- Cache de archivos estáticos

### Configuración de PHP

Configuraciones recomendadas en `php.ini`:
```ini
max_execution_time = 300
memory_limit = 256M
upload_max_filesize = 10M
post_max_size = 10M
session.gc_maxlifetime = 7200
```

## 🛡️ Seguridad

### Cambios Obligatorios Post-Instalación

1. **Cambiar Password de Admin**
   ```sql
   UPDATE admin_users SET password = ? WHERE username = 'admin';
   ```

2. **Eliminar Archivos de Instalación**
   ```bash
   rm -rf install/
   ```

3. **Configurar HTTPS**
   - Activar SSL en Namecheap
   - Forzar redirección HTTPS

4. **Proteger Archivos Sensibles**
   ```apache
   # .htaccess en config/
   <Files "*">
       Order Allow,Deny
       Deny from all
   </Files>
   ```

### Archivos a Proteger
- `config/database.php`
- `.env`
- `logs/`
- Scripts de instalación

## 📊 Base de Datos

### Estructura Principal
```sql
-- Tablas principales
choferes              # Información de conductores
vehiculos             # Vehículos con kilometraje
rutas                 # Rutas asignadas
ruta_kilometrajes     # Detalle de kilometraje
admin_users           # Usuarios administradores
conductor_users       # Credenciales de conductores
```

### Datos Iniciales
El sistema incluye:
- 34 ubicaciones con coordenadas GPS
- Usuario administrador por defecto
- Estructura completa de kilometraje

## 🔄 Migración desde Desarrollo

### Exportar Datos Locales
```bash
# Exportar estructura y datos
mysqldump -u root -p sistema_distribucion > backup_completo.sql

# Solo datos (sin estructura)
mysqldump -u root -p --no-create-info sistema_distribucion > solo_datos.sql
```

### Importar en Producción
```bash
# Importar en servidor de producción
mysql -u usuario -p base_produccion < backup_completo.sql
```

## 🐛 Solución de Problemas

### Error: "No se puede conectar a la base de datos"
1. Verificar credenciales en `.env`
2. Verificar que la BD existe
3. Verificar permisos del usuario de BD

### Error: "Sesión no válida"
1. Verificar configuración de sesiones PHP
2. Verificar permisos de directorio temporal
3. Verificar configuración HTTPS

### Error: "No se pueden cargar los mapas"
1. Verificar conexión a internet
2. Verificar que OSRM API está disponible
3. Verificar archivo `locations.json`

### Error: "No se guarda el kilometraje"
1. Verificar estructura de BD (tabla `ruta_kilometrajes`)
2. Verificar permisos de escritura
3. Verificar logs de PHP

## 📞 Soporte

### Logs del Sistema
- **PHP Errors**: `/logs/php_errors.log`
- **Apache Errors**: `/var/log/apache2/error.log`
- **MySQL Errors**: `/var/log/mysql/error.log`

### Información de Debug
```php
// Activar en desarrollo
ini_set('display_errors', 1);
error_reporting(E_ALL);
```

### Contacto
- **Issues**: GitHub Issues
- **Email**: soporte@tu-dominio.com
- **Documentación**: Ver carpeta `docs/`

## 🎯 Próximos Pasos

Después de la instalación exitosa:

1. **Configuración Inicial**
   - Cambiar passwords por defecto
   - Configurar información de la empresa
   - Revisar ubicaciones en `locations.json`

2. **Datos Maestros**
   - Registrar conductores
   - Registrar vehículos con kilometraje inicial
   - Configurar usuarios administradores adicionales

3. **Operación**
   - Crear primera ruta de prueba
   - Probar flujo completo conductor-admin
   - Verificar sistema de kilometraje

4. **Mantenimiento**
   - Configurar backups automáticos
   - Monitorear logs de errores
   - Actualizar sistema periódicamente

---

**¡Sistema listo para producción!** 🚀