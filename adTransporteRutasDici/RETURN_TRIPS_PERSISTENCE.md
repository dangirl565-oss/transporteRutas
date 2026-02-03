# Implementación de Persistencia para Viajes de Regreso

## 🎯 **Problema Solucionado**

**ANTES**: Los viajes de regreso se almacenaban solo en memoria (array JavaScript) y se perdían al actualizar la página.

**DESPUÉS**: Los viajes de regreso se guardan en la base de datos y persisten entre sesiones.

---

## 🔧 **Cambios Implementados**

### 1. **Nueva Tabla de Base de Datos**
- **Archivo**: `database/return_trips_table.sql`
- **Tabla**: `return_trips`
- **Campos**:
  - `id` - ID único del viaje de regreso
  - `original_route_id` - ID de la ruta original
  - `start_location`, `end_location` - Ubicaciones de inicio y destino
  - `start_coords`, `end_coords` - Coordenadas JSON
  - `intermediate_locations` - Ubicaciones intermedias (JSON)
  - `invoices` - Facturas asignadas con estado (JSON)
  - `status` - Estado: 'active', 'completed', 'discarded'
  - `created_at`, `start_time`, `end_time` - Timestamps
  - `linear_distance`, `osrm_distance` - Distancias calculadas

### 2. **Nueva API REST**
- **Archivo**: `api/return_trips.php`
- **Endpoints**:
  - `GET` - Obtener todos los viajes de regreso
  - `POST` - Crear nuevo viaje de regreso
  - `PUT` - Actualizar viaje (entregar facturas, completar)
  - `DELETE` - Eliminar/descartar viaje

### 3. **Métodos de ApiService**
- **Archivo**: `assets/js/api.js`
- **Nuevos métodos**:
  - `getReturnTrips()` - Cargar viajes desde DB
  - `createReturnTrip(data)` - Crear nuevo viaje
  - `updateReturnTrip(id, data)` - Actualizar viaje
  - `deliverReturnInvoice(tripId, invoiceId, time)` - Entregar factura
  - `completeReturnTrip(id, endTime)` - Completar viaje
  - `deleteReturnTrip(id)` - Eliminar viaje

### 4. **Funciones JavaScript Actualizadas**
- **Archivo**: `assets/js/app.js`
- **Funciones modificadas**:
  - `loadData()` - Ahora carga returnTrips desde API
  - `createReturnTrip()` - Guarda en DB vía API
  - `completeReturnTrip()` - Actualiza estado en DB
  - `deliverReturnInvoice()` - Persiste entrega en DB

---

## 🚀 **Instalación**

### Paso 1: Crear la Tabla de Base de Datos
Ejecuta uno de estos métodos:

**Opción A - Script Automático:**
```
http://tu-servidor/setup_return_trips.php
```

**Opción B - SQL Manual:**
```sql
-- Ejecutar el contenido de database/return_trips_table.sql
```

### Paso 2: Verificar Funcionamiento
1. Actualiza la página de la aplicación
2. Ve a "Rutas Activas" → "Rutas Finalizadas"
3. Crea un viaje de regreso
4. **Actualiza la página** - el viaje debe seguir apareciendo
5. Completa o descarta el viaje - debe persistir el cambio

---

## ✅ **Funcionalidad Completa**

### **Persistencia Garantizada**
- ✅ Crear viaje de regreso → Se guarda en DB
- ✅ Entregar facturas → Se actualiza en DB
- ✅ Completar viaje → Se marca como completado en DB
- ✅ Actualizar página → Los datos persisten
- ✅ Historial de regresos → Se mantiene entre sesiones

### **Estados de Viajes**
- **`active`** - Viaje en progreso (aparece en "Regreso Activo")
- **`completed`** - Viaje terminado (aparece en Historial)
- **`discarded`** - Viaje descartado (no aparece)

### **Sincronización**
- Los datos se cargan desde la DB al iniciar la aplicación
- Todas las operaciones se sincronizan con la base de datos
- Los cambios persisten inmediatamente

---

## 🔍 **Verificación de Funcionamiento**

### Test 1: Crear y Persistir
1. Crea un viaje de regreso
2. Actualiza la página (F5)
3. ✅ El viaje debe aparecer como "Regreso Activo"

### Test 2: Entregar y Persistir
1. Abre un viaje de regreso activo
2. Entrega algunas facturas
3. Actualiza la página
4. ✅ Las entregas deben mantenerse

### Test 3: Completar y Persistir
1. Completa todas las entregas de un viaje
2. Finaliza el viaje
3. Actualiza la página
4. ✅ El viaje debe aparecer en "Historial de Rutas" como regreso completado

---

## 🐛 **Solución de Problemas**

### Error: "Tabla no existe"
```bash
# Ejecutar setup_return_trips.php o crear tabla manualmente
```

### Error: "API no responde"
```bash
# Verificar que api/return_trips.php existe y tiene permisos
# Verificar conexión a base de datos en config/database.php
```

### Los datos no persisten
```bash
# Verificar que la tabla return_trips fue creada correctamente
# Revisar logs de PHP para errores de API
# Verificar que loadData() se ejecuta al cargar la página
```

---

## 📊 **Estructura de Datos**

### Objeto ReturnTrip en JavaScript:
```javascript
{
  id: 123,                    // ID de la base de datos
  originalRouteId: 456,       // ID de la ruta original
  startLocation: "Maracay",   // Ubicación de inicio
  endLocation: "Caracas",     // Ubicación de destino
  startCoords: {lat: 10.2, lng: -67.6},
  endCoords: {lat: 10.5, lng: -66.9},
  intermediateLocations: ["Valencia"],
  invoices: [                 // Facturas con estado
    {
      id: 789,
      number: "FAC-001",
      location: "Valencia",
      amount: 1500.00,
      status: "delivered",      // 'pending' o 'delivered'
      deliveryTime: 1640995200000
    }
  ],
  status: "active",           // 'active', 'completed', 'discarded'
  createdAt: 1640995200000,
  startTime: 1640995200000,
  endTime: null,
  linearDistance: 45.2,
  osrmDistance: 58.7
}
```

---

## 🎉 **Resultado Final**

**PROBLEMA RESUELTO**: Los viajes de regreso ahora persisten correctamente entre sesiones. Al actualizar la página:

- ✅ Los viajes activos siguen apareciendo como "Regreso Activo"
- ✅ Los viajes completados aparecen en el historial
- ✅ Las entregas realizadas se mantienen
- ✅ Los estados se conservan correctamente

**La funcionalidad de viajes de regreso es ahora completamente persistente y confiable.**