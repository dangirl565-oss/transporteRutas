<?php
require_once 'config/database.php';

echo "=== VERIFICAR ESTRUCTURA DE conductor_users ===\n\n";

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // Verificar si la tabla existe
    $stmt = $db->query("SHOW TABLES LIKE 'conductor_users'");
    if ($stmt->rowCount() == 0) {
        echo "❌ La tabla conductor_users NO existe\n\n";
        echo "Creando tabla...\n";
        
        $create_query = "CREATE TABLE IF NOT EXISTS `conductor_users` (
            `id` INT AUTO_INCREMENT PRIMARY KEY,
            `cedula` VARCHAR(20) NOT NULL UNIQUE,
            `password` VARCHAR(255) NOT NULL,
            `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_cedula (cedula)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
        
        $db->exec($create_query);
        echo "✅ Tabla creada\n";
    } else {
        echo "✅ La tabla conductor_users existe\n\n";
    }
    
    // Mostrar estructura
    echo "Estructura de la tabla:\n";
    echo str_repeat("=", 80) . "\n";
    
    $stmt = $db->query("DESCRIBE conductor_users");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    printf("%-20s %-15s %-10s %-10s %-20s\n", "Campo", "Tipo", "Null", "Key", "Extra");
    echo str_repeat("=", 80) . "\n";
    
    foreach ($columns as $col) {
        printf("%-20s %-15s %-10s %-10s %-20s\n",
            $col['Field'],
            $col['Type'],
            $col['Null'],
            $col['Key'],
            $col['Extra']
        );
    }
    
    echo str_repeat("=", 80) . "\n\n";
    
    // Verificar si tiene datos
    $stmt = $db->query("SELECT COUNT(*) as count FROM conductor_users");
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    echo "Registros en la tabla: {$result['count']}\n\n";
    
    // Mostrar algunos registros
    if ($result['count'] > 0) {
        echo "Primeros 5 registros:\n";
        echo str_repeat("=", 80) . "\n";
        
        $stmt = $db->query("SELECT * FROM conductor_users LIMIT 5");
        $records = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        foreach ($records as $record) {
            echo "ID: {$record['id']}\n";
            foreach ($record as $key => $value) {
                if ($key != 'id') {
                    echo "  $key: " . (strlen($value) > 50 ? substr($value, 0, 50) . "..." : $value) . "\n";
                }
            }
            echo "\n";
        }
    }
    
    // Verificar si tiene columnas antiguas
    $has_username = false;
    $has_chofer_id = false;
    
    foreach ($columns as $col) {
        if ($col['Field'] == 'username') $has_username = true;
        if ($col['Field'] == 'chofer_id') $has_chofer_id = true;
    }
    
    if ($has_username || $has_chofer_id) {
        echo "\n⚠️ ADVERTENCIA: La tabla tiene columnas antiguas\n";
        if ($has_username) echo "  - Columna 'username' encontrada (debería ser 'cedula')\n";
        if ($has_chofer_id) echo "  - Columna 'chofer_id' encontrada (no debería existir)\n";
        echo "\n¿Deseas migrar la tabla a la nueva estructura? (s/n): ";
        
        $handle = fopen("php://stdin", "r");
        $confirm = trim(fgets($handle));
        fclose($handle);
        
        if (strtolower($confirm) === 's') {
            echo "\nMigrando tabla...\n";
            
            // Respaldar datos
            $backup_stmt = $db->query("SELECT * FROM conductor_users");
            $backup_data = $backup_stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Eliminar tabla antigua
            $db->exec("DROP TABLE conductor_users");
            
            // Crear nueva tabla
            $db->exec($create_query);
            
            // Migrar datos
            if (count($backup_data) > 0) {
                foreach ($backup_data as $row) {
                    $cedula = isset($row['username']) ? $row['username'] : $row['cedula'];
                    $password = $row['password'];
                    
                    $insert_stmt = $db->prepare("INSERT INTO conductor_users (cedula, password) VALUES (:cedula, :password)");
                    $insert_stmt->execute([
                        'cedula' => $cedula,
                        'password' => $password
                    ]);
                }
                echo "✅ Datos migrados: " . count($backup_data) . " registros\n";
            }
            
            echo "✅ Migración completada\n";
        }
    }
    
} catch (PDOException $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
