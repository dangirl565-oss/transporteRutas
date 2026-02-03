# 🚀 Cloudflare Tunnel - Guía Paso a Paso

## 📋 Antes de Empezar

**Verifica que tengas:**
- ✅ WAMP funcionando (ícono verde)
- ✅ Sistema accesible en `http://localhost`
- ✅ Conexión a internet estable
- ✅ Email para crear cuenta Cloudflare

**Tiempo estimado:** 20 minutos

---

## 🎯 PASO 1: Descargar cloudflared (3 minutos)

### 1.1 Crear carpeta

Abre CMD y ejecuta:

```cmd
mkdir C:\cloudflared
```

### 1.2 Descargar cloudflared

**Opción A: Descarga Manual**

1. Abre tu navegador
2. Ve a: https://github.com/cloudflare/cloudflared/releases/latest
3. Busca: `cloudflared-windows-amd64.exe`
4. Descárgalo
5. Muévelo a: `C:\cloudflared\`
6. Renómbralo a: `cloudflared.exe`

**Opción B: Con PowerShell (Automático)**

```powershell
# Ejecutar en PowerShell como Administrador
cd C:\cloudflared
Invoke-WebRequest -Uri "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe" -OutFile "cloudflared.exe"
```

### 1.3 Verificar instalación

```cmd
cd C:\cloudflared
cloudflared --version
```

**Deberías ver algo como:** `cloudflared version 2024.x.x`

✅ **Si ves la versión, continúa al siguiente paso**

---

## 🎯 PASO 2: Crear Cuenta en Cloudflare (5 minutos)

### 2.1 Registrarse

1. Ve a: https://dash.cloudflare.com/sign-up
2. Ingresa tu email
3. Crea una contraseña
4. Acepta términos
5. Haz clic en "Sign Up"

### 2.2 Verificar email

1. Revisa tu correo
2. Busca email de Cloudflare
3. Haz clic en el enlace de verificación
4. Inicia sesión en Cloudflare

✅ **Cuenta creada y verificada**

---

## 🎯 PASO 3: Autenticar cloudflared (2 minutos)

### 3.1 Ejecutar autenticación

Abre CMD como **Administrador** y ejecuta:

```cmd
cd C:\cloudflared
cloudflared tunnel login
```

### 3.2 Autorizar en el navegador

1. Se abrirá tu navegador automáticamente
2. Verás la página de Cloudflare
3. Selecciona tu cuenta (si tienes varias)
4. Haz clic en **"Authorize"**
5. Verás: "You have successfully authorized Cloudflare Tunnel"
6. Cierra el navegador

### 3.3 Verificar en CMD

En la ventana CMD deberías ver:

```
You have successfully logged in.
If you wish to copy your credentials to a server, they have been saved to:
C:\Users\TuUsuario\.cloudflared\cert.pem
```

✅ **Autenticación exitosa**

---

## 🎯 PASO 4: Crear Túnel (3 minutos)

### 4.1 Crear el túnel

En CMD ejecuta:

```cmd
cloudflared tunnel create sistema-transporte
```

### 4.2 Anotar el ID del túnel

Verás algo como:

```
Tunnel credentials written to C:\Users\TuUsuario\.cloudflared\abc123-def456-ghi789.json
Created tunnel sistema-transporte with id abc123-def456-ghi789
```

**⚠️ IMPORTANTE:** Anota el ID del túnel (ej: `abc123-def456-ghi789`)

**Guárdalo aquí:**
```
ID de mi túnel: _________________________________
```

### 4.3 Verificar túnel creado

```cmd
cloudflared tunnel list
```

Deberías ver tu túnel listado.

✅ **Túnel creado exitosamente**

---

## 🎯 PASO 5: Configurar DNS (2 minutos)

### 5.1 Decidir tu dominio

**Opción A: Usar dominio de Cloudflare (Gratis)**

Cloudflare te asigna un dominio como: `sistema-transporte.trycloudflare.com`

**Opción B: Usar tu propio dominio**

Si tienes un dominio (ej: `miempresa.com`), puedes usarlo.

### 5.2 Configurar DNS

**Para Opción A (dominio de Cloudflare):**

```cmd
cloudflared tunnel route dns sistema-transporte sistema-transporte
```

**Para Opción B (tu propio dominio):**

```cmd
cloudflared tunnel route dns sistema-transporte sistema.miempresa.com
```

(Reemplaza `miempresa.com` con tu dominio)

### 5.3 Verificar DNS

Verás algo como:

```
Created CNAME record for sistema-transporte.trycloudflare.com
```

**Anota tu URL:**
```
Mi URL: https://_________________________________
```

✅ **DNS configurado**

---

## 🎯 PASO 6: Crear Archivo de Configuración (3 minutos)

### 6.1 Verificar puerto de Apache

1. Abre WAMP
2. Haz clic en el ícono de WAMP
3. Ve a: Apache → httpd.conf
4. Busca: `Listen`
5. Verás algo como: `Listen 80` o `Listen 8080`

**Anota tu puerto:**
```
Mi puerto de Apache: _________
```

### 6.2 Crear config.yml

Abre Notepad y crea un archivo con este contenido:

```yaml
tunnel: abc123-def456-ghi789
credentials-file: C:\Users\TuUsuario\.cloudflared\abc123-def456-ghi789.json

ingress:
  - hostname: sistema-transporte.trycloudflare.com
    service: http://localhost:80
  - service: http_status:404
```

**⚠️ IMPORTANTE: Reemplaza:**
- `abc123-def456-ghi789` → Tu ID de túnel (del PASO 4)
- `TuUsuario` → Tu usuario de Windows
- `sistema-transporte.trycloudflare.com` → Tu URL (del PASO 5)
- `80` → Tu puerto de Apache (del PASO 6.1)

### 6.3 Guardar archivo

1. Guarda como: `C:\cloudflared\config.yml`
2. **Importante:** En "Tipo", selecciona "Todos los archivos"
3. **NO guardes como** `config.yml.txt`

### 6.4 Verificar archivo

```cmd
type C:\cloudflared\config.yml
```

Deberías ver tu configuración.

✅ **Configuración creada**

---

## 🎯 PASO 7: Iniciar Túnel (2 minutos)

### 7.1 Iniciar túnel manualmente

En CMD ejecuta:

```cmd
cd C:\cloudflared
cloudflared tunnel run sistema-transporte
```

### 7.2 Verificar que funciona

Deberías ver mensajes como:

```
INF Connection registered connIndex=0
INF Connection registered connIndex=1
INF Connection registered connIndex=2
INF Connection registered connIndex=3
```

✅ **¡Túnel activo!**

**⚠️ NO CIERRES esta ventana CMD** (el túnel se detendrá)

---

## 🎯 PASO 8: Probar Acceso (3 minutos)

### 8.1 Desde tu PC

1. Abre un nuevo navegador
2. Ve a tu URL: `https://sistema-transporte.trycloudflare.com`
3. ¿Ves tu sistema? ✅

### 8.2 Desde tu celular (WiFi)

1. Conecta tu celular a la misma WiFi
2. Abre el navegador
3. Ve a la misma URL
4. ¿Ves tu sistema? ✅

### 8.3 Desde internet (DATOS MÓVILES)

1. **Desconecta WiFi** del celular
2. Usa **datos móviles**
3. Abre el navegador
4. Ve a la misma URL
5. ¿Ves tu sistema? ✅

**🎉 ¡SI FUNCIONA, ESTÁS LISTO!**

---

## 🎯 PASO 9: Instalar como Servicio (Opcional - 5 minutos)

Para que el túnel inicie automáticamente al encender la PC:

### 9.1 Detener túnel manual

En la ventana CMD donde está corriendo el túnel:
- Presiona `Ctrl + C`

### 9.2 Instalar servicio

Ejecuta como **Administrador**:

```cmd
cd C:\cloudflared
cloudflared service install
```

### 9.3 Iniciar servicio

```cmd
sc start cloudflared
```

### 9.4 Verificar servicio

```cmd
sc query cloudflared
```

Deberías ver: `STATE: RUNNING`

✅ **Servicio instalado y corriendo**

**Ahora el túnel se iniciará automáticamente al encender la PC**

---

## 📱 PASO 10: Compartir con el Equipo

### Para Conductores:

```
🚚 ACCESO AL SISTEMA DE RUTAS

Ahora puedes acceder al sistema desde tu celular:

🌐 URL: https://sistema-transporte.trycloudflare.com

Desde ahí puedes:
✅ Ver tus rutas activas
✅ Confirmar entregas
✅ Ver el mapa en tiempo real

Todo funciona en tiempo real, sin esperas.

Guarda esta URL en tus favoritos.
```

### Para Administradores:

```
💼 SISTEMA ACCESIBLE REMOTAMENTE

URL: https://sistema-transporte.trycloudflare.com

Puedes gestionar el sistema desde cualquier lugar:
✅ Crear rutas
✅ Asignar vehículos
✅ Ver entregas en tiempo real
✅ Generar reportes

Acceso completo desde cualquier dispositivo.
```

---

## ✅ Checklist Final

Marca lo que has completado:

- [ ] cloudflared descargado e instalado
- [ ] Cuenta Cloudflare creada y verificada
- [ ] cloudflared autenticado
- [ ] Túnel creado (ID anotado)
- [ ] DNS configurado (URL anotada)
- [ ] config.yml creado y configurado
- [ ] Túnel iniciado y funcionando
- [ ] Probado desde tu PC ✅
- [ ] Probado desde celular (WiFi) ✅
- [ ] Probado desde internet (datos móviles) ✅
- [ ] Servicio instalado (opcional)
- [ ] URL compartida con equipo

---

## 🔄 Uso Diario

### Si NO instalaste como servicio:

**Iniciar túnel:**
```cmd
cd C:\cloudflared
cloudflared tunnel run sistema-transporte
```

O simplemente:
```
Doble clic en: iniciar_tunnel.bat
```

**Detener túnel:**
- Presiona `Ctrl + C` en la ventana CMD

### Si instalaste como servicio:

**El túnel se inicia automáticamente** al encender la PC.

**Para detenerlo:**
```cmd
sc stop cloudflared
```

**Para iniciarlo:**
```cmd
sc start cloudflared
```

---

## 🆘 Problemas Comunes

### "No puedo acceder desde internet"

**Verifica:**
1. ¿WAMP está corriendo? (ícono verde)
2. ¿cloudflared está ejecutándose?
3. ¿La URL es correcta?

**Ejecuta:**
```cmd
verificar_cloudflare_tunnel.bat
```

### "El túnel se detiene solo"

**Solución:**
Instala como servicio (PASO 9)

### "Error: tunnel credentials file not found"

**Solución:**
Verifica que el path en `config.yml` sea correcto:
```cmd
dir C:\Users\TuUsuario\.cloudflared\*.json
```

### "Error: failed to sufficiently increase receive buffer size"

**Solución:**
Ignora este warning, el túnel funciona igual.

---

## 💡 Consejos

1. **Mantén WAMP corriendo** durante horario laboral
2. **Instala como servicio** para no preocuparte
3. **Guarda tu URL** en favoritos
4. **Comparte URL** solo con personal autorizado
5. **Haz backup** de `config.yml`

---

## 📊 Resumen de Comandos

```cmd
# Verificar versión
cloudflared --version

# Autenticar
cloudflared tunnel login

# Crear túnel
cloudflared tunnel create sistema-transporte

# Listar túneles
cloudflared tunnel list

# Configurar DNS
cloudflared tunnel route dns sistema-transporte sistema-transporte

# Iniciar túnel
cloudflared tunnel run sistema-transporte

# Instalar servicio
cloudflared service install

# Iniciar servicio
sc start cloudflared

# Detener servicio
sc stop cloudflared

# Ver estado servicio
sc query cloudflared
```

---

## 🎉 ¡Felicidades!

**Tu sistema ahora:**
- 🌐 Es accesible desde internet
- ⚡ Funciona en tiempo real
- 🔒 Es seguro (HTTPS automático)
- 💰 Es gratis
- 📱 Funciona en todos los dispositivos

**URL de acceso:**
```
https://sistema-transporte.trycloudflare.com
```

---

## 📚 Documentación Adicional

- **`INICIO_SOLO_CLOUDFLARE.md`** - Guía rápida
- **`CONFIGURACION_SOLO_CLOUDFLARE.md`** - Configuración completa
- **`CLOUDFLARE_TUNNEL_SETUP.md`** - Guía detallada
- **`README_CLOUDFLARE_ONLY.md`** - README principal

---

**¡Ahora tu sistema está en la nube!** ☁️🚀
