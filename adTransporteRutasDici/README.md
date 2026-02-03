# 🚚 Sistema de Gestión de Distribución

Sistema completo de gestión de rutas, conductores, vehículos y kilometraje para empresas de distribución.

## 🌟 Características Principales

- ✅ **Gestión de Conductores**: Registro, autenticación y administración
- ✅ **Gestión de Vehículos**: Control completo con kilometraje automático
- ✅ **Asignación de Rutas**: Creación y asignación inteligente de rutas
- ✅ **Confirmación de Entregas**: Sistema móvil para conductores
- ✅ **Sistema de Kilometraje**: Control automático y historial completo
- ✅ **Panel de Administración**: Dashboard completo con estadísticas
- ✅ **Mapas Interactivos**: Visualización de rutas con OSRM
- ✅ **Historial Completo**: Seguimiento de todas las operaciones

## 🚀 Demo en Vivo

**URL:** [https://tu-dominio.com](https://tu-dominio.com)

### Credenciales de Prueba:
- **Administrador:** `admin` / `admin123`
- **Conductor:** `12345678` / `5678` (cédula / últimos 4 dígitos)

## 📋 Requisitos del Sistema

### Servidor Web
- **PHP:** 7.4 o superior
- **MySQL:** 5.7 o superior
- **Apache/Nginx** con mod_rewrite habilitado

### Extensiones PHP Requeridas
- PDO MySQL
- JSON
- Session
- cURL (para APIs externas)

## 🛠️ Instalación

### 1. Clonar el Repositorio
```bash
git clone https://github.com/tu-usuario/sistema-distribucion.git
cd sistema-distribucion
```

### 2. Configurar Base de Datos
```bash
# Crear base de datos
mysql -u root -p -e "CREATE DATABASE sistema_distribucion CHARACTER SET utf8 COLLATE utf8_general_ci;"

# Importar estructura
mysql -u root -p sistema_distribucion < database/schema.sql

# Importar sistema de kilometraje
mysql -u root -p sistema_distribucion < database/add_kilometraje_system.sql
```

### 3. Configurar Aplicación
```bash
# Copiar archivo de configuración
cp config/database.example.php config/database.php

# Copiar variables de entorno
cp .env.example .env

# Editar configuración (ver sección de configuración)
nano config/database.php
nano .env
```

### 4. Configurar Permisos (Linux/Unix)
```bash
chmod 755 -R .
chmod 644 config/database.php
chmod 600 .env
```

### 5. Crear Usuario Administrador
```bash
# Ejecutar script de instalación
php install/setup.php
```

## ⚙️ Configuración

### Base de Datos (config/database.php)
```php
// Para desarrollo local
$this->host = 'localhost';
$this->db_name = 'sistema_distribucion';
$this->username = 'root';
$this->password = '';

// Para producción (se configura automáticamente desde .env)
```

### Variables de Entorno (.env)
```env
# Base de datos
DB_HOST=localhost
DB_NAME=tu_base_datos
DB_USER=tu_usuario
DB_PASS=tu_password

# Aplicación
APP_URL=https://tu-dominio.com
APP_ENV=production
```

## 📁 Estructura del Proyecto

```
sistema-distribucion/
├── api/                    # Endpoints de la API
├── assets/                 # CSS, JS, imágenes
├── config/                 # Configuración
├── database/              # Scripts SQL
├── models/                # Modelos de datos
├── install/               # Scripts de instalación
├── docs/                  # Documentación
├── admin_login.html       # Login de administradores
├── conductor_login.html   # Login de conductores
├── conductor_view.html    # Vista del conductor
├── index.html            # Panel de administración
└── locations.json        # Ubicaciones con coordenadas
```

## 🎯 Uso del Sistema

### Para Administradores
1. Acceder a `/admin_login.html`
2. Iniciar sesión con credenciales de admin
3. Gestionar conductores, vehículos y rutas
4. Ver estadísticas y reportes
5. Consultar historial de kilometraje

### Para Conductores
1. Acceder a `/conductor_login.html`
2. Iniciar sesión con cédula y PIN
3. Ver ruta asignada en el mapa
4. Confirmar entregas con kilometraje
5. Completar ruta automáticamente

## 🔧 Características Técnicas

### Sistema de Kilometraje
- **Registro Automático**: Se registra en cada entrega
- **Validación**: Kilometraje mínimo basado en referencia
- **Actualización**: Vehículo se actualiza automáticamente
- **Historial**: Completo por vehículo con estadísticas

### Mapas y Rutas
- **OSRM Integration**: Cálculo de rutas reales
- **Coordenadas GPS**: 34+ ubicaciones registradas
- **Visualización**: Mapas interactivos con Leaflet
- **Distancias**: Cálculo automático lineal y por carretera

### Seguridad
- **Autenticación**: Sesiones seguras para admin y conductores
- **Validación**: Entrada de datos validada
- **Permisos**: Control de acceso por rol
- **Logs**: Registro de operaciones importantes

## 📊 Base de Datos

### Tablas Principales
- `choferes` - Información de conductores
- `vehiculos` - Vehículos con kilometraje
- `rutas` - Rutas asignadas y completadas
- `ruta_kilometrajes` - Detalle de kilometraje por entrega
- `admin_users` - Usuarios administradores
- `conductor_users` - Credenciales de conductores

## 🔄 API Endpoints

### Administración
- `GET /api/choferes.php` - Listar conductores
- `GET /api/vehiculos.php` - Listar vehículos
- `GET /api/rutas.php` - Listar rutas
- `GET /api/get_ruta_kilometrajes.php` - Detalle de kilometraje
- `GET /api/get_vehiculo_historial.php` - Historial por vehículo

### Conductores
- `POST /api/conductor_login.php` - Login de conductor
- `GET /api/get_conductor_route.php` - Obtener ruta asignada
- `POST /api/confirm_delivery.php` - Confirmar entrega

## 🚀 Despliegue en Producción

### Namecheap Shared Hosting
1. Subir archivos vía FTP/File Manager
2. Crear base de datos en cPanel
3. Configurar `config/database.php`
4. Importar estructura SQL
5. Configurar permisos de archivos

### Consideraciones de Seguridad
- Cambiar passwords por defecto
- Configurar HTTPS
- Restringir acceso a archivos sensibles
- Configurar backups automáticos

## 📚 Documentación

### Documentos Principales
- `docs/SISTEMA_KILOMETRAJE_COMPLETO_FINAL.md` - Sistema de kilometraje
- `docs/INDICE_KILOMETRAJE.md` - Índice de documentación
- `docs/GUIA_MIGRACION_NUEVA_PC.md` - Guía de migración

### Instalación y Configuración
- `docs/EJECUTAR_FASE1_KILOMETRAJE.md` - Instalación del sistema
- `install/README.md` - Guía de instalación detallada

## 🐛 Solución de Problemas

### Problemas Comunes
1. **Error de conexión a BD**: Verificar credenciales en `config/database.php`
2. **Sesiones no funcionan**: Verificar permisos de directorio de sesiones
3. **Mapas no cargan**: Verificar conexión a internet y APIs externas
4. **Kilometraje no se guarda**: Verificar estructura de BD y permisos

### Logs
Los errores se registran en:
- Logs del servidor web
- `error_log` de PHP
- Console del navegador (errores JS)

## 🤝 Contribuir

1. Fork el proyecto
2. Crear rama para feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit cambios (`git commit -am 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Crear Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver `LICENSE` para más detalles.

## 📞 Soporte

- **Issues**: [GitHub Issues](https://github.com/tu-usuario/sistema-distribucion/issues)
- **Email**: soporte@tu-dominio.com
- **Documentación**: Ver carpeta `docs/`

## 🎉 Créditos

Desarrollado con ❤️ para optimizar la gestión de distribución.

### Tecnologías Utilizadas
- **Frontend**: HTML5, CSS3, JavaScript, Leaflet Maps
- **Backend**: PHP 7.4+, MySQL
- **APIs**: OSRM para rutas, Google Sheets (opcional)
- **Librerías**: Chart.js, Font Awesome, Leaflet

---

**Versión:** 1.0  
**Última Actualización:** Enero 2026