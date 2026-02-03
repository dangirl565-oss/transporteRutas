<?php
require_once 'config/database.php';

echo "=== RESETEAR CONTRASEÑA A DEFAULT ===\n\n";

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // Hash para "admin123"
    $defaultHash = password_hash('admin123', PASSWORD_DEFAULT);
    
    // Actualizar contraseña
    $stmt = $db->prepare("UPDATE admin_users SET password = :password WHERE username = 'admin'");
    $stmt->execute(['password' => $defaultHash]);
    
    if ($stmt->rowCount() > 0) {
        echo "✅ Contraseña reseteada exitosamente\n\n";
        echo "Credenciales por defecto:\n";
        echo "  Usuario: admin\n";
        echo "  Contraseña: admin123\n\n";
        echo "⚠️ IMPORTANTE: Cambia esta contraseña después del primer login\n";
    } else {
        echo "❌ No se encontró el usuario 'admin'\n";
        echo "Ejecuta: php create_admin_table.php\n";
    }
    
} catch (PDOException $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
