# 🚀 Guía de Despliegue - GitHub y Namecheap

## 📋 Preparación para Despliegue

El sistema ha sido acondicionado para despliegue en GitHub y hosting de Namecheap con las siguientes mejoras:

### ✅ Archivos de Configuración
- `.gitignore` - Excluye archivos sensibles y de desarrollo
- `.env.example` - Plantilla de variables de entorno
- `config/database.example.php` - Configuración de BD con detección automática de entorno
- `.htaccess` - Configuración de seguridad y rendimiento para Apache

### ✅ Scripts de Instalación
- `install/setup.php` - Instalación desde línea de comandos
- `install/web_setup.php` - Instalación desde navegador (temporal)
- `install/README.md` - Guía detallada de instalación

### ✅ Documentación
- `README.md` - Documentación principal del proyecto
- `DEPLOYMENT.md` - Esta guía de despliegue

### ✅ Seguridad
- Protección de archivos sensibles con `.htaccess`
- Detección automática de entorno (desarrollo/producción)
- Variables de entorno para credenciales
- Configuración de headers de seguridad

## 🔧 Configuración para GitHub

### 1. Preparar Repositorio
```bash
# Inicializar repositorio
git init

# Agregar archivos
git add .

# Commit inicial
git commit -m "Initial commit - Sistema de Distribución v1.0"

# Conectar con GitHub
git remote add origin https://github.com/tu-usuario/sistema-distribucion.git
git branch -M main
git push -u origin main
```

### 2. Configurar Secrets (GitHub Actions - Opcional)
Si planeas usar CI/CD, configura estos secrets:
- `DB_HOST`
- `DB_NAME`
- `DB_USER`
- `DB_PASS`
- `FTP_HOST`
- `FTP_USER`
- `FTP_PASS`

## 🌐 Configuración para Namecheap

### 1. Preparar Hosting
1. **Activar SSL** en cPanel
2. **Crear base de datos** MySQL
3. **Anotar credenciales** de BD

### 2. Subir Archivos

#### Opción A: Git Clone (si está disponible)
```bash
cd public_html
git clone https://github.com/tu-usuario/sistema-distribucion.git .
```

#### Opción B: FTP/File Manager
1. Descargar ZIP desde GitHub
2. Extraer archivos
3. Subir a `public_html/` vía File Manager

### 3. Configurar Base de Datos

#### En phpMyAdmin
```sql
-- Importar estructura principal
SOURCE database/schema.sql;

-- Importar sistema de kilometraje
SOURCE database/add_kilometraje_system.sql;
```

#### O desde cPanel > MySQL Databases
1. Importar `database/schema.sql`
2. Importar `database/add_kilometraje_system.sql`

### 4. Configurar Variables de Entorno

#### Crear archivo .env
```bash
# En File Manager, crear archivo .env
cp .env.example .env
```

#### Editar .env con credenciales reales
```env
# Base de datos (Namecheap)
DB_HOST=localhost
DB_NAME=tu_usuario_sistema_distribucion
DB_USER=tu_usuario_db
DB_PASS=tu_password_seguro

# URL de tu sitio
APP_URL=https://tu-dominio.com
APP_ENV=production
APP_DEBUG=false
```

### 5. Configurar Database.php
```bash
# Copiar archivo de configuración
cp config/database.example.php config/database.php
```

**Nota:** No necesitas editar `database.php` ya que detecta automáticamente el entorno y usa las variables de `.env`

### 6. Ejecutar Instalación

#### Opción A: Línea de Comandos (SSH)
```bash
cd install/
php setup.php
```

#### Opción B: Navegador Web
1. Acceder temporalmente a `https://tu-dominio.com/install/web_setup.php`
2. Seguir instrucciones
3. **ELIMINAR** archivo después de la instalación

### 7. Configurar Permisos
```bash
# Si tienes acceso SSH
chmod 755 -R .
chmod 644 config/database.php
chmod 600 .env
```

## 🛡️ Seguridad Post-Despliegue

### 1. Cambios Obligatorios
- [ ] Cambiar password del administrador por defecto
- [ ] Eliminar archivos de instalación: `rm -rf install/`
- [ ] Verificar que `.env` no sea accesible públicamente
- [ ] Activar HTTPS y forzar redirección

### 2. Archivos a Proteger
Los siguientes archivos están protegidos por `.htaccess`:
- `config/database.php`
- `.env`
- `*.md` (documentación)
- `*.log` (logs)
- Directorios: `config/`, `database/`, `install/`, `docs/`

### 3. Configuración HTTPS
```apache
# Descomenta en .htaccess para forzar HTTPS
RewriteCond %{HTTPS} off
RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
```

## 📊 Verificación de Despliegue

### Checklist de Verificación
- [ ] ✅ Sitio accesible en `https://tu-dominio.com`
- [ ] ✅ Login de admin funciona: `/admin_login.html`
- [ ] ✅ Login de conductor funciona: `/conductor_login.html`
- [ ] ✅ Base de datos conecta correctamente
- [ ] ✅ Sistema de kilometraje funcional
- [ ] ✅ Mapas cargan correctamente
- [ ] ✅ SSL/HTTPS activo
- [ ] ✅ Archivos sensibles protegidos

### URLs de Prueba
- **Panel Admin**: `https://tu-dominio.com/admin_login.html`
- **Conductor**: `https://tu-dominio.com/conductor_login.html`
- **API Test**: `https://tu-dominio.com/api/choferes.php` (debe requerir login)

### Credenciales Iniciales
- **Admin**: `admin` / `admin123`
- **Conductor**: Se crean desde panel de admin

## 🔄 Flujo de Desarrollo

### Para Actualizaciones Futuras
```bash
# En desarrollo local
git add .
git commit -m "Descripción de cambios"
git push origin main

# En producción (Namecheap)
cd public_html
git pull origin main
```

### Backup de Base de Datos
```bash
# Crear backup antes de actualizaciones
mysqldump -u usuario -p base_datos > backup_$(date +%Y%m%d).sql
```

## 📁 Estructura Final en Producción

```
public_html/
├── api/                    # Endpoints de la API
├── assets/                 # CSS, JS, imágenes
├── config/                 # Configuración (protegido)
├── database/              # Scripts SQL (protegido)
├── models/                # Modelos de datos
├── admin_login.html       # Login administradores
├── conductor_login.html   # Login conductores
├── conductor_view.html    # Vista del conductor
├── index.html            # Panel de administración
├── locations.json        # Ubicaciones con GPS
├── .env                  # Variables de entorno (protegido)
├── .htaccess            # Configuración Apache
└── README.md            # Documentación
```

## 🐛 Solución de Problemas

### Error: "No se puede conectar a la base de datos"
1. Verificar credenciales en `.env`
2. Verificar que la BD fue creada
3. Verificar permisos del usuario de BD

### Error: "Internal Server Error"
1. Verificar logs de error del servidor
2. Verificar permisos de archivos
3. Verificar configuración PHP

### Error: "Archivos no encontrados"
1. Verificar que todos los archivos se subieron
2. Verificar estructura de directorios
3. Verificar configuración de `.htaccess`

## 📞 Soporte

### Información de Debug
Para reportar problemas, incluir:
- URL del sitio
- Mensaje de error exacto
- Logs del servidor (si están disponibles)
- Pasos para reproducir el problema

### Logs Importantes
- **PHP Errors**: Logs de cPanel o `/logs/php_errors.log`
- **Apache Errors**: Logs del servidor web
- **Console Errors**: F12 > Console en el navegador

---

## 🎉 ¡Sistema Listo para Producción!

El sistema está completamente preparado para:
- ✅ Despliegue en GitHub
- ✅ Hosting en Namecheap
- ✅ Configuración automática de entorno
- ✅ Seguridad de archivos sensibles
- ✅ Instalación automatizada
- ✅ Documentación completa

**¡Tu sistema de distribución está listo para el mundo!** 🚀