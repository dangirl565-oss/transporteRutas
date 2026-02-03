# ⚡ Guía Rápida - Cloudflare Tunnel

## 🚀 Inicio Rápido (3 opciones)

### Opción 1: Túnel Rápido (Prueba - 2 minutos)

**Para probar rápidamente sin configuración:**

1. Descargar `cloudflared.exe` a `C:\cloudflared\`
2. Doble clic en: **`iniciar_tunnel_rapido.bat`**
3. Copiar la URL que aparece (ej: `https://random-name-1234.trycloudflare.com`)
4. ¡Listo! Compartir esa URL

**Ventaja**: Súper rápido
**Desventaja**: URL cambia cada vez

---

### Opción 2: Túnel Permanente (Recomendado - 15 minutos)

**Para uso diario con URL fija:**

1. Seguir guía completa: **`CLOUDFLARE_TUNNEL_SETUP.md`**
2. Crear cuenta en Cloudflare
3. Configurar túnel permanente
4. Doble clic en: **`iniciar_tunnel.bat`**
5. ¡Listo! URL fija para siempre

**Ventaja**: URL nunca cambia
**Desventaja**: Requiere configuración inicial

---

### Opción 3: Servicio Automático (Profesional - 20 minutos)

**Para que inicie automáticamente al encender la PC:**

1. Completar Opción 2 primero
2. Clic derecho en **`instalar_servicio_tunnel.bat`** → "Ejecutar como administrador"
3. ¡Listo! Se inicia automáticamente

**Ventaja**: Totalmente automático
**Desventaja**: Requiere permisos de administrador

---

## 📁 Archivos Creados

### Scripts de Ayuda:

- **`iniciar_tunnel_rapido.bat`** - Túnel temporal (pruebas)
- **`iniciar_tunnel.bat`** - Túnel permanente
- **`instalar_servicio_tunnel.bat`** - Instalar como servicio
- **`verificar_cloudflare_tunnel.bat`** - Verificar configuración

### Documentación:

- **`CLOUDFLARE_TUNNEL_SETUP.md`** - Guía completa paso a paso
- **`CLOUDFLARE_TUNNEL_GUIA_RAPIDA.md`** - Esta guía (resumen)

---

## 🎯 ¿Cuál Opción Elegir?

### Elige Opción 1 (Rápido) si:
- ✅ Solo quieres probar
- ✅ Uso ocasional
- ✅ No te importa que la URL cambie

### Elige Opción 2 (Permanente) si:
- ✅ Uso diario
- ✅ Necesitas URL fija
- ✅ Compartir con conductores

### Elige Opción 3 (Servicio) si:
- ✅ Uso profesional
- ✅ PC encendida 24/7
- ✅ Quieres olvidarte de iniciar manualmente

---

## 🔧 Comandos Útiles

### Verificar configuración:
```cmd
verificar_cloudflare_tunnel.bat
```

### Ver estado del servicio:
```cmd
sc query cloudflared
```

### Iniciar servicio:
```cmd
sc start cloudflared
```

### Detener servicio:
```cmd
sc stop cloudflared
```

### Ver logs:
```cmd
cloudflared tunnel info sistema-transporte
```

---

## 🌐 Acceso al Sistema

Una vez el túnel esté activo:

### Desde Internet:
```
https://tu-url.trycloudflare.com
```

### Desde Local (sigue funcionando):
```
http://localhost/adTransporteRutasDici
```

---

## 📱 Compartir con el Equipo

### Para Conductores:
```
Hola! Ahora puedes acceder al sistema desde tu celular:

🌐 URL: https://tu-url.trycloudflare.com
👤 Usuario: [tu usuario]
🔑 Contraseña: [tu contraseña]

Puedes confirmar entregas directamente desde el sistema.
```

### Para Administradores:
```
Sistema accesible remotamente:

🌐 URL: https://tu-url.trycloudflare.com

Puedes gestionar rutas desde cualquier lugar.
```

---

## ⚠️ Importante

### El túnel funciona SI:
- ✅ Tu PC está encendida
- ✅ WAMP está corriendo
- ✅ cloudflared está ejecutándose

### El túnel NO funciona SI:
- ❌ Apagas la PC
- ❌ Detienes WAMP
- ❌ Cierras cloudflared

**Solución**: Instalar como servicio (Opción 3)

---

## 🆘 Problemas Comunes

### "No puedo acceder desde internet"

**Verificar:**
1. ¿WAMP está corriendo? (ícono verde)
2. ¿cloudflared está ejecutándose? (ventana CMD abierta)
3. ¿La URL es correcta?
4. Ejecutar: `verificar_cloudflare_tunnel.bat`

### "La URL cambió"

**Causa**: Estás usando túnel rápido (Opción 1)
**Solución**: Usar túnel permanente (Opción 2)

### "El servicio no inicia"

**Verificar:**
1. ¿Ejecutaste como Administrador?
2. ¿Existe `config.yml`?
3. Ver logs: `sc query cloudflared`

---

## 📊 Comparación de Opciones

| Característica | Opción 1 (Rápido) | Opción 2 (Permanente) | Opción 3 (Servicio) |
|----------------|-------------------|----------------------|---------------------|
| Tiempo setup | 2 min | 15 min | 20 min |
| URL fija | ❌ | ✅ | ✅ |
| Inicio automático | ❌ | ❌ | ✅ |
| Configuración | Ninguna | Media | Media |
| Uso recomendado | Pruebas | Diario | Profesional |

---

## 🎓 Próximos Pasos

1. **Elegir opción** según tus necesidades
2. **Seguir instrucciones** correspondientes
3. **Probar acceso** desde celular
4. **Compartir URL** con el equipo
5. **Disfrutar** del acceso remoto

---

## 📖 Documentación Completa

Para instrucciones detalladas paso a paso:
→ **`CLOUDFLARE_TUNNEL_SETUP.md`**

---

**¡Tu sistema WAMP ahora es accesible desde internet!** 🌐
