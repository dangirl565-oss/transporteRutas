<?php
require_once 'config/database.php';

echo "=== GENERADOR DE CONTRASEÑAS PARA CHOFERES ===\n\n";

// Solicitar cédula
echo "Ingresa la cédula del chofer: ";
$handle = fopen("php://stdin", "r");
$cedula = trim(fgets($handle));

if (empty($cedula)) {
    echo "\n❌ La cédula no puede estar vacía\n";
    exit;
}

// Solicitar nueva contraseña (opcional)
echo "Ingresa la nueva contraseña (deja vacío para usar últimos 4 dígitos): ";
$password = trim(fgets($handle));
fclose($handle);

// Si no se ingresó contraseña, usar últimos 4 dígitos
if (empty($password)) {
    $password = substr($cedula, -4);
    echo "\nUsando contraseña por defecto: $password\n";
}

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // Verificar que el chofer existe
    $stmt = $db->prepare("SELECT id, nombre FROM choferes WHERE cedula = :cedula");
    $stmt->execute(['cedula' => $cedula]);
    $chofer = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$chofer) {
        echo "\n❌ No existe un chofer con cédula: $cedula\n";
        exit;
    }
    
    echo "\nChofer encontrado: {$chofer['nombre']}\n";
    
    // Generar hash con bcrypt
    $passwordHash = password_hash($password, PASSWORD_DEFAULT);
    
    // Verificar si ya existe usuario conductor (buscar por username)
    $stmt = $db->prepare("SELECT id FROM conductor_users WHERE username = :username");
    $stmt->execute(['username' => $cedula]);
    $exists = $stmt->fetch();
    
    if ($exists) {
        // Actualizar
        $stmt = $db->prepare("UPDATE conductor_users SET password = :password WHERE username = :username");
        $stmt->execute([
            'password' => $passwordHash,
            'username' => $cedula
        ]);
        echo "\n✅ Contraseña actualizada\n";
    } else {
        // Crear
        $stmt = $db->prepare("INSERT INTO conductor_users (chofer_id, username, password) VALUES (:chofer_id, :username, :password)");
        $stmt->execute([
            'chofer_id' => $chofer['id'],
            'username' => $cedula,
            'password' => $passwordHash
        ]);
        echo "\n✅ Usuario creado\n";
    }
    
    echo "\n=== CREDENCIALES ===\n";
    echo "Chofer: {$chofer['nombre']}\n";
    echo "Usuario: $cedula\n";
    echo "Contraseña: $password\n";
    echo "\nHash generado (bcrypt): " . substr($passwordHash, 0, 30) . "...\n";
    
} catch (PDOException $e) {
    echo "\n❌ Error: " . $e->getMessage() . "\n";
}
?>
