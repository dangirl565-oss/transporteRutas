<?php
require_once 'config/database.php';

header('Content-Type: text/html; charset=utf-8');

echo "<h2>Reparar Tabla Rutas</h2>";

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Verificar si existe la columna invoices
    $stmt = $pdo->query("SHOW COLUMNS FROM rutas LIKE 'invoices'");
    $hasInvoices = $stmt->rowCount() > 0;
    
    if (!$hasInvoices) {
        echo "<p style='color: orange;'>⚠️ La columna 'invoices' no existe. Agregándola...</p>";
        
        $pdo->exec("
            ALTER TABLE rutas 
            ADD COLUMN invoices JSON NOT NULL AFTER chofer_id
        ");
        
        echo "<p style='color: green;'>✅ Columna 'invoices' agregada exitosamente</p>";
    } else {
        echo "<p style='color: green;'>✅ La columna 'invoices' ya existe</p>";
    }
    
    // Mostrar estructura actualizada
    echo "<h3>Estructura actualizada de 'rutas':</h3>";
    $stmt = $pdo->query("DESCRIBE rutas");
    echo "<table border='1' cellpadding='5'>";
    echo "<tr><th>Campo</th><th>Tipo</th></tr>";
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $highlight = $row['Field'] === 'invoices' ? "style='background: #90EE90;'" : "";
        echo "<tr $highlight>";
        echo "<td>{$row['Field']}</td>";
        echo "<td>{$row['Type']}</td>";
        echo "</tr>";
    }
    echo "</table>";
    
    echo "<hr>";
    echo "<h3>Próximos pasos:</h3>";
    echo "<ol>";
    echo "<li>Elimina las rutas de prueba (Ruta #11 y #10) que tienen 'Sin Asignar'</li>";
    echo "<li>Crea una nueva ruta asignando un chofer real</li>";
    echo "<li>Prueba el sistema de conductor</li>";
    echo "</ol>";
    
    echo "<p><a href='index.html'>← Volver al sistema</a></p>";
    
} catch (PDOException $e) {
    echo "<p style='color: red;'>❌ Error: " . $e->getMessage() . "</p>";
}
?>
