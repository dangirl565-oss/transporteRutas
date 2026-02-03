# Implementación: Ruta OSRM con Centro de Distribución

## Cambios Implementados

### 1. Base de Datos
**Campo agregado a tabla `rutas`:**
- `includes_base` (TINYINT(1), DEFAULT 1)
- Indica si la ruta incluye el Centro de Distribución (Galpón Arabito) como punto de partida

### 2. API Backend
**Archivo modificado:** `api/get_conductor_route.php`

**Cambios:**
- Agregado campo `includes_base` en la consulta SQL
- Incluido `includesBase` en la respuesta JSON como booleano

**Respuesta de API actualizada:**
```json
{
  "success": true,
  "has_route": true,
  "route": {
    "id": 12,
    "includesBase": true,
    "linear_distance": 168.65,
    "osrm_distance": 197.13,
    "locations": [...]
  }
}
```

### 3. Frontend - Vista de Conductor
**Archivo modificado:** `assets/js/conductor.js`

**Función actualizada:** `drawRouteLines()`

**Comportamiento:**
1. Verifica si `routeData.includesBase` es `true`
2. Si es true, busca coordenadas de "Galpón Arabito"
3. Agrega el punto base al inicio del array de ubicaciones
4. Llama a OSRM con todas las ubicaciones (base + destinos)
5. Dibuja la ruta completa por carretera

**Marcadores en el mapa:**
- **BASE** (azul): Centro de Distribución Galpón Arabito
- **Ubicaciones** (naranja/verde): Puntos de entrega
- **FIN** (rojo): Última ubicación de entrega

**Ícono especial:**
- Marcador con ícono de almacén (warehouse) para el Centro de Distribución
- Popup: "Centro de Distribución - Galpón Arabito - Punto de partida"

## Visualización en el Mapa

### Con Base (includesBase = true)
```
🏭 BASE (Galpón Arabito)
  ↓ (ruta por carretera)
📦 Elorza
  ↓ (ruta por carretera)
📦 Bruzual
  ↓ (ruta por carretera)
🏁 Mantecal (FIN)
```

### Sin Base (includesBase = false)
```
🟢 INICIO (Elorza)
  ↓ (ruta por carretera)
📦 Bruzual
  ↓ (ruta por carretera)
🏁 Mantecal (FIN)
```

## Características

### Ruta OSRM Real
- ✅ Sigue carreteras reales (no líneas rectas)
- ✅ Calcula distancia precisa por carretera
- ✅ Incluye punto base si está configurado
- ✅ Geometría completa de la ruta

### Marcadores Visuales
- 🏭 **BASE**: Azul con ícono de almacén
- 🟢 **INICIO**: Verde (si no hay base)
- 📦 **Entregas**: Naranja (pendiente) / Verde (entregado)
- 🏁 **FIN**: Rojo

### Respaldo
Si OSRM falla:
- Dibuja líneas rectas naranjas punteadas
- Calcula distancia lineal
- Mantiene funcionalidad del mapa

## Ejemplo de Ruta #12

**Configuración:**
- `includes_base`: 1 (true)
- Ubicaciones: Elorza, Bruzual, Mantecal

**Ruta completa:**
1. Galpón Arabito (BASE) → Elorza
2. Elorza → Bruzual
3. Bruzual → Mantecal (FIN)

**Distancias:**
- Lineal: 168.65 km (sin base)
- OSRM: 197.13 km (sin base)
- Con base: Se recalcula automáticamente al cargar el mapa

## Coordenadas del Centro de Distribución

**Nombre en locations.json:** "Galpon Arabito"
- Búsqueda flexible: acepta "Galpón Arabito", "Galpon Arabito", etc.
- Se agrega automáticamente al inicio si `includesBase = true`

## Notas Técnicas

### Orden de Ejecución
1. Cargar ruta desde API
2. Verificar `includesBase`
3. Si true, agregar base al inicio
4. Construir string de coordenadas OSRM
5. Llamar a OSRM API
6. Dibujar geometría en mapa
7. Agregar marcadores

### Formato OSRM
```
https://router.project-osrm.org/route/v1/driving/
  lng1,lat1;lng2,lat2;lng3,lat3
  ?overview=full&geometries=geojson
```

### Respuesta OSRM
```json
{
  "code": "Ok",
  "routes": [{
    "distance": 197130,  // metros
    "duration": 13020,   // segundos
    "geometry": {
      "coordinates": [[lng, lat], [lng, lat], ...]
    }
  }]
}
```

## Pruebas

### Verificar Ruta #12
```bash
php test_conductor_view_final.php
```

### Login de Conductor
- Usuario: 20091742
- Contraseña: 1742
- URL: conductor_login.html

### Verificar en Mapa
1. Login como conductor
2. Ver mapa cargado
3. Verificar marcador BASE (azul con ícono almacén)
4. Verificar ruta azul siguiendo carreteras
5. Verificar distancias actualizadas

## Archivos Modificados
- `api/get_conductor_route.php` - API actualizada
- `assets/js/conductor.js` - Lógica de mapa con base
- Base de datos: Campo `includes_base` agregado

## Próximos Pasos (Opcional)

### Recalcular Distancias con Base
Actualizar `calculate_route_distances.php` para incluir base en cálculos:
```php
if ($route['includes_base']) {
    array_unshift($uniqueLocations, 'Galpon Arabito');
}
```

### Mostrar Distancia con Base
Agregar indicador en UI:
```
Distancia Total: 250 km
(incluye 50 km desde Centro de Distribución)
```
