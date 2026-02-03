<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Iniciar sesión
session_start();

// Incluir configuración de base de datos
require_once '../config/database.php';

// Obtener datos del POST
$data = json_decode(file_get_contents('php://input'), true);

// Validar datos recibidos
if (!isset($data['username']) || !isset($data['password'])) {
    echo json_encode([
        'success' => false,
        'message' => 'Usuario y contraseña son requeridos'
    ]);
    exit;
}

$username = trim($data['username']);
$password = trim($data['password']);

try {
    // Conectar a la base de datos
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Buscar usuario en la base de datos
    $stmt = $pdo->prepare("
        SELECT 
            cu.id,
            cu.chofer_id,
            cu.username,
            cu.password,
            cu.is_active,
            c.nombre,
            c.cedula
        FROM conductor_users cu
        JOIN choferes c ON cu.chofer_id = c.id
        WHERE cu.username = :username
        LIMIT 1
    ");
    
    $stmt->execute(['username' => $username]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    // Verificar si el usuario existe
    if (!$user) {
        echo json_encode([
            'success' => false,
            'message' => 'Usuario o contraseña incorrectos'
        ]);
        exit;
    }
    
    // Verificar si el usuario está activo
    if (!$user['is_active']) {
        echo json_encode([
            'success' => false,
            'message' => 'Usuario desactivado. Contacte al administrador.'
        ]);
        exit;
    }
    
    // Verificar contraseña (soportar MD5 antiguo y bcrypt nuevo)
    $passwordHash = md5($password);
    $isValidPassword = false;
    
    // Primero intentar con bcrypt (nuevo método)
    if (password_verify($password, $user['password'])) {
        $isValidPassword = true;
    }
    // Si no funciona, intentar con MD5 (método antiguo)
    elseif ($passwordHash === $user['password']) {
        $isValidPassword = true;
        
        // Actualizar a bcrypt automáticamente
        $newHash = password_hash($password, PASSWORD_DEFAULT);
        $updateHashStmt = $pdo->prepare("UPDATE conductor_users SET password = :password WHERE id = :id");
        $updateHashStmt->execute([
            'password' => $newHash,
            'id' => $user['id']
        ]);
    }
    
    if (!$isValidPassword) {
        echo json_encode([
            'success' => false,
            'message' => 'Usuario o contraseña incorrectos'
        ]);
        exit;
    }
    
    // Login exitoso - Crear sesión
    $_SESSION['conductor_logged_in'] = true;
    $_SESSION['conductor_id'] = $user['chofer_id'];
    $_SESSION['conductor_user_id'] = $user['id'];
    $_SESSION['conductor_nombre'] = $user['nombre'];
    $_SESSION['conductor_cedula'] = $user['cedula'];
    $_SESSION['login_time'] = time();
    
    // Actualizar último login
    $updateStmt = $pdo->prepare("
        UPDATE conductor_users 
        SET last_login = NOW() 
        WHERE id = :id
    ");
    $updateStmt->execute(['id' => $user['id']]);
    
    // Respuesta exitosa
    echo json_encode([
        'success' => true,
        'message' => 'Login exitoso',
        'conductor' => [
            'id' => $user['chofer_id'],
            'nombre' => $user['nombre'],
            'cedula' => $user['cedula']
        ],
        'session_id' => session_id()
    ]);
    
} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Error en el servidor: ' . $e->getMessage()
    ]);
}
?>
