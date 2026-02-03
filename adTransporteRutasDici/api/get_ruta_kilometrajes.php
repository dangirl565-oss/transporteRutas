<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config/database.php';

try {
    // Obtener ruta_id del GET
    if (!isset($_GET['ruta_id'])) {
        echo json_encode([
            'success' => false,
            'message' => 'ID de ruta no proporcionado'
        ]);
        exit;
    }
    
    $rutaId = intval($_GET['ruta_id']);
    
    // Conectar a la base de datos
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Obtener información de la ruta
    $stmt = $pdo->prepare("
        SELECT 
            r.id,
            r.vehicle_id,
            r.chofer_id,
            r.kilometraje_inicial,
            r.kilometraje_final,
            r.kilometraje_total,
            r.status,
            v.placa,
            v.marca,
            v.modelo,
            v.kilometraje_carretera,
            c.nombre as chofer_nombre,
            c.apellido as chofer_apellido
        FROM rutas r
        LEFT JOIN vehiculos v ON v.id = r.vehicle_id
        LEFT JOIN choferes c ON c.id = r.chofer_id
        WHERE r.id = ?
    ");
    $stmt->execute([$rutaId]);
    $ruta = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$ruta) {
        echo json_encode([
            'success' => false,
            'message' => 'Ruta no encontrada'
        ]);
        exit;
    }
    
    // Obtener registros de kilometraje
    $stmt = $pdo->prepare("
        SELECT 
            id,
            ruta_id,
            entrega_numero,
            ubicacion,
            kilometraje,
            notas,
            created_at
        FROM ruta_kilometrajes
        WHERE ruta_id = ?
        ORDER BY entrega_numero ASC
    ");
    $stmt->execute([$rutaId]);
    $kilometrajes = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Calcular diferencias entre entregas
    $kilometrajesConDiferencia = [];
    $prevKm = 0;
    
    foreach ($kilometrajes as $index => $km) {
        $kmActual = floatval($km['kilometraje']);
        $diferencia = 0;
        
        if ($index > 0) {
            $diferencia = $kmActual - $prevKm;
        }
        
        $kilometrajesConDiferencia[] = [
            'entrega_numero' => $km['entrega_numero'],
            'ubicacion' => $km['ubicacion'],
            'kilometraje' => $kmActual,
            'diferencia' => $diferencia,
            'notas' => $km['notas'],
            'created_at' => $km['created_at']
        ];
        
        $prevKm = $kmActual;
    }
    
    // Respuesta exitosa
    echo json_encode([
        'success' => true,
        'ruta' => [
            'id' => $ruta['id'],
            'vehicle_id' => $ruta['vehicle_id'],
            'chofer_id' => $ruta['chofer_id'],
            'kilometraje_inicial' => floatval($ruta['kilometraje_inicial']),
            'kilometraje_final' => floatval($ruta['kilometraje_final']),
            'kilometraje_total' => floatval($ruta['kilometraje_total']),
            'status' => $ruta['status'],
            'vehiculo' => [
                'placa' => $ruta['placa'],
                'marca' => $ruta['marca'],
                'modelo' => $ruta['modelo'],
                'kilometraje_carretera' => floatval($ruta['kilometraje_carretera'])
            ],
            'chofer' => [
                'nombre' => $ruta['chofer_nombre'],
                'apellido' => $ruta['chofer_apellido']
            ]
        ],
        'kilometrajes' => $kilometrajesConDiferencia,
        'total_entregas' => count($kilometrajesConDiferencia)
    ]);
    
} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Error en el servidor: ' . $e->getMessage()
    ]);
}
?>
