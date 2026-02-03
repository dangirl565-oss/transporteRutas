<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

// Iniciar sesión
session_start();

// Verificar que hay sesión activa de admin
if (!isset($_SESSION['admin_logged_in']) || $_SESSION['admin_logged_in'] !== true) {
    echo json_encode([
        'success' => false,
        'message' => 'No autorizado'
    ]);
    exit;
}

require_once '../config/database.php';

try {
    // Obtener vehicle_id del parámetro GET
    if (!isset($_GET['vehicle_id'])) {
        echo json_encode([
            'success' => false,
            'message' => 'ID de vehículo no proporcionado'
        ]);
        exit;
    }
    
    $vehicle_id = intval($_GET['vehicle_id']);
    
    // Conectar a la base de datos
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Obtener información del vehículo
    $stmt = $pdo->prepare("
        SELECT 
            id,
            placa,
            tipo,
            kilometraje as kilometraje_inicial_registro,
            kilometraje_carretera as kilometraje_actual
        FROM vehiculos
        WHERE id = :vehicle_id
    ");
    $stmt->execute(['vehicle_id' => $vehicle_id]);
    $vehiculo = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$vehiculo) {
        echo json_encode([
            'success' => false,
            'message' => 'Vehículo no encontrado'
        ]);
        exit;
    }
    
    // Obtener rutas completadas del vehículo
    $stmt = $pdo->prepare("
        SELECT 
            r.id,
            r.chofer_id,
            r.status,
            r.kilometraje_inicial,
            r.kilometraje_final,
            r.kilometraje_total,
            r.created_at,
            r.end_time,
            c.nombre as chofer_nombre,
            c.apellido as chofer_apellido,
            c.cedula as chofer_cedula
        FROM rutas r
        LEFT JOIN choferes c ON r.chofer_id = c.id
        WHERE r.vehicle_id = :vehicle_id 
        AND r.status = 'completed'
        AND r.kilometraje_total > 0
        ORDER BY r.created_at DESC
    ");
    $stmt->execute(['vehicle_id' => $vehicle_id]);
    $rutas = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Calcular estadísticas
    $totalRutas = count($rutas);
    $kmAcumulado = 0;
    $kmInicial = null;
    
    // Obtener el kilometraje inicial de la primera ruta (más antigua)
    if ($totalRutas > 0) {
        $primeraRuta = end($rutas); // Última en el array (más antigua por ORDER BY DESC)
        $kmInicial = $primeraRuta['kilometraje_inicial'];
        
        // Sumar todos los kilometrajes totales
        foreach ($rutas as $ruta) {
            $kmAcumulado += floatval($ruta['kilometraje_total']);
        }
    }
    
    // Si no hay rutas, usar el kilometraje de registro
    if ($kmInicial === null) {
        $kmInicial = $vehiculo['kilometraje_inicial_registro'];
    }
    
    // Enriquecer datos de rutas con detalles de entregas
    foreach ($rutas as &$ruta) {
        // Obtener número de entregas de esta ruta
        $stmt = $pdo->prepare("
            SELECT COUNT(*) as total_entregas
            FROM ruta_kilometrajes
            WHERE ruta_id = :ruta_id
        ");
        $stmt->execute(['ruta_id' => $ruta['id']]);
        $entregas = $stmt->fetch(PDO::FETCH_ASSOC);
        $ruta['total_entregas'] = $entregas['total_entregas'];
        
        // Obtener ubicaciones únicas de esta ruta
        $stmt = $pdo->prepare("
            SELECT DISTINCT ubicacion
            FROM ruta_kilometrajes
            WHERE ruta_id = :ruta_id
            ORDER BY created_at
        ");
        $stmt->execute(['ruta_id' => $ruta['id']]);
        $ubicaciones = $stmt->fetchAll(PDO::FETCH_COLUMN);
        $ruta['ubicaciones'] = $ubicaciones;
        $ruta['total_ubicaciones'] = count($ubicaciones);
    }
    
    // Respuesta exitosa
    echo json_encode([
        'success' => true,
        'vehiculo' => [
            'id' => $vehiculo['id'],
            'placa' => $vehiculo['placa'],
            'tipo' => $vehiculo['tipo'],
            'kilometraje_inicial_registro' => floatval($vehiculo['kilometraje_inicial_registro']),
            'kilometraje_actual' => floatval($vehiculo['kilometraje_actual'])
        ],
        'estadisticas' => [
            'total_rutas' => $totalRutas,
            'km_inicial' => floatval($kmInicial),
            'km_acumulado' => floatval($kmAcumulado),
            'km_actual' => floatval($vehiculo['kilometraje_actual'])
        ],
        'rutas' => $rutas
    ]);
    
} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Error en el servidor: ' . $e->getMessage()
    ]);
}
?>
