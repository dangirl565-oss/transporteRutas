<?php
require_once 'config/database.php';

header('Content-Type: text/html; charset=utf-8');

echo "<h2>Calcular Distancias de Ruta #12</h2>";

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Cargar coordenadas
    $locationsJson = file_get_contents('locations.json');
    $locations = json_decode($locationsJson, true);
    
    // Crear mapa de coordenadas
    $coordsMap = [];
    foreach ($locations as $loc) {
        $coordsMap[$loc['name']] = ['lat' => $loc['lat'], 'lng' => $loc['lng']];
    }
    
    // Función para buscar coordenadas de forma flexible
    function findCoords($locationName, $coordsMap) {
        // Búsqueda exacta
        if (isset($coordsMap[$locationName])) {
            return $coordsMap[$locationName];
        }
        
        // Búsqueda flexible
        $normalized = strtolower(trim($locationName));
        foreach ($coordsMap as $key => $coords) {
            $normalizedKey = strtolower($key);
            if (strpos($normalizedKey, $normalized) !== false || strpos($normalized, $normalizedKey) !== false) {
                return $coords;
            }
        }
        
        return null;
    }
    
    // Función para calcular distancia entre dos puntos (Haversine)
    function calculateDistance($lat1, $lon1, $lat2, $lon2) {
        $earthRadius = 6371; // km
        
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);
        
        $a = sin($dLat/2) * sin($dLat/2) +
             cos(deg2rad($lat1)) * cos(deg2rad($lat2)) *
             sin($dLon/2) * sin($dLon/2);
        
        $c = 2 * atan2(sqrt($a), sqrt(1-$a));
        
        return $earthRadius * $c;
    }
    
    // Obtener ruta #12
    $stmt = $pdo->query("SELECT id, invoices FROM rutas WHERE id = 12");
    $route = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$route) {
        echo "<p style='color: red;'>❌ Ruta #12 no encontrada</p>";
        exit;
    }
    
    $invoices = json_decode($route['invoices'], true);
    
    if (!$invoices) {
        echo "<p style='color: red;'>❌ La ruta no tiene facturas</p>";
        exit;
    }
    
    // Obtener ubicaciones únicas
    $uniqueLocations = [];
    foreach ($invoices as $invoice) {
        $loc = $invoice['location'];
        if (!in_array($loc, $uniqueLocations)) {
            $uniqueLocations[] = $loc;
        }
    }
    
    echo "<h3>Ubicaciones en la ruta:</h3>";
    echo "<ul>";
    foreach ($uniqueLocations as $loc) {
        echo "<li>$loc</li>";
    }
    echo "</ul>";
    
    // Calcular distancia lineal total
    $totalDistance = 0;
    $validCoords = [];
    
    foreach ($uniqueLocations as $loc) {
        $coords = findCoords($loc, $coordsMap);
        if ($coords) {
            $validCoords[] = ['name' => $loc, 'coords' => $coords];
            echo "<p>✅ Coordenadas encontradas para: $loc</p>";
        } else {
            echo "<p style='color: orange;'>⚠️ No se encontraron coordenadas para: $loc</p>";
        }
    }
    
    if (count($validCoords) >= 2) {
        // Calcular distancia lineal
        for ($i = 0; $i < count($validCoords) - 1; $i++) {
            $from = $validCoords[$i]['coords'];
            $to = $validCoords[$i + 1]['coords'];
            
            $distance = calculateDistance($from['lat'], $from['lng'], $to['lat'], $to['lng']);
            $totalDistance += $distance;
            
            echo "<p>📏 {$validCoords[$i]['name']} → {$validCoords[$i + 1]['name']}: " . number_format($distance, 2) . " km (lineal)</p>";
        }
        
        echo "<hr>";
        echo "<h3>Distancia Total Lineal: " . number_format($totalDistance, 2) . " km</h3>";
        
        // Calcular distancia OSRM (por carretera)
        echo "<hr>";
        echo "<h3>Calculando distancia por carretera (OSRM)...</h3>";
        
        // Construir coordenadas para OSRM (formato: lng,lat;lng,lat;...)
        $osrmCoords = [];
        foreach ($validCoords as $loc) {
            $osrmCoords[] = $loc['coords']['lng'] . ',' . $loc['coords']['lat'];
        }
        $coordsString = implode(';', $osrmCoords);
        
        // Llamar a OSRM API
        $osrmUrl = "http://router.project-osrm.org/route/v1/driving/{$coordsString}?overview=false&geometries=geojson";
        
        echo "<p>🌐 Consultando OSRM API...</p>";
        
        $context = stream_context_create([
            'http' => [
                'timeout' => 10,
                'user_agent' => 'DistribuSys/1.0'
            ]
        ]);
        
        $osrmResponse = @file_get_contents($osrmUrl, false, $context);
        
        $osrmDistance = 0;
        
        if ($osrmResponse) {
            $osrmData = json_decode($osrmResponse, true);
            
            if (isset($osrmData['code']) && $osrmData['code'] === 'Ok' && isset($osrmData['routes'][0]['distance'])) {
                // OSRM devuelve distancia en metros, convertir a km
                $osrmDistance = $osrmData['routes'][0]['distance'] / 1000;
                
                echo "<p style='color: green;'>✅ Distancia OSRM calculada: " . number_format($osrmDistance, 2) . " km</p>";
                
                // Mostrar duración estimada
                if (isset($osrmData['routes'][0]['duration'])) {
                    $durationMinutes = round($osrmData['routes'][0]['duration'] / 60);
                    echo "<p>⏱️ Tiempo estimado: " . $durationMinutes . " minutos</p>";
                }
            } else {
                echo "<p style='color: orange;'>⚠️ OSRM no pudo calcular la ruta</p>";
                echo "<p style='font-size: 12px;'>Respuesta: " . substr($osrmResponse, 0, 200) . "...</p>";
            }
        } else {
            echo "<p style='color: orange;'>⚠️ No se pudo conectar con OSRM API</p>";
            echo "<p style='font-size: 12px;'>Esto puede deberse a problemas de conectividad o el servicio no está disponible</p>";
        }
        
        // Actualizar en la base de datos
        $stmt = $pdo->prepare("UPDATE rutas SET linear_distance = :linear, osrm_distance = :osrm WHERE id = 12");
        $stmt->execute([
            'linear' => $totalDistance,
            'osrm' => $osrmDistance
        ]);
        
        echo "<p style='color: green;'>✅ Distancias actualizadas en la base de datos</p>";
        
        echo "<hr>";
        echo "<h3>📊 Resumen Final</h3>";
        echo "<table border='1' cellpadding='10' style='margin: 10px 0;'>";
        echo "<tr><th>Tipo</th><th>Distancia</th></tr>";
        echo "<tr><td>Distancia Lineal (línea recta)</td><td><strong>" . number_format($totalDistance, 2) . " km</strong></td></tr>";
        echo "<tr><td>Distancia por Carretera (OSRM)</td><td><strong>" . number_format($osrmDistance, 2) . " km</strong></td></tr>";
        
        if ($osrmDistance > 0) {
            $difference = $osrmDistance - $totalDistance;
            $percentMore = round(($difference / $totalDistance) * 100);
            echo "<tr><td>Diferencia</td><td>+" . number_format($difference, 2) . " km (+{$percentMore}%)</td></tr>";
        }
        
        echo "</table>";
        
    } else {
        echo "<p style='color: red;'>❌ No hay suficientes ubicaciones con coordenadas válidas</p>";
    }
    
    echo "<hr>";
    echo "<p><a href='conductor_view.html'>→ Volver a vista de conductor</a></p>";
    
} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Error: " . $e->getMessage() . "</p>";
}
?>
