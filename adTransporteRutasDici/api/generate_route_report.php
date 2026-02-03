<?php
// Configurar manejo de errores
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Set timezone to Venezuela (UTC-4)
date_default_timezone_set('America/Caracas');

require_once '../config/database.php';
require_once '../models/Ruta.php';

// Function to calculate linear distance from invoices
function calculateLinearDistanceFromInvoices($invoices) {
    if (empty($invoices)) return 0;
    
    // Base location coordinates (Galpon Arabito or fallback)
    $baseLocation = ['lat' => 10.1731814, 'lng' => -67.9771828]; // Galpon Arabito
    
    // Location coordinates (simplified set for PDF calculation)
    $locationCoords = [
        "Elorza" => ['lat' => 7.0620, 'lng' => -69.4980],
        "Bruzual" => ['lat' => 7.9150, 'lng' => -69.3250],
        "Mantecal" => ['lat' => 7.5560, 'lng' => -69.1360],
        "El Saman" => ['lat' => 7.9333, 'lng' => -68.7167],
        "Achaguas" => ['lat' => 7.4600, 'lng' => -68.2260],
        "San Fernando 1" => ['lat' => 7.8878, 'lng' => -67.4724],
        "San Fernando 2" => ['lat' => 7.8900, 'lng' => -67.4700],
        "San Fernando 3" => ['lat' => 7.9000, 'lng' => -67.4650],
        "Camaguan" => ['lat' => 8.1220, 'lng' => -67.6020],
        "Calabozo" => ['lat' => 8.9240, 'lng' => -67.4290],
        "San Juan de los Morros 1" => ['lat' => 9.9115, 'lng' => -67.3538],
        "San Juan de los Morros 2" => ['lat' => 9.9200, 'lng' => -67.3600],
        "San sebastia" => ['lat' => 9.9458, 'lng' => -67.1772],
        "Altagracia" => ['lat' => 9.8601, 'lng' => -66.3813],
        "El sombrero" => ['lat' => 9.3800, 'lng' => -67.0550],
        "Valle la Pascua 1" => ['lat' => 9.2155, 'lng' => -66.0097],
        "Valle la Pascua 2" => ['lat' => 9.2200, 'lng' => -66.0100],
        "Zaraza" => ['lat' => 9.3500, 'lng' => -65.3245],
        "Pariaguan" => ['lat' => 8.8475, 'lng' => -64.7061],
        "Anaco" => ['lat' => 9.4300, 'lng' => -64.4700],
        "Aragua Barcelona" => ['lat' => 9.4500, 'lng' => -64.8300],
        "Cantaura" => ['lat' => 9.3000, 'lng' => -64.3500],
        "Punta de mata" => ['lat' => 9.6833, 'lng' => -63.6000],
        "Maracay" => ['lat' => 10.2469, 'lng' => -67.5958],
        "Guacara" => ['lat' => 10.2289, 'lng' => -67.8767],
        "Tocuyito" => ['lat' => 10.1246, 'lng' => -68.0496],
        "Tinaquillo" => ['lat' => 9.9167, 'lng' => -68.3000],
        "San carlos" => ['lat' => 9.6612, 'lng' => -68.5827],
        "Turen" => ['lat' => 9.3333, 'lng' => -69.0500],
        "Carora" => ['lat' => 10.1753, 'lng' => -70.0828]
    ];
    
    $totalDistance = 0;
    $prevLocation = $baseLocation;
    
    // Get unique locations
    $uniqueLocations = [];
    $seenLocations = [];
    
    foreach ($invoices as $invoice) {
        $location = isset($invoice['location']) ? $invoice['location'] : '';
        if (!in_array($location, $seenLocations) && isset($locationCoords[$location])) {
            $seenLocations[] = $location;
            $uniqueLocations[] = $locationCoords[$location];
        }
    }
    
    // Calculate distance between consecutive locations
    foreach ($uniqueLocations as $location) {
        if ($prevLocation) {
            $distance = calculateHaversineDistance(
                $prevLocation['lat'], 
                $prevLocation['lng'], 
                $location['lat'], 
                $location['lng']
            );
            $totalDistance += $distance;
            $prevLocation = $location;
        }
    }
    
    return $totalDistance;
}

// Haversine distance calculation
function calculateHaversineDistance($lat1, $lon1, $lat2, $lon2) {
    $R = 6371; // Radius of the earth in km
    $dLat = degToRad($lat2 - $lat1);
    $dLon = degToRad($lon2 - $lon1);
    $a = sin($dLat/2) * sin($dLat/2) + cos(degToRad($lat1)) * cos(degToRad($lat2)) * sin($dLon/2) * sin($dLon/2);
    $c = 2 * atan2(sqrt($a), sqrt(1-$a));
    $d = $R * $c; // Distance in km
    return $d;
}

function degToRad($deg) {
    return $deg * (M_PI/180);
}

// Verificar si se proporcionó el ID
if (!isset($_GET['id']) || empty($_GET['id'])) {
    http_response_code(400);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'ID de ruta requerido']);
    exit;
}

$routeId = intval($_GET['id']);

if ($routeId <= 0) {
    http_response_code(400);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'ID de ruta inválido']);
    exit;
}

try {
    $database = new Database();
    $db = $database->getConnection();
    
    if (!$db) {
        throw new Exception('Error de conexión a la base de datos');
    }
    
    $ruta = new Ruta($db);
    $ruta->id = $routeId;
    
    $routeData = $ruta->readOne();
    
    if (!$routeData) {
        http_response_code(404);
        header('Content-Type: application/json');
        echo json_encode(['error' => 'Ruta no encontrada']);
        exit;
    }

    // Generar HTML que se puede imprimir como PDF
    generateHTMLReport($routeData);
    
} catch (Exception $e) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Error al generar el reporte: ' . $e->getMessage()]);
    exit;
}

function generateHTMLReport($routeData) {
    // Configurar headers para HTML
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-cache, must-revalidate');
    header('Expires: Sat, 26 Jul 1997 05:00:00 GMT');
    
    // Validar y procesar datos de forma segura
    $routeId = isset($routeData['id']) ? $routeData['id'] : 'N/A';
    
    // Process times - show both original and manual if available
    $originalStartTime = isset($routeData['startTime']) && $routeData['startTime'] ? 
        $routeData['startTime'] : null;
    $originalEndTime = isset($routeData['endTime']) && $routeData['endTime'] ? 
        $routeData['endTime'] : null;
    
    $manualStartTime = isset($routeData['manualStartTime']) && $routeData['manualStartTime'] ? 
        $routeData['manualStartTime'] : null;
    $manualEndTime = isset($routeData['manualEndTime']) && $routeData['manualEndTime'] ? 
        $routeData['manualEndTime'] : null;
    
    // Determine which times to use for calculations (prefer manual if available)
    $effectiveStartTime = $manualStartTime ?: $originalStartTime;
    $effectiveEndTime = $manualEndTime ?: $originalEndTime;
    
    // Format display times
    $startTimeDisplay = '';
    $endTimeDisplay = '';
    
    if ($originalStartTime) {
        $startTimeDisplay = date('d/m/Y H:i', (int)($originalStartTime / 1000));
        if ($manualStartTime && $manualStartTime !== $originalStartTime) {
            $startTimeDisplay .= '<br><small style="color: #e67e22;"><strong>Editado:</strong> ' . 
                date('d/m/Y H:i', (int)($manualStartTime / 1000)) . '</small>';
        }
    } elseif ($manualStartTime) {
        $startTimeDisplay = date('d/m/Y H:i', (int)($manualStartTime / 1000)) . ' <small>(Solo manual)</small>';
    } else {
        $startTimeDisplay = 'No disponible';
    }
    
    if ($originalEndTime) {
        $endTimeDisplay = date('d/m/Y H:i', (int)($originalEndTime / 1000));
        if ($manualEndTime && $manualEndTime !== $originalEndTime) {
            $endTimeDisplay .= '<br><small style="color: #e67e22;"><strong>Editado:</strong> ' . 
                date('d/m/Y H:i', (int)($manualEndTime / 1000)) . '</small>';
        }
    } elseif ($manualEndTime) {
        $endTimeDisplay = date('d/m/Y H:i', (int)($manualEndTime / 1000)) . ' <small>(Solo manual)</small>';
    } else {
        $endTimeDisplay = 'En progreso';
    }
    
    // Calculate duration if both times are available
    $duration = 'N/A';
    $durationInfo = '';
    if ($effectiveStartTime && $effectiveEndTime) {
        $durationMs = $effectiveEndTime - $effectiveStartTime;
        $hours = floor($durationMs / (1000 * 60 * 60));
        $minutes = floor(($durationMs % (1000 * 60 * 60)) / (1000 * 60));
        $duration = sprintf('%02d:%02d horas', $hours, $minutes);
        
        // Add info about manual editing if applicable
        if (($manualStartTime && $manualStartTime !== $originalStartTime) || 
            ($manualEndTime && $manualEndTime !== $originalEndTime)) {
            $editedBy = isset($routeData['timeEditedBy']) ? $routeData['timeEditedBy'] : 'Usuario';
            $editedAt = isset($routeData['timeEditedAt']) ? 
                date('d/m/Y H:i', strtotime($routeData['timeEditedAt'])) : 'Fecha desconocida';
            $durationInfo = '<br><small style="color: #e67e22;">Duración calculada con tiempos editados por: ' . 
                htmlspecialchars($editedBy) . ' el ' . $editedAt . '</small>';
        }
    }
    
    // Procesar facturas de forma segura
    $invoices = isset($routeData['invoices']) && is_array($routeData['invoices']) ? 
        $routeData['invoices'] : [];
    
    // Obtener distancias
    $linearDistance = 'No calculada';
    $osrmDistance = 'No calculada';
    
    // Try to get stored distances first (check both possible field names)
    if (isset($routeData['linearDistance']) && $routeData['linearDistance'] > 0) {
        $linearDistance = number_format($routeData['linearDistance'], 2);
    } elseif (isset($routeData['linear_distance']) && $routeData['linear_distance'] > 0) {
        $linearDistance = number_format($routeData['linear_distance'], 2);
    }
    
    if (isset($routeData['osrmDistance']) && $routeData['osrmDistance'] > 0) {
        $osrmDistance = number_format($routeData['osrmDistance'], 2);
    } elseif (isset($routeData['osrm_distance']) && $routeData['osrm_distance'] > 0) {
        $osrmDistance = number_format($routeData['osrm_distance'], 2);
    }
    
    // If linear distance is not calculated, try to calculate it now
    if ($linearDistance === 'No calculada' && !empty($invoices)) {
        $calculatedDistance = calculateLinearDistanceFromInvoices($invoices);
        if ($calculatedDistance > 0) {
            $linearDistance = number_format($calculatedDistance, 2);
        }
    }
    
    // If OSRM distance is not available, estimate it as 1.3x linear distance (typical road vs straight-line ratio)
    if ($osrmDistance === 'No calculada' && $linearDistance !== 'No calculada') {
        $linearValue = floatval(str_replace(',', '', $linearDistance));
        if ($linearValue > 0) {
            $estimatedOsrm = $linearValue * 1.3; // Road distance is typically 30% longer than straight line
            $osrmDistance = number_format($estimatedOsrm, 2) . ' (est.)';
        }
    }
    
    $totalFacturas = count($invoices);
    $facturasEntregadas = count(array_filter($invoices, function($inv) {
        return isset($inv['status']) && $inv['status'] === 'delivered';
    }));
    
    $montoTotal = array_sum(array_map(function($inv) {
        return isset($inv['amount']) ? floatval($inv['amount']) : 0;
    }, $invoices));
    
    $montoEntregado = array_sum(array_map(function($inv) {
        $amount = isset($inv['amount']) ? floatval($inv['amount']) : 0;
        $status = isset($inv['status']) ? $inv['status'] : 'pending';
        return $status === 'delivered' ? $amount : 0;
    }, $invoices));

    // Procesar información del vehículo y chofer de forma segura
    $vehicleInfo = isset($routeData['vehicle_info']) ? $routeData['vehicle_info'] : [];
    $choferInfo = isset($routeData['chofer_info']) ? $routeData['chofer_info'] : [];
    
    $vehiclePlaca = isset($vehicleInfo['placa']) ? htmlspecialchars($vehicleInfo['placa']) : 'N/A';
    $vehicleMarca = isset($vehicleInfo['marca']) ? htmlspecialchars($vehicleInfo['marca']) : 'N/A';
    $vehicleModelo = isset($vehicleInfo['modelo']) ? htmlspecialchars($vehicleInfo['modelo']) : 'N/A';
    
    $choferNombre = isset($choferInfo['nombre']) ? htmlspecialchars($choferInfo['nombre']) : 'N/A';
    $choferCedula = isset($choferInfo['cedula']) ? htmlspecialchars($choferInfo['cedula']) : 'N/A';
    
    $routeStatus = isset($routeData['status']) ? ucfirst($routeData['status']) : 'Desconocido';

    echo '<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Reporte de Ruta #' . $routeData['id'] . '</title>
    <style>
        body { 
            font-family: Arial, sans-serif; 
            margin: 20px; 
            color: #333;
            line-height: 1.4;
        }
        .header { 
            text-align: center; 
            border-bottom: 2px solid #4a90e2; 
            padding-bottom: 20px; 
            margin-bottom: 30px;
        }
        .header h1 { 
            color: #4a90e2; 
            margin: 0;
            font-size: 28px;
        }
        .header p { 
            margin: 5px 0; 
            color: #666;
            font-size: 14px;
        }
        .info-grid { 
            display: grid; 
            grid-template-columns: 1fr 1fr; 
            gap: 20px; 
            margin-bottom: 30px;
        }
        .info-card {
            border: 1px solid #ddd;
            border-radius: 8px;
            padding: 15px;
            background: #f9f9f9;
        }
        .info-card h3 {
            margin: 0 0 10px 0;
            color: #4a90e2;
            font-size: 16px;
        }
        .info-item {
            margin: 8px 0;
            font-size: 14px;
        }
        .info-item strong {
            color: #333;
        }
        .section { 
            margin-bottom: 30px;
        }
        .section h2 { 
            color: #4a90e2; 
            border-bottom: 1px solid #ddd; 
            padding-bottom: 5px;
            font-size: 20px;
        }
        table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 10px;
            font-size: 12px;
        }
        th, td { 
            border: 1px solid #ddd; 
            padding: 8px; 
            text-align: left;
        }
        th { 
            background-color: #4a90e2; 
            color: white;
            font-weight: bold;
        }
        tr:nth-child(even) { 
            background-color: #f9f9f9;
        }
        .status-delivered { 
            color: #28a745; 
            font-weight: bold;
        }
        .status-pending { 
            color: #dc3545; 
            font-weight: bold;
        }
        .footer { 
            margin-top: 40px; 
            text-align: center; 
            font-size: 12px; 
            color: #666;
            border-top: 1px solid #ddd;
            padding-top: 20px;
        }
        .summary-stats {
            display: grid;
            grid-template-columns: repeat(6, 1fr);
            gap: 15px;
            margin: 20px 0;
        }
        .stat-card {
            text-align: center;
            padding: 15px;
            border: 1px solid #ddd;
            border-radius: 8px;
            background: #f8f9fa;
        }
        .stat-number {
            font-size: 24px;
            font-weight: bold;
            color: #4a90e2;
        }
        .stat-label {
            font-size: 12px;
            color: #666;
            margin-top: 5px;
        }
        @media print {
            body { margin: 0; }
            .info-grid { grid-template-columns: 1fr; }
            .summary-stats { grid-template-columns: repeat(3, 1fr); }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>Reporte de Ruta #' . $routeData['id'] . '</h1>
        <p>Sistema de Distribución de Rutas</p>
        <p>Generado el ' . date('d/m/Y H:i:s') . '</p>
    </div>

    <div class="info-grid">
        <div class="info-card">
            <h3>Información del Vehículo</h3>
            <div class="info-item"><strong>Placa:</strong> ' . $vehiclePlaca . '</div>
            <div class="info-item"><strong>Marca:</strong> ' . $vehicleMarca . '</div>
            <div class="info-item"><strong>Modelo:</strong> ' . $vehicleModelo . '</div>
        </div>
        
        <div class="info-card">
            <h3>Información del Chofer</h3>
            <div class="info-item"><strong>Nombre:</strong> ' . $choferNombre . '</div>
            <div class="info-item"><strong>Cédula:</strong> ' . $choferCedula . '</div>
        </div>
    </div>

    <div class="info-grid">
        <div class="info-card">
            <h3>Detalles de la Ruta</h3>
            <div class="info-item"><strong>Estado:</strong> ' . $routeStatus . '</div>
            <div class="info-item"><strong>Inicio:</strong> ' . $startTimeDisplay . '</div>
            <div class="info-item"><strong>Fin:</strong> ' . $endTimeDisplay . '</div>
            <div class="info-item"><strong>Duración:</strong> ' . $duration . $durationInfo . '</div>
            <div class="info-item"><strong>Distancia Lineal:</strong> ' . $linearDistance . ' km</div>
            <div class="info-item"><strong>Distancia por Carretera (OSRM):</strong> ' . $osrmDistance . ' km</div>
        </div>
        
        <div class="info-card">
            <h3>Resumen Financiero</h3>
            <div class="info-item"><strong>Monto Total:</strong> $' . number_format($montoTotal, 2) . '</div>
            <div class="info-item"><strong>Monto Entregado:</strong> $' . number_format($montoEntregado, 2) . '</div>
            <div class="info-item"><strong>Pendiente:</strong> $' . number_format($montoTotal - $montoEntregado, 2) . '</div>
        </div>
    </div>

    <div class="summary-stats">
        <div class="stat-card">
            <div class="stat-number">' . $totalFacturas . '</div>
            <div class="stat-label">Total Facturas</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">' . $facturasEntregadas . '</div>
            <div class="stat-label">Entregadas</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">' . ($totalFacturas - $facturasEntregadas) . '</div>
            <div class="stat-label">Pendientes</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">' . ($totalFacturas > 0 ? round(($facturasEntregadas / $totalFacturas) * 100) : 0) . '%</div>
            <div class="stat-label">Completado</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">' . $linearDistance . '</div>
            <div class="stat-label">Distancia Lineal (km)</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">' . $osrmDistance . '</div>
            <div class="stat-label">Distancia Carretera (km)</div>
        </div>
    </div>';

    if (!empty($invoices)) {
        echo '<div class="section">
        <h2>Detalle de Facturas</h2>
        <table>
            <thead>
                <tr>
                    <th>Número</th>
                    <th>Ubicación</th>
                    <th>Monto</th>
                    <th>Estado</th>
                    <th>Fecha Entrega</th>
                </tr>
            </thead>
            <tbody>';
        
        foreach ($invoices as $invoice) {
            $status = isset($invoice['status']) ? $invoice['status'] : 'pending';
            $statusClass = $status === 'delivered' ? 'status-delivered' : 'status-pending';
            $statusText = $status === 'delivered' ? 'Entregada' : 'Pendiente';
            
            $number = isset($invoice['number']) ? htmlspecialchars($invoice['number']) : 'N/A';
            $location = isset($invoice['location']) ? htmlspecialchars($invoice['location']) : 'N/A';
            $amount = isset($invoice['amount']) ? floatval($invoice['amount']) : 0;
            $deliveryTime = isset($invoice['deliveryTime']) && $invoice['deliveryTime'] ? 
                date('d/m/Y H:i', (int)($invoice['deliveryTime'] / 1000)) : '-';
            
            echo '<tr>
                <td>' . $number . '</td>
                <td>' . $location . '</td>
                <td>$' . number_format($amount, 2) . '</td>
                <td class="' . $statusClass . '">' . $statusText . '</td>
                <td>' . $deliveryTime . '</td>
            </tr>';
        }
        
        echo '</tbody>
        </table>
    </div>';
    }

    // Procesar eventos de forma segura
    $events = isset($routeData['events']) && is_array($routeData['events']) ? 
        $routeData['events'] : [];

    if (!empty($events)) {
        echo '<div class="section">
        <h2>Eventos de la Ruta</h2>
        <table>
            <thead>
                <tr>
                    <th>Fecha/Hora</th>
                    <th>Tipo</th>
                    <th>Descripción</th>
                </tr>
            </thead>
            <tbody>';
        
        foreach ($events as $event) {
            $timestamp = isset($event['timestamp']) && $event['timestamp'] ? 
                $event['timestamp'] : time() * 1000;
            $eventTime = date('d/m/Y H:i', (int)($timestamp / 1000));
            
            $type = isset($event['type']) ? htmlspecialchars($event['type']) : 'N/A';
            $description = isset($event['description']) ? htmlspecialchars($event['description']) : 'Sin descripción';
            
            echo '<tr>
                <td>' . $eventTime . '</td>
                <td>' . $type . '</td>
                <td>' . $description . '</td>
            </tr>';
        }
        
        echo '</tbody>
        </table>
    </div>';
    }

    echo '<div class="footer">
        <p>Este reporte fue generado automáticamente por el Sistema de Distribución de Rutas</p>
        <p>Para imprimir como PDF, use Ctrl+P y seleccione "Guardar como PDF"</p>
    </div>

    <script>
        // Auto-abrir diálogo de impresión
        window.onload = function() {
            setTimeout(function() {
                window.print();
            }, 500);
        };
    </script>
</body>
</html>';
}
?>