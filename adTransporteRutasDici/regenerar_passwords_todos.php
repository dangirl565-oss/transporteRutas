<?php
require_once 'config/database.php';

echo "=== REGENERAR CONTRASEÑAS PARA TODOS LOS CHOFERES ===\n\n";

echo "⚠️ ADVERTENCIA: Esto regenerará las contraseñas de TODOS los choferes\n";
echo "   usando los últimos 4 dígitos de sus cédulas.\n\n";
echo "¿Deseas continuar? (s/n): ";

$handle = fopen("php://stdin", "r");
$confirm = trim(fgets($handle));
fclose($handle);

if (strtolower($confirm) !== 's') {
    echo "\nOperación cancelada\n";
    exit;
}

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // Obtener todos los choferes
    $stmt = $db->query("SELECT id, nombre, cedula FROM choferes ORDER BY nombre");
    $choferes = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (count($choferes) == 0) {
        echo "\n❌ No hay choferes registrados\n";
        exit;
    }
    
    echo "\nChoferes encontrados: " . count($choferes) . "\n\n";
    echo "Generando contraseñas...\n";
    echo str_repeat("=", 80) . "\n";
    
    $created = 0;
    $updated = 0;
    
    foreach ($choferes as $chofer) {
        $cedula = $chofer['cedula'];
        $password = substr($cedula, -4);
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);
        
        // Verificar si existe
        $stmt = $db->prepare("SELECT id FROM conductor_users WHERE cedula = :cedula");
        $stmt->execute(['cedula' => $cedula]);
        $exists = $stmt->fetch();
        
        if ($exists) {
            // Actualizar
            $stmt = $db->prepare("UPDATE conductor_users SET password = :password WHERE cedula = :cedula");
            $stmt->execute([
                'password' => $passwordHash,
                'cedula' => $cedula
            ]);
            $updated++;
            $status = "✅ Actualizado";
        } else {
            // Crear
            $stmt = $db->prepare("INSERT INTO conductor_users (cedula, password) VALUES (:cedula, :password)");
            $stmt->execute([
                'cedula' => $cedula,
                'password' => $passwordHash
            ]);
            $created++;
            $status = "✅ Creado";
        }
        
        printf("%-30s | Usuario: %-12s | Pass: %-6s | %s\n", 
            substr($chofer['nombre'], 0, 28),
            $cedula,
            $password,
            $status
        );
    }
    
    echo str_repeat("=", 80) . "\n";
    echo "\n=== RESUMEN ===\n";
    echo "Total de choferes: " . count($choferes) . "\n";
    echo "Usuarios creados: $created\n";
    echo "Usuarios actualizados: $updated\n";
    echo "\n✅ Proceso completado\n";
    
} catch (PDOException $e) {
    echo "\n❌ Error: " . $e->getMessage() . "\n";
}
?>
