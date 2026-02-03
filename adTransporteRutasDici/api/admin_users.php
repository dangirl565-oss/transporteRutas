<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

session_start();

// Verificar que el usuario esté autenticado
if (!isset($_SESSION['admin_logged_in']) || $_SESSION['admin_logged_in'] !== true) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

require_once '../config/database.php';

$database = new Database();
$db = $database->getConnection();
$method = $_SERVER['REQUEST_METHOD'];

try {
    switch ($method) {
        case 'GET':
            // Obtener todos los usuarios
            $stmt = $db->query("
                SELECT id, username, full_name, email, role, status, last_login, created_at 
                FROM admin_users 
                ORDER BY created_at DESC
            ");
            $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode(['success' => true, 'users' => $users]);
            break;
            
        case 'POST':
            // Crear nuevo usuario
            $data = json_decode(file_get_contents('php://input'), true);
            
            if (empty($data['username']) || empty($data['password']) || empty($data['full_name'])) {
                echo json_encode(['success' => false, 'message' => 'Datos incompletos']);
                exit;
            }
            
            // Verificar si el usuario ya existe
            $checkStmt = $db->prepare("SELECT id FROM admin_users WHERE username = :username");
            $checkStmt->execute(['username' => $data['username']]);
            
            if ($checkStmt->fetch()) {
                echo json_encode(['success' => false, 'message' => 'El usuario ya existe']);
                exit;
            }
            
            // Hashear contraseña
            $passwordHash = password_hash($data['password'], PASSWORD_DEFAULT);
            
            // Insertar usuario
            $stmt = $db->prepare("
                INSERT INTO admin_users (username, password, full_name, email, role, status) 
                VALUES (:username, :password, :full_name, :email, :role, :status)
            ");
            
            $stmt->execute([
                'username' => $data['username'],
                'password' => $passwordHash,
                'full_name' => $data['full_name'],
                'email' => $data['email'] ?? null,
                'role' => $data['role'] ?? 'admin',
                'status' => $data['status'] ?? 'active'
            ]);
            
            echo json_encode([
                'success' => true, 
                'message' => 'Usuario creado exitosamente',
                'id' => $db->lastInsertId()
            ]);
            break;
            
        case 'PUT':
            // Actualizar usuario
            $data = json_decode(file_get_contents('php://input'), true);
            
            if (empty($data['id'])) {
                echo json_encode(['success' => false, 'message' => 'ID requerido']);
                exit;
            }
            
            // Construir query dinámicamente
            $updates = [];
            $params = ['id' => $data['id']];
            
            if (isset($data['full_name'])) {
                $updates[] = "full_name = :full_name";
                $params['full_name'] = $data['full_name'];
            }
            
            if (isset($data['email'])) {
                $updates[] = "email = :email";
                $params['email'] = $data['email'];
            }
            
            if (isset($data['role'])) {
                $updates[] = "role = :role";
                $params['role'] = $data['role'];
            }
            
            if (isset($data['status'])) {
                $updates[] = "status = :status";
                $params['status'] = $data['status'];
            }
            
            if (isset($data['password']) && !empty($data['password'])) {
                $updates[] = "password = :password";
                $params['password'] = password_hash($data['password'], PASSWORD_DEFAULT);
            }
            
            if (empty($updates)) {
                echo json_encode(['success' => false, 'message' => 'No hay datos para actualizar']);
                exit;
            }
            
            $query = "UPDATE admin_users SET " . implode(', ', $updates) . " WHERE id = :id";
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            
            echo json_encode(['success' => true, 'message' => 'Usuario actualizado exitosamente']);
            break;
            
        case 'DELETE':
            // Eliminar usuario
            $data = json_decode(file_get_contents('php://input'), true);
            
            if (empty($data['id'])) {
                echo json_encode(['success' => false, 'message' => 'ID requerido']);
                exit;
            }
            
            // No permitir eliminar el propio usuario
            if ($data['id'] == $_SESSION['admin_id']) {
                echo json_encode(['success' => false, 'message' => 'No puedes eliminar tu propio usuario']);
                exit;
            }
            
            // Verificar que no sea el único superadmin
            $checkStmt = $db->query("SELECT COUNT(*) as count FROM admin_users WHERE role = 'superadmin' AND status = 'active'");
            $result = $checkStmt->fetch(PDO::FETCH_ASSOC);
            
            if ($result['count'] <= 1) {
                $userStmt = $db->prepare("SELECT role FROM admin_users WHERE id = :id");
                $userStmt->execute(['id' => $data['id']]);
                $user = $userStmt->fetch(PDO::FETCH_ASSOC);
                
                if ($user && $user['role'] === 'superadmin') {
                    echo json_encode(['success' => false, 'message' => 'No puedes eliminar el último superadmin']);
                    exit;
                }
            }
            
            $stmt = $db->prepare("DELETE FROM admin_users WHERE id = :id");
            $stmt->execute(['id' => $data['id']]);
            
            echo json_encode(['success' => true, 'message' => 'Usuario eliminado exitosamente']);
            break;
            
        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Método no permitido']);
            break;
    }
    
} catch (PDOException $e) {
    error_log("Admin users API error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Error en el servidor']);
}
?>
