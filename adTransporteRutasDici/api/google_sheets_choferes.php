<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database.php';

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];

switch($method) {
    case 'POST':
        // Receive data from Google Sheets webhook or manual sync
        $data = json_decode(file_get_contents("php://input"), true);
        
        if (!$data) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'No data received']);
            exit;
        }
        
        $results = [];
        $errors = [];
        
        foreach ($data as $index => $choferData) {
            try {
                // Validate required fields
                if (empty($choferData['nombre']) || empty($choferData['apellido']) || empty($choferData['cedula'])) {
                    $errors[] = [
                        'row' => $index + 1,
                        'error' => 'Campos obligatorios faltantes (nombre, apellido, cedula)'
                    ];
                    continue;
                }
                
                // Clean and validate cedula
                $cedula = preg_replace('/[^0-9]/', '', $choferData['cedula']);
                if (strlen($cedula) < 6 || strlen($cedula) > 12) {
                    $errors[] = [
                        'row' => $index + 1,
                        'error' => 'Cédula debe tener entre 6 y 12 dígitos'
                    ];
                    continue;
                }
                
                // Check if cedula already exists
                $checkQuery = "SELECT id, nombre, apellido FROM choferes WHERE cedula = ?";
                $checkStmt = $db->prepare($checkQuery);
                $checkStmt->execute([$cedula]);
                $existing = $checkStmt->fetch(PDO::FETCH_ASSOC);
                
                if ($existing) {
                    $errors[] = [
                        'row' => $index + 1,
                        'error' => "Cédula $cedula ya existe - {$existing['nombre']} {$existing['apellido']} (ID: {$existing['id']})"
                    ];
                    continue;
                }
                
                // Insert new chofer
                $insertQuery = "INSERT INTO choferes (nombre, apellido, cedula) VALUES (?, ?, ?)";
                $insertStmt = $db->prepare($insertQuery);
                
                if ($insertStmt->execute([
                    trim($choferData['nombre']),
                    trim($choferData['apellido']),
                    $cedula
                ])) {
                    $newId = $db->lastInsertId();
                    $results[] = [
                        'row' => $index + 1,
                        'id' => $newId,
                        'nombre' => trim($choferData['nombre']),
                        'apellido' => trim($choferData['apellido']),
                        'cedula' => $cedula,
                        'status' => 'success'
                    ];
                } else {
                    $errors[] = [
                        'row' => $index + 1,
                        'error' => 'Error al insertar en la base de datos'
                    ];
                }
                
            } catch (Exception $e) {
                $errors[] = [
                    'row' => $index + 1,
                    'error' => 'Error: ' . $e->getMessage()
                ];
            }
        }
        
        http_response_code(200);
        echo json_encode([
            'success' => true,
            'imported' => count($results),
            'errors' => count($errors),
            'results' => $results,
            'error_details' => $errors
        ]);
        break;
        
    case 'GET':
        // Check if a cedula exists (for form validation)
        if (isset($_GET['check_cedula'])) {
            $cedula = preg_replace('/[^0-9]/', '', $_GET['check_cedula']);
            
            if (empty($cedula)) {
                http_response_code(400);
                echo json_encode(['exists' => false, 'error' => 'Cédula inválida']);
                exit;
            }
            
            $checkQuery = "SELECT id, nombre, apellido, fecha_registro FROM choferes WHERE cedula = ?";
            $checkStmt = $db->prepare($checkQuery);
            $checkStmt->execute([$cedula]);
            $existing = $checkStmt->fetch(PDO::FETCH_ASSOC);
            
            if ($existing) {
                echo json_encode([
                    'exists' => true,
                    'chofer' => $existing
                ]);
            } else {
                echo json_encode(['exists' => false]);
            }
        } else {
            // Get recent imports or stats
            $statsQuery = "SELECT COUNT(*) as total, MAX(fecha_registro) as last_registration FROM choferes";
            $statsStmt = $db->prepare($statsQuery);
            $statsStmt->execute();
            $stats = $statsStmt->fetch(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'total_choferes' => $stats['total'],
                'last_registration' => $stats['last_registration']
            ]);
        }
        break;
        
    default:
        http_response_code(405);
        echo json_encode(['success' => false, 'message' => 'Método no permitido']);
        break;
}
?>