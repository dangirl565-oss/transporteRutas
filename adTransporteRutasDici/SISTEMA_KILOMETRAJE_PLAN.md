# Sistema de Kilometraje por Ruta - Plan de Implementación

## Objetivo
Implementar un sistema completo de seguimiento de kilometraje que:
- Registre el kilometraje en cada entrega
- Actualice automáticamente el kilometraje del vehículo
- Muestre el detalle en el historial de rutas

---

## FASE 1: Base de Datos ✅ (EJECUTAR AHORA)

### Archivos Creados:
- `database/add_kilometraje_system.sql`
- `setup_kilometraje_system.php`
- `setup_kilometraje_system.bat`

### Cambios en Base de Datos:

#### Tabla `vehiculos`:
- Nueva columna: `kilometraje_carretera` (DECIMAL 10,2)
  - Almacena el kilometraje acumulado total del vehículo

#### Nueva Tabla `ruta_kilometrajes`:
```sql
- id (PK)
- ruta_id (FK a rutas)
- entrega_numero (INT)
- ubicacion (VARCHAR 255)
- kilometraje (DECIMAL 10,2)
- notas (TEXT)
- created_at (TIMESTAMP)
```

#### Tabla `rutas`:
- Nueva columna: `kilometraje_inicial` (DECIMAL 10,2)
- Nueva columna: `kilometraje_final` (DECIMAL 10,2)
- Nueva columna: `kilometraje_total` (DECIMAL 10,2)

### Ejecutar:
```bash
setup_kilometraje_system.bat
```

---

## FASE 2: Captura de Kilometraje en Conductor 📱

### Archivos a Modificar:
1. `conductor_view.html` - Agregar campo de kilometraje en modal
2. `assets/js/conductor.js` - Capturar y enviar kilometraje
3. `api/confirm_delivery.php` - Guardar kilometraje en BD

### Funcionalidad:
1. Al hacer click en "Confirmar Entrega"
2. Mostrar modal con:
   - Ubicación
   - Facturas a confirmar
   - **NUEVO:** Campo "Kilometraje actual del vehículo"
3. Guardar en tabla `ruta_kilometrajes`

### Validaciones:
- Kilometraje debe ser numérico
- Kilometraje debe ser mayor al anterior
- Campo obligatorio

---

## FASE 3: Actualización Automática del Vehículo 🚗

### Archivos a Modificar:
1. `api/rutas.php` - Al finalizar ruta (status = completed)
2. Crear `api/finalizar_ruta.php` - Endpoint específico

### Lógica:
1. Al completar todas las entregas de una ruta:
   - Calcular `kilometraje_total` = último_km - primer_km
   - Actualizar `rutas.kilometraje_inicial`
   - Actualizar `rutas.kilometraje_final`
   - Actualizar `rutas.kilometraje_total`
   - **Sumar** `kilometraje_total` a `vehiculos.kilometraje_carretera`

### Ejemplo:
```
Vehículo tenía: 50,000 km
Ruta recorrió: 250 km
Vehículo queda: 50,250 km
```

---

## FASE 4: Visualización en Historial de Rutas 📊

### Archivos a Modificar:
1. `index.html` - Agregar botón "Ver Kilometraje" en cards
2. `assets/js/app.js` - Función para mostrar modal de kilometraje
3. `api/get_ruta_kilometrajes.php` - Obtener detalle de kilometrajes

### UI en Historial:

#### Card de Ruta:
```
┌─────────────────────────────────────┐
│ Ruta #12 - Completada              │
│ Conductor: Jose Angel              │
│ [🚗 Ver Kilometraje]               │ ← NUEVO BOTÓN
└─────────────────────────────────────┘
```

#### Modal de Kilometraje:
```
┌─────────────────────────────────────────────┐
│ 🚗 Detalle de Kilometraje - Ruta #12       │
├─────────────────────────────────────────────┤
│ Kilometraje Inicial: 50,000 km             │
│ Kilometraje Final:   50,250 km             │
│ Total Recorrido:     250 km                │
├─────────────────────────────────────────────┤
│ Detalle por Entrega:                        │
│                                             │
│ 1. ARABITO EL SAMÁN                         │
│    Kilometraje: 50,050 km (+50 km)         │
│                                             │
│ 2. Arabito "Sucursal Mantecal"             │
│    Kilometraje: 50,250 km (+200 km)        │
│                                             │
└─────────────────────────────────────────────┘
```

---

## Flujo Completo del Sistema

### 1. Inicio de Ruta:
- Admin asigna ruta al conductor
- Sistema registra `kilometraje_inicial` del vehículo

### 2. Durante la Ruta:
- Conductor llega a ubicación
- Click en "Confirmar Entrega"
- Ingresa kilometraje actual: **50,050 km**
- Sistema guarda en `ruta_kilometrajes`

### 3. Siguiente Entrega:
- Conductor llega a siguiente ubicación
- Click en "Confirmar Entrega"
- Ingresa kilometraje actual: **50,250 km**
- Sistema guarda en `ruta_kilometrajes`

### 4. Fin de Ruta:
- Todas las entregas completadas
- Sistema calcula:
  - `kilometraje_total` = 50,250 - 50,000 = **250 km**
- Actualiza `vehiculos.kilometraje_carretera`:
  - Antes: 50,000 km
  - Después: 50,250 km

### 5. Visualización:
- Admin abre "Historial de Rutas"
- Ve card de Ruta #12
- Click en "Ver Kilometraje"
- Ve detalle completo

---

## Beneficios del Sistema

✅ **Control de Kilometraje**: Seguimiento preciso por vehículo
✅ **Trazabilidad**: Registro de cada entrega con su kilometraje
✅ **Actualización Automática**: No requiere entrada manual del admin
✅ **Historial Completo**: Detalle de cada ruta
✅ **Reportes**: Base para análisis de costos y mantenimiento

---

## Orden de Ejecución

### Ahora (FASE 1):
```bash
setup_kilometraje_system.bat
```

### Después (FASE 2-4):
Te iré guiando paso a paso para implementar cada fase.

---

## Archivos que se Crearán/Modificarán

### FASE 1 (Completada):
- ✅ `database/add_kilometraje_system.sql`
- ✅ `setup_kilometraje_system.php`
- ✅ `setup_kilometraje_system.bat`

### FASE 2:
- 📝 `conductor_view.html` (modificar)
- 📝 `assets/js/conductor.js` (modificar)
- 📝 `api/confirm_delivery.php` (modificar)

### FASE 3:
- 📝 `api/finalizar_ruta.php` (crear)
- 📝 `api/rutas.php` (modificar)

### FASE 4:
- 📝 `api/get_ruta_kilometrajes.php` (crear)
- 📝 `index.html` (modificar)
- 📝 `assets/js/app.js` (modificar)
- 📝 `assets/css/styles.css` (agregar estilos)

---

## Próximo Paso

**Ejecuta FASE 1 ahora:**
```
setup_kilometraje_system.bat
```

Después de ejecutarlo, dime "continuar con FASE 2" y seguimos.
