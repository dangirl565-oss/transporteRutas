<?php
require_once 'config/database.php';

echo "=== VERIFICACIÓN: FASE 1 - SISTEMA DE KILOMETRAJE ===\n\n";

try {
    $database = new Database();
    $db = $database->getConnection();
    
    $allOk = true;
    
    // 1. Verificar columna kilometraje_carretera en vehiculos
    echo "1. Verificando columna 'kilometraje_carretera' en vehiculos...\n";
    $stmt = $db->query("SHOW COLUMNS FROM vehiculos LIKE 'kilometraje_carretera'");
    if ($stmt->rowCount() > 0) {
        $column = $stmt->fetch(PDO::FETCH_ASSOC);
        echo "   ✅ Columna existe\n";
        echo "   - Tipo: " . $column['Type'] . "\n";
        echo "   - Default: " . $column['Default'] . "\n\n";
    } else {
        echo "   ❌ Columna NO existe\n\n";
        $allOk = false;
    }
    
    // 2. Verificar tabla ruta_kilometrajes
    echo "2. Verificando tabla 'ruta_kilometrajes'...\n";
    $stmt = $db->query("SHOW TABLES LIKE 'ruta_kilometrajes'");
    if ($stmt->rowCount() > 0) {
        echo "   ✅ Tabla existe\n";
        
        // Mostrar estructura
        $stmt = $db->query("DESCRIBE ruta_kilometrajes");
        $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo "   - Columnas: " . count($columns) . "\n";
        foreach ($columns as $col) {
            echo "     • {$col['Field']} ({$col['Type']})\n";
        }
        echo "\n";
    } else {
        echo "   ❌ Tabla NO existe\n\n";
        $allOk = false;
    }
    
    // 3. Verificar columnas en rutas
    echo "3. Verificando columnas de kilometraje en rutas...\n";
    $requiredColumns = ['kilometraje_inicial', 'kilometraje_final', 'kilometraje_total'];
    $foundColumns = 0;
    
    foreach ($requiredColumns as $colName) {
        $stmt = $db->query("SHOW COLUMNS FROM rutas LIKE '$colName'");
        if ($stmt->rowCount() > 0) {
            $column = $stmt->fetch(PDO::FETCH_ASSOC);
            echo "   ✅ $colName - Tipo: {$column['Type']}\n";
            $foundColumns++;
        } else {
            echo "   ❌ $colName - NO existe\n";
            $allOk = false;
        }
    }
    echo "   Total: $foundColumns/3 columnas\n\n";
    
    // 4. Verificar vehículos existentes
    echo "4. Verificando vehículos en el sistema...\n";
    $stmt = $db->query("SELECT id, placa, kilometraje, kilometraje_carretera FROM vehiculos LIMIT 5");
    $vehiculos = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (count($vehiculos) > 0) {
        echo "   ✅ Vehículos encontrados: " . count($vehiculos) . "\n";
        echo "   Muestra:\n";
        foreach ($vehiculos as $v) {
            $kmCarretera = $v['kilometraje_carretera'] ?? 0;
            echo "     • Placa: {$v['placa']} | KM Inicial: {$v['kilometraje']} | KM Carretera: $kmCarretera\n";
        }
        echo "\n";
    } else {
        echo "   ⚠️ No hay vehículos registrados\n\n";
    }
    
    // 5. Verificar rutas existentes
    echo "5. Verificando rutas en el sistema...\n";
    $stmt = $db->query("SELECT COUNT(*) as total FROM rutas");
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    echo "   Total de rutas: {$result['total']}\n\n";
    
    // Resumen final
    echo "=== RESUMEN ===\n\n";
    if ($allOk) {
        echo "✅ FASE 1 COMPLETADA EXITOSAMENTE\n\n";
        echo "Estructura de base de datos lista para:\n";
        echo "- Registrar kilometraje en cada entrega\n";
        echo "- Actualizar kilometraje acumulado de vehículos\n";
        echo "- Calcular totales por ruta\n\n";
        echo "Próximo paso: FASE 2 - Captura de kilometraje en conductor\n";
    } else {
        echo "❌ FASE 1 INCOMPLETA\n\n";
        echo "Ejecuta: setup_kilometraje_system.bat\n";
    }
    
} catch (PDOException $e) {
    echo "\n❌ Error de conexión: " . $e->getMessage() . "\n";
}
?>
