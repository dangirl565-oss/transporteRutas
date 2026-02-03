<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

// Iniciar sesión
session_start();

// Verificar que hay sesión activa
if (!isset($_SESSION['conductor_logged_in']) || $_SESSION['conductor_logged_in'] !== true) {
    echo json_encode([
        'success' => false,
        'message' => 'No hay sesión activa'
    ]);
    exit;
}

require_once '../config/database.php';

try {
    // Conectar a la base de datos
    $database = new Database();
    $pdo = $database->getConnection();
    
    $conductor_id = $_SESSION['conductor_id'];
    
    // Obtener la ruta activa del conductor
    $stmt = $pdo->prepare("
        SELECT 
            id,
            vehicle_id as vehicleId,
            chofer_id as choferId,
            invoices,
            includes_base as includesBase,
            status,
            linear_distance,
            osrm_distance,
            created_at as createdAt
        FROM rutas
        WHERE chofer_id = :conductor_id 
        AND status = 'active'
        ORDER BY created_at DESC
        LIMIT 1
    ");
    
    $stmt->execute(['conductor_id' => $conductor_id]);
    $route = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$route) {
        echo json_encode([
            'success' => true,
            'has_route' => false,
            'message' => 'No tienes rutas activas en este momento'
        ]);
        exit;
    }
    
    // Decodificar invoices (JSON)
    $invoices_raw = $route['invoices'];
    
    // Manejar diferentes casos de invoices
    if (empty($invoices_raw) || $invoices_raw === 'null' || $invoices_raw === '[]') {
        // No hay facturas en el campo JSON, intentar obtener de tabla separada
        $stmt_invoices = $pdo->prepare("
            SELECT 
                id,
                number as invoiceNumber,
                location,
                amount,
                status,
                delivery_time as deliveryTime
            FROM ruta_facturas
            WHERE ruta_id = :ruta_id
            ORDER BY created_at
        ");
        $stmt_invoices->execute(['ruta_id' => $route['id']]);
        $route['invoices'] = $stmt_invoices->fetchAll(PDO::FETCH_ASSOC);
        
        if (empty($route['invoices'])) {
            echo json_encode([
                'success' => false,
                'message' => 'Esta ruta no tiene facturas asignadas. Contacta al administrador.'
            ]);
            exit;
        }
    } else {
        $route['invoices'] = json_decode($invoices_raw, true);
        
        if (!is_array($route['invoices']) || empty($route['invoices'])) {
            echo json_encode([
                'success' => false,
                'message' => 'Error al cargar las facturas de la ruta. Contacta al administrador.'
            ]);
            exit;
        }
    }
    
    // Obtener información del vehículo
    $stmt = $pdo->prepare("
        SELECT placa, tipo, kilometraje_carretera
        FROM vehiculos
        WHERE id = :vehicle_id
    ");
    $stmt->execute(['vehicle_id' => $route['vehicleId']]);
    $vehicle = $stmt->fetch(PDO::FETCH_ASSOC);
    
    // Calcular estadísticas
    $totalInvoices = count($route['invoices']);
    $deliveredInvoices = 0;
    $locations = [];
    
    foreach ($route['invoices'] as $invoice) {
        if ($invoice['status'] === 'delivered') {
            $deliveredInvoices++;
        }
        
        // Agrupar por ubicación
        $location = $invoice['location'];
        if (!isset($locations[$location])) {
            $locations[$location] = [
                'name' => $location,
                'invoices' => [],
                'total' => 0,
                'delivered' => 0,
                'status' => 'pending'
            ];
        }
        
        $locations[$location]['invoices'][] = $invoice;
        $locations[$location]['total']++;
        
        if ($invoice['status'] === 'delivered') {
            $locations[$location]['delivered']++;
        }
        
        // Si todas las facturas de esta ubicación están entregadas
        if ($locations[$location]['delivered'] === $locations[$location]['total']) {
            $locations[$location]['status'] = 'delivered';
        }
    }
    
    $progress = $totalInvoices > 0 ? round(($deliveredInvoices / $totalInvoices) * 100) : 0;
    
    // Respuesta exitosa
    echo json_encode([
        'success' => true,
        'has_route' => true,
        'route' => [
            'id' => $route['id'],
            'vehicleId' => $route['vehicleId'],
            'choferId' => $route['choferId'],
            'invoices' => $route['invoices'],
            'includesBase' => (bool)$route['includesBase'],
            'status' => $route['status'],
            'createdAt' => $route['createdAt'],
            'linear_distance' => $route['linear_distance'],
            'osrm_distance' => $route['osrm_distance'],
            'vehicle' => $vehicle,
            'stats' => [
                'totalInvoices' => $totalInvoices,
                'deliveredInvoices' => $deliveredInvoices,
                'pendingInvoices' => $totalInvoices - $deliveredInvoices,
                'progress' => $progress,
                'totalLocations' => count($locations),
                'deliveredLocations' => count(array_filter($locations, function($loc) {
                    return $loc['status'] === 'delivered';
                }))
            ],
            'locations' => array_values($locations)
        ]
    ]);
    
} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Error en el servidor: ' . $e->getMessage()
    ]);
}
?>
