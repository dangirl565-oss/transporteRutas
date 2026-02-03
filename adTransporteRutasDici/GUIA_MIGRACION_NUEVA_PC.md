# Guía de Migración a Nueva PC (Túnel Rápido)

## Resumen
Estás usando **Túnel Rápido** (iniciar_tunnel_rapido.bat), lo que hace la migración muy simple.

**Tiempo estimado**: 30-45 minutos

---

## ✅ Checklist de Migración

### Preparación en PC Actual
- [ ] Exportar base de datos MySQL
- [ ] Copiar carpeta completa del proyecto
- [ ] Anotar la ruta actual (ej: C:\wamp64\www\adTransporteRutasDici)
- [ ] Opcional: Hacer backup de todo

### Instalación en Nueva PC
- [ ] Instalar WAMP
- [ ] Descargar cloudflared.exe
- [ ] Copiar proyecto a C:\wamp64\www\
- [ ] Importar base de datos
- [ ] Iniciar túnel
- [ ] Compartir nueva URL

---

## Paso 1: Preparar PC Actual

### 1.1 Exportar Base de Datos

1. Abre **phpMyAdmin**: http://localhost/phpmyadmin
2. Selecciona la base de datos `sistema_distribucion`
3. Click en pestaña **Exportar**
4. Selecciona **Método: Rápido**
5. Formato: **SQL**
6. Click en **Continuar**
7. Guarda el archivo: `sistema_distribucion.sql`

### 1.2 Copiar Proyecto

Copia toda la carpeta:
```
C:\wamp64\www\adTransporteRutasDici
```

A una USB o carpeta compartida.

**Archivos importantes a verificar**:
- ✅ Carpeta `api/`
- ✅ Carpeta `assets/`
- ✅ Carpeta `config/`
- ✅ Carpeta `models/`
- ✅ Archivo `conductor_login.html`
- ✅ Archivo `conductor_view.html`
- ✅ Archivo `index.html`
- ✅ Archivo `locations.json`
- ✅ Archivo `iniciar_tunnel_rapido.bat`

---

## Paso 2: Instalar Software en Nueva PC

### 2.1 Instalar WAMP

1. Descarga WAMP desde: https://www.wampserver.com/
2. Instala en la ruta por defecto: `C:\wamp64\`
3. Inicia WAMP
4. Verifica que el ícono esté verde en la bandeja del sistema

### 2.2 Descargar cloudflared.exe

**Opción A: Descarga Directa**
1. Ve a: https://github.com/cloudflare/cloudflared/releases
2. Descarga: `cloudflared-windows-amd64.exe`
3. Renómbralo a: `cloudflared.exe`
4. Guárdalo en una carpeta accesible (ej: `C:\cloudflared\`)

**Opción B: Copiar de PC Actual**
Si ya tienes `cloudflared.exe` en la PC actual, simplemente cópialo.

---

## Paso 3: Transferir el Sistema

### 3.1 Copiar Archivos del Proyecto

1. Copia la carpeta completa del proyecto
2. Pégala en: `C:\wamp64\www\adTransporteRutasDici`

### 3.2 Importar Base de Datos

1. Abre **phpMyAdmin** en la nueva PC: http://localhost/phpmyadmin
2. Click en **Nueva** (para crear base de datos)
3. Nombre: `sistema_distribucion`
4. Cotejamiento: `utf8mb4_general_ci`
5. Click en **Crear**
6. Selecciona la base de datos creada
7. Click en pestaña **Importar**
8. Click en **Seleccionar archivo**
9. Selecciona `sistema_distribucion.sql`
10. Click en **Continuar**
11. Espera a que termine la importación

### 3.3 Verificar Configuración de Base de Datos

Abre el archivo: `config/database.php`

Verifica que tenga:
```php
private $host = "localhost";
private $db_name = "sistema_distribucion";
private $username = "root";
private $password = "";
```

Si WAMP usa otra configuración, ajusta estos valores.

---

## Paso 4: Iniciar el Túnel

### 4.1 Ubicar cloudflared.exe

Asegúrate de saber dónde está `cloudflared.exe`. Por ejemplo:
```
C:\cloudflared\cloudflared.exe
```

### 4.2 Editar iniciar_tunnel_rapido.bat (si es necesario)

Abre `iniciar_tunnel_rapido.bat` y verifica la ruta:

```batch
@echo off
echo ========================================
echo   CLOUDFLARE TUNNEL - MODO RAPIDO
echo ========================================
echo.
echo Iniciando tunnel temporal...
echo La URL cambiara cada vez que reinicies el tunnel
echo.

REM Ajusta esta ruta si cloudflared.exe está en otro lugar
cloudflared tunnel --url http://localhost/adTransporteRutasDici

pause
```

Si `cloudflared.exe` no está en el PATH, usa la ruta completa:
```batch
C:\cloudflared\cloudflared.exe tunnel --url http://localhost/adTransporteRutasDici
```

### 4.3 Ejecutar el Túnel

1. Haz doble clic en `iniciar_tunnel_rapido.bat`
2. Espera unos segundos
3. Verás un mensaje como:

```
+--------------------------------------------------------------------------------------------+
|  Your quick Tunnel has been created! Visit it at (it may take some time to be reachable):  |
|  https://nueva-url-ejemplo.trycloudflare.com                                               |
+--------------------------------------------------------------------------------------------+
```

4. **COPIA ESA URL** - es tu nueva URL del sistema

---

## Paso 5: Verificar que Funciona

### 5.1 Probar Acceso Local

1. Abre navegador
2. Ve a: http://localhost/adTransporteRutasDici
3. Deberías ver la pantalla de bienvenida

### 5.2 Probar Acceso Remoto

1. Abre navegador
2. Ve a: https://[tu-nueva-url].trycloudflare.com
3. Deberías ver la pantalla de bienvenida

### 5.3 Probar Login Conductor

1. Ve a: https://[tu-nueva-url].trycloudflare.com/conductor_login.html
2. Intenta hacer login con un conductor de prueba
3. Verifica que cargue la ruta correctamente

---

## Paso 6: Compartir Nueva URL

### 6.1 URL para Conductores

```
https://[tu-nueva-url].trycloudflare.com/conductor_login.html
```

### 6.2 URL para Administrador

```
https://[tu-nueva-url].trycloudflare.com/
```

### 6.3 Comunicar a los Conductores

Envía un mensaje como:

```
📱 NUEVA URL DEL SISTEMA

Hola equipo, hemos migrado el sistema a una nueva PC.

Nueva URL para conductores:
https://[tu-nueva-url].trycloudflare.com/conductor_login.html

Tus credenciales siguen siendo las mismas:
- Usuario: Tu cédula
- Contraseña: Últimos 4 dígitos de tu cédula

Guarda esta nueva URL en tus favoritos.
```

---

## Diferencias con PC Anterior

### ✅ Lo que Sigue Igual
- Base de datos (todos los datos)
- Usuarios y contraseñas
- Rutas históricas
- Configuración del sistema
- Funcionalidad completa

### ⚠️ Lo que Cambia
- **URL del túnel** (será diferente)
- Los conductores necesitan la nueva URL

---

## Solución de Problemas

### Problema: "No se puede conectar a la base de datos"

**Solución**:
1. Verifica que WAMP esté corriendo (ícono verde)
2. Verifica que la base de datos exista en phpMyAdmin
3. Revisa `config/database.php` - usuario y contraseña correctos

### Problema: "404 Not Found"

**Solución**:
1. Verifica que la carpeta esté en `C:\wamp64\www\adTransporteRutasDici`
2. Verifica que Apache esté corriendo
3. Prueba: http://localhost/adTransporteRutasDici

### Problema: "cloudflared no se reconoce como comando"

**Solución**:
1. Usa la ruta completa en el BAT:
   ```batch
   C:\cloudflared\cloudflared.exe tunnel --url http://localhost/adTransporteRutasDici
   ```

### Problema: "La URL del túnel no funciona"

**Solución**:
1. Espera 30-60 segundos después de iniciar el túnel
2. Verifica que WAMP esté corriendo
3. Prueba primero en local: http://localhost/adTransporteRutasDici
4. Si local funciona pero túnel no, reinicia el túnel

---

## Mantenimiento en Nueva PC

### Iniciar el Sistema Diariamente

1. Inicia WAMP (si no está en inicio automático)
2. Ejecuta `iniciar_tunnel_rapido.bat`
3. Copia la nueva URL (cambia cada vez)
4. Comparte con conductores si es necesario

### Hacer Túnel Permanente (Opcional)

Si quieres una URL que NO cambie, puedes configurar un túnel permanente:

1. Ejecuta: `cloudflared tunnel login`
2. Crea un túnel: `cloudflared tunnel create mi-sistema`
3. Configura DNS en Cloudflare
4. Usa `iniciar_tunnel.bat` en lugar de `iniciar_tunnel_rapido.bat`

Ver: `CLOUDFLARE_TUNNEL_SETUP.md` para instrucciones completas.

---

## Backup y Seguridad

### Backup Regular

**Base de Datos** (Semanal):
1. phpMyAdmin → Exportar → Guardar SQL

**Archivos** (Mensual):
1. Copiar carpeta completa del proyecto

### Seguridad

- ✅ Mantén WAMP actualizado
- ✅ Usa contraseñas seguras para MySQL
- ✅ No compartas la URL públicamente
- ✅ Solo comparte con personal autorizado

---

## Resumen de Comandos Útiles

### Iniciar Túnel Rápido
```cmd
cloudflared tunnel --url http://localhost/adTransporteRutasDici
```

### Verificar WAMP
```
http://localhost
```

### Verificar Sistema
```
http://localhost/adTransporteRutasDici
```

### phpMyAdmin
```
http://localhost/phpmyadmin
```

---

## Contacto y Soporte

Si tienes problemas durante la migración:

1. Verifica que WAMP esté corriendo
2. Verifica que la base de datos esté importada
3. Revisa los logs de Apache en WAMP
4. Prueba primero en local antes del túnel

---

## Checklist Final

Antes de dar por terminada la migración:

- [ ] WAMP instalado y corriendo
- [ ] Base de datos importada correctamente
- [ ] Proyecto copiado en C:\wamp64\www\
- [ ] Sistema funciona en local (http://localhost/...)
- [ ] cloudflared.exe descargado
- [ ] Túnel iniciado correctamente
- [ ] URL del túnel funciona desde internet
- [ ] Login de conductor funciona
- [ ] Login de administrador funciona
- [ ] Nueva URL compartida con el equipo

---

**¡Migración Completada! 🎉**

Tu sistema ahora está corriendo en la nueva PC con la misma funcionalidad.
