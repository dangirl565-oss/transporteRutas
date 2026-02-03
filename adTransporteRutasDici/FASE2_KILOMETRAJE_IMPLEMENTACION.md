# FASE 2: Captura de Kilometraje en Conductor

## 🎯 Objetivo
Agregar un campo en el modal de confirmación de entregas para que el conductor ingrese el kilometraje actual del vehículo.

---

## 📋 Cambios a Realizar

### 1. `conductor_view.html`
**NO requiere cambios** - El modal ya existe y es dinámico

### 2. `assets/js/conductor.js`
**Modificar función `confirmDelivery()`:**
- Agregar campo de kilometraje en el HTML del modal
- Agregar validación del campo

**Modificar función `submitDeliveryConfirmation()`:**
- Capturar valor del kilometraje
- Validar que sea numérico y mayor a 0
- Enviar kilometraje en el JSON al API

### 3. `api/confirm_delivery.php`
**Agregar lógica:**
- Recibir kilometraje del POST
- Validar kilometraje
- Guardar en tabla `ruta_kilometrajes`
- Actualizar `rutas.kilometraje_inicial` (primera entrega)
- Actualizar `rutas.kilometraje_final` (última entrega)

---

## 🎨 Diseño del Campo

### Ubicación en el Modal:
```
┌─────────────────────────────────────┐
│ Confirmar Entrega                   │
├─────────────────────────────────────┤
│ 📍 El Samán                         │
│                                     │
│ Total facturas: 3                   │
│ Pendientes: 3                       │
│                                     │
│ ☑ Factura #001                      │
│ ☑ Factura #002                      │
│ ☑ Factura #003                      │
│                                     │
│ 🚗 Kilometraje Actual del Vehículo  │ ← NUEVO
│ ┌─────────────────────────────────┐ │
│ │ 50250                           │ │
│ └─────────────────────────────────┘ │
│ Ingresa el kilometraje que marca    │
│ el odómetro del vehículo ahora      │
│                                     │
│ 💬 Comentarios (opcional)           │
│ ┌─────────────────────────────────┐ │
│ │                                 │ │
│ └─────────────────────────────────┘ │
│                                     │
│ [Cancelar]  [Confirmar Entrega]    │
└─────────────────────────────────────┘
```

---

## 🔧 Implementación Detallada

### Paso 1: Modificar `assets/js/conductor.js`

#### En función `confirmDelivery()`:
Agregar después de la lista de facturas y antes de comentarios:

```javascript
<div class="kilometraje-section">
    <label for="deliveryKilometraje">
        <i class="fas fa-tachometer-alt"></i> Kilometraje Actual del Vehículo *
    </label>
    <input 
        type="number" 
        id="deliveryKilometraje" 
        placeholder="Ej: 50250"
        step="0.01"
        min="0"
        required
    >
    <small style="color: #666; display: block; margin-top: 5px;">
        Ingresa el kilometraje que marca el odómetro del vehículo en este momento
    </small>
</div>
```

#### En función `submitDeliveryConfirmation()`:
Agregar validación y captura:

```javascript
// Capturar kilometraje
const kilometraje = parseFloat(document.getElementById('deliveryKilometraje').value);

// Validar kilometraje
if (!kilometraje || kilometraje <= 0) {
    alert('Debes ingresar un kilometraje válido');
    confirmBtn.disabled = false;
    confirmBtn.innerHTML = '<i class="fas fa-check"></i> Confirmar Entrega';
    return;
}

// Agregar al body del fetch:
body: JSON.stringify({
    routeId: routeData.id,
    invoiceIds: invoiceIds,
    locationName: locationName,
    comments: comments,
    kilometraje: kilometraje  // ← NUEVO
})
```

### Paso 2: Modificar `api/confirm_delivery.php`

#### Recibir y validar:
```php
$kilometraje = isset($data['kilometraje']) ? floatval($data['kilometraje']) : 0;

if ($kilometraje <= 0) {
    echo json_encode([
        'success' => false,
        'message' => 'Kilometraje inválido'
    ]);
    exit;
}
```

#### Guardar en `ruta_kilometrajes`:
```php
// Contar entregas de esta ruta
$stmt = $db->prepare("SELECT COUNT(*) as total FROM ruta_kilometrajes WHERE ruta_id = ?");
$stmt->execute([$routeId]);
$count = $stmt->fetch(PDO::FETCH_ASSOC);
$entregaNumero = $count['total'] + 1;

// Insertar registro
$stmt = $db->prepare("
    INSERT INTO ruta_kilometrajes 
    (ruta_id, entrega_numero, ubicacion, kilometraje, notas, created_at) 
    VALUES (?, ?, ?, ?, ?, NOW())
");
$stmt->execute([
    $routeId,
    $entregaNumero,
    $locationName,
    $kilometraje,
    $comments
]);
```

#### Actualizar tabla `rutas`:
```php
// Si es la primera entrega, guardar kilometraje_inicial
if ($entregaNumero == 1) {
    $stmt = $db->prepare("UPDATE rutas SET kilometraje_inicial = ? WHERE id = ?");
    $stmt->execute([$kilometraje, $routeId]);
}

// Siempre actualizar kilometraje_final (será el último)
$stmt = $db->prepare("UPDATE rutas SET kilometraje_final = ? WHERE id = ?");
$stmt->execute([$kilometraje, $routeId]);

// Calcular total
$stmt = $db->prepare("
    UPDATE rutas 
    SET kilometraje_total = kilometraje_final - kilometraje_inicial 
    WHERE id = ?
");
$stmt->execute([$routeId]);
```

---

## ✅ Validaciones

### Frontend (JavaScript):
- ✅ Campo obligatorio
- ✅ Debe ser numérico
- ✅ Debe ser mayor a 0
- ✅ Permitir decimales (ej: 50250.5)

### Backend (PHP):
- ✅ Validar que kilometraje existe
- ✅ Validar que es numérico
- ✅ Validar que es mayor a 0
- ✅ Validar que la ruta existe

---

## 🧪 Pruebas

### Caso 1: Primera Entrega
```
Entrada: 50000 km
Resultado:
- ruta_kilometrajes: entrega_numero=1, kilometraje=50000
- rutas: kilometraje_inicial=50000, kilometraje_final=50000, kilometraje_total=0
```

### Caso 2: Segunda Entrega
```
Entrada: 50250 km
Resultado:
- ruta_kilometrajes: entrega_numero=2, kilometraje=50250
- rutas: kilometraje_inicial=50000, kilometraje_final=50250, kilometraje_total=250
```

### Caso 3: Tercera Entrega
```
Entrada: 50500 km
Resultado:
- ruta_kilometrajes: entrega_numero=3, kilometraje=50500
- rutas: kilometraje_inicial=50000, kilometraje_final=50500, kilometraje_total=500
```

---

## 📊 Flujo Completo

```
1. Conductor llega a ubicación
   ↓
2. Click en "Confirmar Entrega"
   ↓
3. Modal se abre con:
   - Lista de facturas
   - Campo de kilometraje ← NUEVO
   - Comentarios
   ↓
4. Conductor ingresa: 50250 km
   ↓
5. Click en "Confirmar Entrega"
   ↓
6. JavaScript valida kilometraje
   ↓
7. Envía a API con kilometraje
   ↓
8. PHP guarda en ruta_kilometrajes
   ↓
9. PHP actualiza rutas (inicial/final/total)
   ↓
10. Respuesta exitosa
   ↓
11. UI se actualiza
```

---

## 🎨 Estilos CSS

Agregar a `assets/css/conductor.css`:

```css
.kilometraje-section {
    margin: 20px 0;
    padding: 15px;
    background: #f8f9fa;
    border-radius: 8px;
    border-left: 4px solid #667eea;
}

.kilometraje-section label {
    display: block;
    font-weight: 600;
    margin-bottom: 8px;
    color: #333;
}

.kilometraje-section label i {
    color: #667eea;
    margin-right: 5px;
}

.kilometraje-section input {
    width: 100%;
    padding: 12px;
    border: 2px solid #ddd;
    border-radius: 6px;
    font-size: 16px;
    transition: border-color 0.3s;
}

.kilometraje-section input:focus {
    outline: none;
    border-color: #667eea;
}

.kilometraje-section small {
    font-size: 13px;
}
```

---

## 📝 Notas Importantes

1. **Campo Obligatorio**: El conductor DEBE ingresar el kilometraje
2. **Validación Doble**: Frontend y Backend validan
3. **Decimales**: Se permiten para mayor precisión
4. **Primera Entrega**: Guarda `kilometraje_inicial`
5. **Última Entrega**: Actualiza `kilometraje_final`
6. **Cálculo Automático**: `kilometraje_total` se calcula en cada entrega

---

## 🚀 Próximos Pasos

Después de implementar FASE 2:
- FASE 3: Actualizar `vehiculos.kilometraje_carretera` al completar ruta
- FASE 4: Visualizar kilometrajes en historial de admin

---

**Estado:** 📝 Listo para implementar  
**Archivos a modificar:** 2 (conductor.js, confirm_delivery.php)  
**Archivos a crear:** 0  
**Tiempo estimado:** 30 minutos
