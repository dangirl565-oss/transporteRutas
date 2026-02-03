# FASE 1: Instalación Base de Datos - Sistema de Kilometraje

## 🎯 Objetivo

Preparar la base de datos para el sistema de seguimiento de kilometraje por ruta.

---

## 📋 Pasos de Instalación

### 1. Ejecutar Script de Instalación

Haz doble click en:
```
setup_kilometraje_system.bat
```

**¿Qué hace este script?**
- Agrega columna `kilometraje_carretera` a tabla `vehiculos`
- Crea tabla `ruta_kilometrajes` para registrar cada entrega
- Agrega columnas de kilometraje a tabla `rutas`

### 2. Verificar Instalación

Haz doble click en:
```
verificar_fase1_kilometraje.bat
```

**Resultado esperado:**
```
✅ FASE 1 COMPLETADA EXITOSAMENTE

Estructura de base de datos lista para:
- Registrar kilometraje en cada entrega
- Actualizar kilometraje acumulado de vehículos
- Calcular totales por ruta
```

---

## 🗄️ Cambios en Base de Datos

### Tabla `vehiculos`
Nueva columna:
```sql
kilometraje_carretera DECIMAL(10,2) DEFAULT 0
```
- Almacena el kilometraje acumulado total del vehículo
- Se actualiza automáticamente al completar cada ruta

### Nueva Tabla `ruta_kilometrajes`
```sql
CREATE TABLE ruta_kilometrajes (
    id INT PRIMARY KEY,
    ruta_id INT,
    entrega_numero INT,
    ubicacion VARCHAR(255),
    kilometraje DECIMAL(10,2),
    notas TEXT,
    created_at TIMESTAMP
)
```
- Registra el kilometraje en cada entrega
- Permite trazabilidad completa de la ruta

### Tabla `rutas`
Nuevas columnas:
```sql
kilometraje_inicial DECIMAL(10,2) DEFAULT 0
kilometraje_final DECIMAL(10,2) DEFAULT 0
kilometraje_total DECIMAL(10,2) DEFAULT 0
```
- `inicial`: Kilometraje al comenzar la ruta
- `final`: Kilometraje al terminar la ruta
- `total`: Diferencia (final - inicial)

---

## 📊 Ejemplo de Uso

### Antes de FASE 1:
```
Tabla vehiculos:
- id, placa, marca, modelo, kilometraje (inicial)

Tabla rutas:
- id, vehicleId, choferId, status, startTime, endTime
```

### Después de FASE 1:
```
Tabla vehiculos:
- id, placa, marca, modelo, kilometraje (inicial)
- kilometraje_carretera ← NUEVO (acumulado)

Tabla ruta_kilometrajes: ← NUEVA
- Registro de cada entrega con su kilometraje

Tabla rutas:
- id, vehicleId, choferId, status, startTime, endTime
- kilometraje_inicial ← NUEVO
- kilometraje_final ← NUEVO
- kilometraje_total ← NUEVO
```

---

## 🔄 Flujo del Sistema (Completo)

### Inicio de Ruta:
```
Vehículo: Placa ABC-123
Kilometraje actual: 50,000 km
→ Se guarda en rutas.kilometraje_inicial = 50,000
```

### Durante la Ruta (FASE 2):
```
Entrega 1: El Samán
Conductor ingresa: 50,050 km
→ Se guarda en ruta_kilometrajes

Entrega 2: Mantecal
Conductor ingresa: 50,250 km
→ Se guarda en ruta_kilometrajes
```

### Fin de Ruta (FASE 3):
```
Última entrega: 50,250 km
→ rutas.kilometraje_final = 50,250
→ rutas.kilometraje_total = 250 km
→ vehiculos.kilometraje_carretera = 50,000 + 250 = 50,250 km
```

### Visualización (FASE 4):
```
Admin ve historial:
- Ruta #12: 250 km recorridos
- Detalle: 2 entregas con kilometrajes
```

---

## ⚠️ Notas Importantes

### Compatibilidad:
- ✅ No afecta datos existentes
- ✅ Columnas con valores DEFAULT 0
- ✅ Vehículos actuales mantienen su kilometraje inicial

### Seguridad:
- ✅ Usa `IF NOT EXISTS` para evitar errores
- ✅ Foreign keys con `ON DELETE CASCADE`
- ✅ Índices para optimizar consultas

### Reversión:
Si necesitas deshacer los cambios:
```sql
ALTER TABLE vehiculos DROP COLUMN kilometraje_carretera;
DROP TABLE ruta_kilometrajes;
ALTER TABLE rutas DROP COLUMN kilometraje_inicial;
ALTER TABLE rutas DROP COLUMN kilometraje_final;
ALTER TABLE rutas DROP COLUMN kilometraje_total;
```

---

## 🚀 Próximos Pasos

Después de ejecutar FASE 1:

### FASE 2: Captura en Conductor
- Agregar campo de kilometraje en confirmación de entregas
- Modificar `conductor_view.html`
- Modificar `assets/js/conductor.js`
- Modificar `api/confirm_delivery.php`

### FASE 3: Actualización Automática
- Crear `api/finalizar_ruta.php`
- Calcular totales al completar ruta
- Actualizar kilometraje del vehículo

### FASE 4: Visualización
- Botón "Ver Kilometraje" en historial
- Modal con detalle de entregas
- Crear `api/get_ruta_kilometrajes.php`

---

## 📞 Soporte

Si encuentras algún error:

1. Verifica que WAMP esté corriendo
2. Verifica conexión a base de datos en `config/database.php`
3. Ejecuta `verificar_fase1_kilometraje.bat` para diagnóstico
4. Revisa el archivo `database/add_kilometraje_system.sql`

---

## ✅ Checklist

- [ ] Ejecutar `setup_kilometraje_system.bat`
- [ ] Verificar con `verificar_fase1_kilometraje.bat`
- [ ] Confirmar mensaje "✅ FASE 1 COMPLETADA"
- [ ] Listo para continuar con FASE 2

---

**Fecha:** 2026-01-24  
**Versión:** 1.0  
**Estado:** ✅ LISTO PARA EJECUTAR
