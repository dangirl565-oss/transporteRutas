<?php
require_once 'config/database.php';

echo "=== Reparar Rutas con Invoices NULL ===\n\n";

$database = new Database();
$db = $database->getConnection();

// Encontrar rutas con invoices null o vacío
$stmt = $db->query("
    SELECT id, chofer_id, status, invoices 
    FROM rutas 
    WHERE invoices IS NULL 
       OR invoices = 'null' 
       OR invoices = '[]'
       OR invoices = ''
       OR LENGTH(invoices) < 5
    ORDER BY id
");

$routes_to_fix = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (count($routes_to_fix) === 0) {
    echo "✅ No hay rutas con invoices NULL\n";
    exit(0);
}

echo "Rutas encontradas con invoices NULL: " . count($routes_to_fix) . "\n\n";

$fixed = 0;
$errors = 0;

foreach ($routes_to_fix as $route) {
    echo "Procesando Ruta #{$route['id']} (Status: {$route['status']})...\n";
    
    // Obtener facturas de la tabla separada
    $stmt_invoices = $db->prepare("
        SELECT 
            id,
            number,
            location,
            amount,
            status,
            delivery_time
        FROM ruta_facturas
        WHERE ruta_id = :ruta_id
        ORDER BY created_at
    ");
    $stmt_invoices->execute(['ruta_id' => $route['id']]);
    $invoices = $stmt_invoices->fetchAll(PDO::FETCH_ASSOC);
    
    if (count($invoices) === 0) {
        echo "  ⚠️  No hay facturas en ruta_facturas, dejando como array vacío\n";
        $invoices_json = '[]';
    } else {
        echo "  ✅ Encontradas " . count($invoices) . " facturas en ruta_facturas\n";
        
        // Convertir a formato JSON
        $invoices_array = [];
        foreach ($invoices as $inv) {
            $invoices_array[] = [
                'id' => (int)$inv['id'],
                'invoiceNumber' => $inv['number'],
                'location' => $inv['location'],
                'amount' => (float)$inv['amount'],
                'status' => $inv['status'],
                'deliveryTime' => $inv['delivery_time'] ? (int)$inv['delivery_time'] : null
            ];
        }
        
        $invoices_json = json_encode($invoices_array);
    }
    
    // Actualizar campo invoices
    $update_stmt = $db->prepare("UPDATE rutas SET invoices = :invoices WHERE id = :id");
    $update_stmt->bindParam(':invoices', $invoices_json);
    $update_stmt->bindParam(':id', $route['id']);
    
    if ($update_stmt->execute()) {
        echo "  ✅ Campo invoices actualizado\n";
        $fixed++;
    } else {
        echo "  ❌ Error al actualizar\n";
        $errors++;
    }
    
    echo "\n";
}

echo "=== RESUMEN ===\n";
echo "Rutas reparadas: $fixed\n";
echo "Errores: $errors\n";

if ($fixed > 0) {
    echo "\n✅ Reparación completada exitosamente\n";
}
?>
