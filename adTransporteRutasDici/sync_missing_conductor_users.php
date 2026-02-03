<?php
require_once 'config/database.php';

$database = new Database();
$db = $database->getConnection();

echo "=== Sincronización de Usuarios Conductores Faltantes ===\n\n";

// Obtener choferes sin usuario
$query = "SELECT c.id, c.nombre, c.apellido, c.cedula 
          FROM choferes c
          LEFT JOIN conductor_users cu ON c.id = cu.chofer_id
          WHERE cu.chofer_id IS NULL";

$stmt = $db->query($query);
$choferes_sin_usuario = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (count($choferes_sin_usuario) === 0) {
    echo "✅ Todos los choferes ya tienen usuario conductor.\n";
    exit(0);
}

echo "Choferes sin usuario encontrados: " . count($choferes_sin_usuario) . "\n\n";

$created = 0;
$errors = 0;

foreach ($choferes_sin_usuario as $chofer) {
    echo "Procesando: {$chofer['nombre']} {$chofer['apellido']} (Cédula: {$chofer['cedula']})\n";
    
    // Generar credenciales
    $username = $chofer['cedula'];
    $last4 = substr($chofer['cedula'], -4);
    $password_hash = password_hash($last4, PASSWORD_DEFAULT);
    
    // Crear usuario
    $insert_query = "INSERT INTO conductor_users (chofer_id, username, password) 
                     VALUES (:chofer_id, :username, :password)";
    
    $insert_stmt = $db->prepare($insert_query);
    $insert_stmt->bindParam(':chofer_id', $chofer['id']);
    $insert_stmt->bindParam(':username', $username);
    $insert_stmt->bindParam(':password', $password_hash);
    
    if ($insert_stmt->execute()) {
        echo "✅ Usuario creado - Username: $username, Password: $last4\n";
        $created++;
    } else {
        echo "❌ Error al crear usuario\n";
        $errors++;
    }
    echo "\n";
}

echo "=== RESUMEN ===\n";
echo "Usuarios creados: $created\n";
echo "Errores: $errors\n";

if ($created > 0) {
    echo "\n✅ Sincronización completada exitosamente.\n";
}
?>
