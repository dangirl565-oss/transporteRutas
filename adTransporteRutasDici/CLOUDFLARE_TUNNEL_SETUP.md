# 🌐 Configuración de Cloudflare Tunnel para WAMP

## 📋 Guía Completa Paso a Paso

Esta guía te permitirá exponer tu sistema WAMP local a internet de forma segura y gratuita usando Cloudflare Tunnel.

---

## ⏱️ Tiempo Estimado: 15-20 minutos

---

## 📦 PARTE 1: Preparación (5 minutos)

### Paso 1.1: Verificar que WAMP esté funcionando

1. **Abrir navegador**
2. **Ir a**: `http://localhost/adTransporteRutasDici`
3. **Verificar** que el sistema carga correctamente
4. **Anotar el puerto** de Apache (generalmente 80 o 8080)
   - Clic derecho en ícono de WAMP → Apache → httpd.conf
   - Buscar: `Listen 80` (ese es tu puerto)

### Paso 1.2: Crear cuenta en Cloudflare (si no tienes)

1. **Ir a**: https://dash.cloudflare.com/sign-up
2. **Registrarse** con email y contraseña
3. **Verificar email**
4. **Iniciar sesión**

---

## 💾 PARTE 2: Instalación de Cloudflared (5 minutos)

### Paso 2.1: Descargar cloudflared

1. **Ir a**: https://github.com/cloudflare/cloudflared/releases/latest
2. **Descargar**: `cloudflared-windows-amd64.exe`
3. **Guardar en**: `C:\cloudflared\`
4. **Renombrar** el archivo a: `cloudflared.exe`

### Paso 2.2: Agregar al PATH (Opcional pero recomendado)

1. **Abrir**: Panel de Control → Sistema → Configuración avanzada del sistema
2. **Clic en**: "Variables de entorno"
3. **En "Variables del sistema"**, buscar: `Path`
4. **Clic en**: "Editar"
5. **Clic en**: "Nuevo"
6. **Agregar**: `C:\cloudflared`
7. **Aceptar** todo

### Paso 2.3: Verificar instalación

1. **Abrir CMD** (como Administrador)
2. **Ejecutar**:
   ```cmd
   cd C:\cloudflared
   cloudflared --version
   ```
3. **Debe mostrar**: `cloudflared version 2024.x.x`

---

## 🔐 PARTE 3: Autenticación (3 minutos)

### Paso 3.1: Autenticar con Cloudflare

1. **En CMD** (como Administrador):
   ```cmd
   cd C:\cloudflared
   cloudflared tunnel login
   ```

2. **Se abrirá** tu navegador automáticamente
3. **Iniciar sesión** en Cloudflare (si no estás logueado)
4. **Seleccionar** tu cuenta/dominio (o crear uno nuevo)
5. **Autorizar** cloudflared
6. **Verás**: "You have successfully logged in"
7. **Cerrar** la pestaña del navegador

8. **En CMD** verás:
   ```
   You have successfully logged in.
   If you wish to copy your credentials to a server, they have been saved to:
   C:\Users\TuUsuario\.cloudflared\cert.pem
   ```

---

## 🚇 PARTE 4: Crear Túnel (5 minutos)

### Paso 4.1: Crear el túnel

1. **En CMD**:
   ```cmd
   cloudflared tunnel create sistema-transporte
   ```

2. **Verás algo como**:
   ```
   Tunnel credentials written to C:\Users\TuUsuario\.cloudflared\abc123-def456-ghi789.json
   Created tunnel sistema-transporte with id abc123-def456-ghi789
   ```

3. **Anotar el ID del túnel** (abc123-def456-ghi789)

### Paso 4.2: Crear archivo de configuración

1. **Crear archivo**: `C:\cloudflared\config.yml`
2. **Abrir con Notepad**
3. **Pegar** (reemplazar valores):

```yaml
tunnel: abc123-def456-ghi789
credentials-file: C:\Users\TuUsuario\.cloudflared\abc123-def456-ghi789.json

ingress:
  - hostname: sistema-transporte.tudominio.com
    service: http://localhost:80
  - service: http_status:404
```

**Reemplazar:**
- `abc123-def456-ghi789` → Tu ID de túnel
- `TuUsuario` → Tu nombre de usuario de Windows
- `sistema-transporte.tudominio.com` → Tu dominio deseado (lo configuraremos después)
- `80` → Tu puerto de Apache (80 u 8080)

4. **Guardar** el archivo

### Paso 4.3: Configurar DNS

1. **En CMD**:
   ```cmd
   cloudflared tunnel route dns sistema-transporte sistema-transporte.tudominio.com
   ```

2. **Verás**:
   ```
   Created CNAME record for sistema-transporte.tudominio.com
   ```

**Nota:** Si no tienes dominio propio, Cloudflare te dará uno gratuito como `sistema-transporte-abc123.trycloudflare.com`

---

## 🚀 PARTE 5: Iniciar el Túnel (2 minutos)

### Paso 5.1: Ejecutar el túnel

1. **En CMD**:
   ```cmd
   cd C:\cloudflared
   cloudflared tunnel run sistema-transporte
   ```

2. **Verás**:
   ```
   INF Starting tunnel tunnelID=abc123-def456-ghi789
   INF Connection registered connIndex=0 location=MIA
   INF Connection registered connIndex=1 location=ATL
   INF Connection registered connIndex=2 location=DFW
   INF Connection registered connIndex=3 location=ORD
   ```

3. **¡Túnel activo!** 🎉

### Paso 5.2: Probar el acceso

1. **Abrir navegador**
2. **Ir a**: `https://sistema-transporte.tudominio.com`
3. **Deberías ver** tu sistema de transporte
4. **Probar** desde otro dispositivo (celular con datos móviles)

---

## 🔄 PARTE 6: Configurar como Servicio de Windows (Opcional)

Para que el túnel se inicie automáticamente al encender la PC:

### Paso 6.1: Instalar como servicio

1. **En CMD** (como Administrador):
   ```cmd
   cd C:\cloudflared
   cloudflared service install
   ```

2. **Verás**:
   ```
   Service installed successfully
   ```

### Paso 6.2: Iniciar el servicio

```cmd
sc start cloudflared
```

### Paso 6.3: Verificar estado

```cmd
sc query cloudflared
```

**Debe mostrar**: `STATE: RUNNING`

### Paso 6.4: Configurar inicio automático

```cmd
sc config cloudflared start= auto
```

**Ahora el túnel se iniciará automáticamente** cada vez que enciendas la PC.

---

## 🎯 PARTE 7: Configuración Alternativa (Túnel Rápido)

Si solo quieres probar rápidamente sin configuración permanente:

### Opción Quick Tunnel (Temporal)

1. **En CMD**:
   ```cmd
   cd C:\cloudflared
   cloudflared tunnel --url http://localhost:80
   ```

2. **Verás**:
   ```
   Your quick Tunnel has been created! Visit it at:
   https://random-name-1234.trycloudflare.com
   ```

3. **Usar esa URL** para acceder a tu sistema

**Ventaja**: Súper rápido (1 minuto)
**Desventaja**: La URL cambia cada vez que reinicias

---

## 🔒 PARTE 8: Seguridad Adicional (Opcional)

### Opción 1: Cloudflare Access (Autenticación)

1. **Ir a**: Cloudflare Dashboard → Zero Trust → Access
2. **Crear aplicación**
3. **Configurar** reglas de acceso (email, IP, etc.)
4. **Aplicar** a tu túnel

### Opción 2: Agregar autenticación en tu sistema

Modificar tu sistema para requerir login antes de acceder.

---

## 📊 PARTE 9: Monitoreo y Logs

### Ver logs del túnel

```cmd
cloudflared tunnel info sistema-transporte
```

### Ver conexiones activas

```cmd
cloudflared tunnel list
```

### Ver logs en tiempo real

Los logs aparecen en la ventana CMD donde ejecutaste el túnel.

---

## 🛠️ Comandos Útiles

### Detener el túnel

**Si está en CMD**: `Ctrl + C`

**Si es servicio**:
```cmd
sc stop cloudflared
```

### Reiniciar el túnel

```cmd
sc stop cloudflared
sc start cloudflared
```

### Eliminar el túnel

```cmd
cloudflared tunnel delete sistema-transporte
```

### Ver todos los túneles

```cmd
cloudflared tunnel list
```

---

## 🎨 PARTE 10: Personalización del Dominio

### Opción 1: Usar dominio propio

Si tienes un dominio (ej: `miempresa.com`):

1. **Agregar dominio** a Cloudflare
2. **Cambiar nameservers** en tu registrador
3. **Crear subdominio**: `transporte.miempresa.com`
4. **Actualizar** `config.yml` con el nuevo dominio
5. **Reiniciar** el túnel

### Opción 2: Usar subdominio de Cloudflare (Gratis)

Cloudflare te da automáticamente un dominio como:
- `sistema-transporte-abc123.trycloudflare.com`

---

## ✅ Verificación Final

### Checklist de Funcionamiento

- [ ] WAMP funcionando en `localhost`
- [ ] cloudflared instalado y en PATH
- [ ] Autenticado con Cloudflare
- [ ] Túnel creado
- [ ] Archivo `config.yml` configurado
- [ ] DNS configurado
- [ ] Túnel ejecutándose
- [ ] Sistema accesible desde internet
- [ ] Probado desde dispositivo externo
- [ ] (Opcional) Servicio de Windows configurado

---

## 🚨 Solución de Problemas

### Problema: "tunnel credentials file not found"

**Solución**: Verificar ruta en `config.yml`, debe apuntar al archivo `.json` correcto.

### Problema: "connection refused"

**Solución**: 
1. Verificar que WAMP esté corriendo
2. Verificar el puerto en `config.yml` (80 u 8080)
3. Verificar que Apache esté escuchando en ese puerto

### Problema: "certificate verify failed"

**Solución**: Agregar en `config.yml`:
```yaml
no-tls-verify: true
```

### Problema: El túnel se cae constantemente

**Solución**:
1. Verificar conexión a internet
2. Instalar como servicio de Windows
3. Revisar logs para errores específicos

### Problema: "404 not found"

**Solución**: Verificar que la ruta en `service:` sea correcta:
```yaml
service: http://localhost:80/adTransporteRutasDici
```

---

## 📱 Uso del Sistema con Cloudflare Tunnel

### Para Conductores:

1. **Recibir URL**: `https://sistema-transporte.tudominio.com`
2. **Abrir en celular**
3. **Acceder directamente** al sistema
4. **Confirmar entregas** en tiempo real
5. **Ver mapa** de su ruta

### Para Administradores:

1. **Acceder desde cualquier lugar**
2. **Gestionar rutas** remotamente
3. **Ver reportes** en tiempo real
4. **Monitorear conductores**

---

## 💡 Consejos y Mejores Prácticas

1. **Mantén la PC encendida** durante horario laboral
2. **Configura como servicio** para inicio automático
3. **Haz backup** de `config.yml` y archivos `.json`
4. **Monitorea logs** regularmente
5. **Actualiza cloudflared** periódicamente
6. **Usa HTTPS** siempre (Cloudflare lo hace automático)
7. **Configura autenticación** adicional si es necesario
8. **Documenta tu URL** para compartir con el equipo

---

## 📞 Soporte

### Recursos Oficiales:

- **Documentación**: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/
- **Comunidad**: https://community.cloudflare.com/
- **Status**: https://www.cloudflarestatus.com/

### Logs de Cloudflare:

- Dashboard → Zero Trust → Logs

---

## 🎉 ¡Listo!

Tu sistema WAMP ahora está accesible desde internet de forma segura y gratuita.

**URL de acceso**: `https://sistema-transporte.tudominio.com`

**Comparte esta URL** con:
- ✅ Conductores (para confirmar entregas)
- ✅ Administradores (para gestión remota)
- ✅ Personal autorizado

---

## 📋 Resumen de Archivos Importantes

```
C:\cloudflared\
├── cloudflared.exe          (Ejecutable)
├── config.yml               (Configuración del túnel)
└── logs\                    (Logs del túnel)

C:\Users\TuUsuario\.cloudflared\
├── cert.pem                 (Certificado de autenticación)
└── abc123-def456.json       (Credenciales del túnel)
```

**¡Guarda estos archivos en un lugar seguro!**

---

**Tiempo total**: 15-20 minutos
**Dificultad**: Media
**Resultado**: Sistema accesible desde internet 🌐
