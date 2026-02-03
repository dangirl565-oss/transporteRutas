<?php
/**
 * Webhook endpoint para recibir datos de Google Forms/Sheets
 * Este endpoint puede ser llamado automáticamente por Google Apps Script
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database.php';

// Solo permitir método POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Método no permitido']);
    exit;
}

// Obtener datos del webhook
$input = file_get_contents('php://input');
$data = json_decode($input, true);

// Log para debugging (opcional)
error_log('Google Webhook received: ' . $input);

if (!$data) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'No se recibieron datos válidos']);
    exit;
}

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // Verificar si es un registro individual o múltiple
    $choferes = isset($data['nombre']) ? [$data] : $data;
    
    $results = [];
    $errors = [];
    
    foreach ($choferes as $index => $choferData) {
        // Validar campos obligatorios
        if (empty($choferData['nombre']) || empty($choferData['apellido']) || empty($choferData['cedula'])) {
            $errors[] = [
                'index' => $index,
                'error' => 'Campos obligatorios faltantes'
            ];
            continue;
        }
        
        // Limpiar y validar cédula
        $cedula = preg_replace('/[^0-9]/', '', $choferData['cedula']);
        if (strlen($cedula) < 6 || strlen($cedula) > 12) {
            $errors[] = [
                'index' => $index,
                'error' => 'Cédula debe tener entre 6 y 12 dígitos'
            ];
            continue;
        }
        
        // Verificar si la cédula ya existe
        $checkQuery = "SELECT id, nombre, apellido FROM choferes WHERE cedula = ?";
        $checkStmt = $db->prepare($checkQuery);
        $checkStmt->execute([$cedula]);
        $existing = $checkStmt->fetch(PDO::FETCH_ASSOC);
        
        if ($existing) {
            $errors[] = [
                'index' => $index,
                'error' => "Cédula $cedula ya existe",
                'existing_chofer' => $existing
            ];
            continue;
        }
        
        // Insertar nuevo chofer
        $insertQuery = "INSERT INTO choferes (nombre, apellido, cedula) VALUES (?, ?, ?)";
        $insertStmt = $db->prepare($insertQuery);
        
        if ($insertStmt->execute([
            trim($choferData['nombre']),
            trim($choferData['apellido']),
            $cedula
        ])) {
            $newId = $db->lastInsertId();
            $results[] = [
                'index' => $index,
                'id' => $newId,
                'nombre' => trim($choferData['nombre']),
                'apellido' => trim($choferData['apellido']),
                'cedula' => $cedula,
                'status' => 'created'
            ];
        } else {
            $errors[] = [
                'index' => $index,
                'error' => 'Error al insertar en la base de datos'
            ];
        }
    }
    
    // Respuesta exitosa
    http_response_code(200);
    echo json_encode([
        'success' => true,
        'processed' => count($results),
        'errors' => count($errors),
        'results' => $results,
        'error_details' => $errors,
        'timestamp' => date('Y-m-d H:i:s')
    ]);
    
} catch (Exception $e) {
    error_log('Google Webhook error: ' . $e->getMessage());
    
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error interno del servidor',
        'error' => $e->getMessage()
    ]);
}
?>