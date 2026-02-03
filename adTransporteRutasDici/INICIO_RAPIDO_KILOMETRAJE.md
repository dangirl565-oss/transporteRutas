# 🚗 Sistema de Kilometraje - Inicio Rápido

## 📦 FASE 1: Instalación (5 minutos)

### Paso 1: Instalar
```
Haz doble click en: setup_kilometraje_system.bat
```

### Paso 2: Verificar
```
Haz doble click en: verificar_fase1_kilometraje.bat
```

### Paso 3: Confirmar
```
Debes ver: ✅ FASE 1 COMPLETADA EXITOSAMENTE
```

---

## 🎯 ¿Qué hace FASE 1?

### Base de Datos:
```
vehiculos
├── kilometraje (inicial) ← Ya existía
└── kilometraje_carretera (acumulado) ← NUEVO

ruta_kilometrajes ← NUEVA TABLA
├── ruta_id
├── entrega_numero
├── ubicacion
└── kilometraje

rutas
├── kilometraje_inicial ← NUEVO
├── kilometraje_final ← NUEVO
└── kilometraje_total ← NUEVO
```

---

## 📊 Ejemplo Práctico

### Vehículo: ABC-123
```
Antes:
- Kilometraje inicial: 50,000 km

Después de FASE 1:
- Kilometraje inicial: 50,000 km
- Kilometraje carretera: 0 km (se irá actualizando)
```

### Ruta #12
```
Inicio: 50,000 km
├── Entrega 1 (El Samán): 50,050 km → +50 km
├── Entrega 2 (Mantecal): 50,250 km → +200 km
└── Fin: 50,250 km

Total recorrido: 250 km
Vehículo queda en: 50,250 km
```

---

## 🔄 Fases del Sistema

```
FASE 1: Base de Datos ✅ (AHORA)
   ↓
FASE 2: Captura en Conductor 📱 (Próximo)
   ↓
FASE 3: Actualización Automática 🔄 (Después)
   ↓
FASE 4: Visualización en Admin 📊 (Final)
```

---

## ⚡ Comandos Rápidos

### Instalar:
```bash
setup_kilometraje_system.bat
```

### Verificar:
```bash
verificar_fase1_kilometraje.bat
```

### Ver SQL:
```
database/add_kilometraje_system.sql
```

---

## 📋 Checklist

- [ ] WAMP corriendo
- [ ] Base de datos `sistema_distribucion` activa
- [ ] Ejecutar `setup_kilometraje_system.bat`
- [ ] Ejecutar `verificar_fase1_kilometraje.bat`
- [ ] Ver mensaje "✅ FASE 1 COMPLETADA"
- [ ] Decir "continuar con FASE 2"

---

## 🆘 Problemas Comunes

### Error: "No se puede conectar a la base de datos"
```
Solución: Verifica que WAMP esté corriendo
```

### Error: "Tabla no existe"
```
Solución: Verifica que la base de datos sea 'sistema_distribucion'
```

### Error: "Columna ya existe"
```
Solución: ¡Perfecto! Ya está instalado, continúa con FASE 2
```

---

## 🎉 Después de FASE 1

Estarás listo para:
- ✅ Registrar kilometraje en cada entrega
- ✅ Actualizar automáticamente el vehículo
- ✅ Ver historial detallado de rutas

---

**¡Ejecuta los archivos .bat y avísame cuando veas el mensaje de éxito!**
