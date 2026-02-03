<?php
require_once 'config/database.php';

echo "=== CREDENCIALES DE CONDUCTORES ===\n\n";

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // Obtener todos los conductores con sus credenciales
    $query = "
        SELECT 
            c.id,
            c.nombre,
            c.cedula,
            cu.cedula as usuario,
            cu.created_at
        FROM choferes c
        LEFT JOIN conductor_users cu ON c.cedula = cu.cedula
        ORDER BY c.nombre
    ";
    
    $stmt = $db->query($query);
    $conductores = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (count($conductores) == 0) {
        echo "❌ No hay conductores registrados\n";
        exit;
    }
    
    echo "Total de conductores: " . count($conductores) . "\n\n";
    echo str_repeat("=", 80) . "\n";
    printf("%-5s %-30s %-15s %-15s %-10s\n", "ID", "Nombre", "Usuario", "Contraseña", "Estado");
    echo str_repeat("=", 80) . "\n";
    
    foreach ($conductores as $conductor) {
        $cedula = $conductor['cedula'];
        $password = substr($cedula, -4); // Últimos 4 dígitos
        $estado = $conductor['usuario'] ? '✅ Activo' : '❌ Sin usuario';
        
        printf(
            "%-5s %-30s %-15s %-15s %-10s\n",
            $conductor['id'],
            substr($conductor['nombre'], 0, 28),
            $cedula,
            $password,
            $estado
        );
    }
    
    echo str_repeat("=", 80) . "\n\n";
    
    // Contar usuarios sin credenciales
    $sinCredenciales = array_filter($conductores, function($c) {
        return empty($c['usuario']);
    });
    
    if (count($sinCredenciales) > 0) {
        echo "⚠️ Conductores sin credenciales: " . count($sinCredenciales) . "\n";
        echo "Ejecuta: php sync_missing_conductor_users.php\n\n";
    }
    
    echo "NOTAS:\n";
    echo "- Usuario: Cédula completa del chofer\n";
    echo "- Contraseña: Últimos 4 dígitos de la cédula\n";
    echo "- Las contraseñas están hasheadas en la base de datos\n";
    echo "- Se generan automáticamente al crear/editar choferes\n";
    
} catch (PDOException $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
