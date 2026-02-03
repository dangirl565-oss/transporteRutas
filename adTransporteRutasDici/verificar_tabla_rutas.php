<?php
require_once 'config/database.php';

echo "=== VERIFICACIÓN: TABLA DE RUTAS ===\n\n";

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // Listar todas las tablas
    echo "Tablas en la base de datos:\n";
    $stmt = $db->query("SHOW TABLES");
    $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
    
    foreach ($tables as $table) {
        echo "  - $table\n";
        
        // Buscar tablas que contengan "ruta" en el nombre
        if (stripos($table, 'ruta') !== false) {
            echo "    ✅ Posible tabla de rutas\n";
        }
    }
    
    echo "\n";
    
    // Intentar describir tabla 'rutas'
    echo "Intentando acceder a tabla 'rutas':\n";
    try {
        $stmt = $db->query("DESCRIBE rutas");
        $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo "✅ Tabla 'rutas' existe con " . count($columns) . " columnas\n";
        echo "\nColumnas:\n";
        foreach ($columns as $col) {
            echo "  - {$col['Field']} ({$col['Type']})\n";
        }
    } catch (PDOException $e) {
        echo "❌ Error: " . $e->getMessage() . "\n";
    }
    
} catch (PDOException $e) {
    echo "❌ Error de conexión: " . $e->getMessage() . "\n";
}
?>
