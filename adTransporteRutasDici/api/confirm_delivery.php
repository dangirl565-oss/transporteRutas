<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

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
    // Obtener datos del POST
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['routeId']) || !isset($input['invoiceIds']) || !isset($input['locationName'])) {
        echo json_encode([
            'success' => false,
            'message' => 'Datos incompletos'
        ]);
        exit;
    }
    
    $routeId = $input['routeId'];
    $invoiceIds = $input['invoiceIds'];
    $locationName = $input['locationName'];
    $comments = $input['comments'] ?? '';
    $kilometraje = isset($input['kilometraje']) ? floatval($input['kilometraje']) : 0;
    $conductorId = $_SESSION['conductor_id'];
    
    // Validar kilometraje
    if ($kilometraje <= 0) {
        echo json_encode([
            'success' => false,
            'message' => 'Kilometraje inválido. Debe ser mayor a 0'
        ]);
        exit;
    }
    
    // Conectar a la base de datos
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Verificar que la ruta pertenece al conductor
    $stmt = $pdo->prepare("SELECT id, invoices FROM rutas WHERE id = :route_id AND chofer_id = :conductor_id");
    $stmt->execute([
        'route_id' => $routeId,
        'conductor_id' => $conductorId
    ]);
    
    $route = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$route) {
        echo json_encode([
            'success' => false,
            'message' => 'Ruta no encontrada o no autorizada'
        ]);
        exit;
    }
    
    // Decodificar invoices
    $invoices = json_decode($route['invoices'], true);
    
    if (!$invoices) {
        echo json_encode([
            'success' => false,
            'message' => 'Error al procesar facturas'
        ]);
        exit;
    }
    
    // Actualizar estado de las facturas seleccionadas
    $deliveryTime = time() * 1000; // Timestamp en milisegundos
    $updatedCount = 0;
    
    foreach ($invoices as &$invoice) {
        // Si la factura está en la lista de IDs a confirmar y pertenece a esta ubicación
        if (in_array($invoice['id'], $invoiceIds) && $invoice['location'] === $locationName) {
            $invoice['status'] = 'delivered';
            $invoice['deliveredAt'] = $deliveryTime;
            $invoice['deliveredBy'] = $conductorId;
            if ($comments) {
                $invoice['comments'] = $comments;
            }
            $updatedCount++;
        }
    }
    
    if ($updatedCount === 0) {
        echo json_encode([
            'success' => false,
            'message' => 'No se encontraron facturas para actualizar'
        ]);
        exit;
    }
    
    // Guardar invoices actualizadas
    $stmt = $pdo->prepare("UPDATE rutas SET invoices = :invoices, updated_at = CURRENT_TIMESTAMP WHERE id = :route_id");
    $stmt->execute([
        'invoices' => json_encode($invoices),
        'route_id' => $routeId
    ]);
    
    // === GUARDAR KILOMETRAJE ===
    
    // Contar entregas previas de esta ruta
    $stmt = $pdo->prepare("SELECT COUNT(*) as total FROM ruta_kilometrajes WHERE ruta_id = ?");
    $stmt->execute([$routeId]);
    $count = $stmt->fetch(PDO::FETCH_ASSOC);
    $entregaNumero = $count['total'] + 1;
    
    // Insertar registro de kilometraje
    $stmt = $pdo->prepare("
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
    
    // Si es la primera entrega, guardar kilometraje_inicial
    if ($entregaNumero == 1) {
        $stmt = $pdo->prepare("UPDATE rutas SET kilometraje_inicial = ? WHERE id = ?");
        $stmt->execute([$kilometraje, $routeId]);
    }
    
    // Siempre actualizar kilometraje_final (será el último registrado)
    $stmt = $pdo->prepare("UPDATE rutas SET kilometraje_final = ? WHERE id = ?");
    $stmt->execute([$kilometraje, $routeId]);
    
    // Calcular kilometraje_total
    $stmt = $pdo->prepare("
        UPDATE rutas 
        SET kilometraje_total = GREATEST(0, kilometraje_final - kilometraje_inicial)
        WHERE id = ?
    ");
    $stmt->execute([$routeId]);
    
    // === FIN KILOMETRAJE ===
    
    // Calcular estadísticas actualizadas
    $totalInvoices = count($invoices);
    $deliveredInvoices = count(array_filter($invoices, function($inv) {
        return $inv['status'] === 'delivered';
    }));
    $progress = $totalInvoices > 0 ? round(($deliveredInvoices / $totalInvoices) * 100) : 0;
    
    // Agrupar por ubicación para estadísticas
    $locations = [];
    foreach ($invoices as $invoice) {
        $location = $invoice['location'];
        if (!isset($locations[$location])) {
            $locations[$location] = [
                'name' => $location,
                'total' => 0,
                'delivered' => 0,
                'status' => 'pending'
            ];
        }
        
        $locations[$location]['total']++;
        if ($invoice['status'] === 'delivered') {
            $locations[$location]['delivered']++;
        }
        
        if ($locations[$location]['delivered'] === $locations[$location]['total']) {
            $locations[$location]['status'] = 'delivered';
        }
    }
    
    $deliveredLocations = count(array_filter($locations, function($loc) {
        return $loc['status'] === 'delivered';
    }));
    
    // Si todas las facturas están entregadas, actualizar estado de la ruta
    if ($deliveredInvoices === $totalInvoices) {
        $stmt = $pdo->prepare("UPDATE rutas SET status = 'completed', end_time = :end_time WHERE id = :route_id");
        $stmt->execute([
            'end_time' => $deliveryTime,
            'route_id' => $routeId
        ]);
        
        // === FASE 3: ACTUALIZAR KILOMETRAJE DEL VEHÍCULO ===
        
        // Obtener el vehicle_id y kilometraje_total de la ruta
        $stmt = $pdo->prepare("
            SELECT vehicle_id, kilometraje_total 
            FROM rutas 
            WHERE id = ?
        ");
        $stmt->execute([$routeId]);
        $routeData = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($routeData && $routeData['vehicle_id'] && $routeData['kilometraje_total'] > 0) {
            // Actualizar kilometraje_carretera del vehículo
            $stmt = $pdo->prepare("
                UPDATE vehiculos 
                SET kilometraje_carretera = kilometraje_carretera + ? 
                WHERE id = ?
            ");
            $stmt->execute([
                $routeData['kilometraje_total'],
                $routeData['vehicle_id']
            ]);
            
            // Log para debugging (opcional)
            error_log("FASE 3: Vehículo {$routeData['vehicle_id']} actualizado con +{$routeData['kilometraje_total']} km");
        }
        
        // === FIN FASE 3 ===
    }
    
    echo json_encode([
        'success' => true,
        'message' => "Se confirmaron {$updatedCount} entregas en {$locationName}",
        'stats' => [
            'totalInvoices' => $totalInvoices,
            'deliveredInvoices' => $deliveredInvoices,
            'pendingInvoices' => $totalInvoices - $deliveredInvoices,
            'progress' => $progress,
            'totalLocations' => count($locations),
            'deliveredLocations' => $deliveredLocations
        ],
        'updatedInvoices' => $invoices,
        'routeCompleted' => $deliveredInvoices === $totalInvoices
    ]);
    
} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Error en el servidor: ' . $e->getMessage()
    ]);
}
?>
