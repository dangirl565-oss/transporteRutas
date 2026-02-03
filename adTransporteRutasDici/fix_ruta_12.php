<?php
require_once 'config/database.php';

header('Content-Type: text/html; charset=utf-8');

echo "<h2>Agregar Facturas de Prueba a Ruta #12</h2>";

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Facturas de prueba
    $invoices = [
        [
            'id' => 1,
            'invoiceNumber' => '001',
            'clientName' => 'Cliente A',
            'location' => 'Elorza',
            'status' => 'pending'
        ],
        [
            'id' => 2,
            'invoiceNumber' => '002',
            'clientName' => 'Cliente B',
            'location' => 'Bruzual',
            'status' => 'pending'
        ],
        [
            'id' => 3,
            'invoiceNumber' => '003',
            'clientName' => 'Cliente C',
            'location' => 'Mantecal',
            'status' => 'pending'
        ]
    ];
    
    $invoicesJson = json_encode($invoices);
    
    // Actualizar ruta
    $stmt = $pdo->prepare("
        UPDATE rutas 
        SET invoices = :invoices 
        WHERE id = 12
    ");
    
    $stmt->execute(['invoices' => $invoicesJson]);
    
    echo "<p style='color: green;'>✅ Facturas agregadas exitosamente a la ruta #12</p>";
    
    // Verificar
    $stmt = $pdo->query("SELECT id, chofer_id, invoices FROM rutas WHERE id = 12");
    $route = $stmt->fetch(PDO::FETCH_ASSOC);
    
    echo "<h3>Ruta actualizada:</h3>";
    echo "<pre>";
    print_r($route);
    echo "</pre>";
    
    $invoicesDecoded = json_decode($route['invoices'], true);
    echo "<h3>Facturas decodificadas:</h3>";
    echo "<pre>";
    print_r($invoicesDecoded);
    echo "</pre>";
    
    echo "<hr>";
    echo "<p><strong>✅ Listo!</strong> Ahora puedes probar la vista del conductor.</p>";
    echo "<p><a href='conductor_login.html'>→ Ir a login de conductor</a></p>";
    
} catch (PDOException $e) {
    echo "<p style='color: red;'>❌ Error: " . $e->getMessage() . "</p>";
}
?>
