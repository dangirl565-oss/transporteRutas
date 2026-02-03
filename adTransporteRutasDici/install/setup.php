<?php
/**
 * Script de Instalación del Sistema de Distribución
 * 
 * Este script configura el sistema para primera instalación
 */

echo "========================================\n";
echo "INSTALACIÓN DEL SISTEMA DE DISTRIBUCIÓN\n";
echo "========================================\n\n";

// Verificar que estamos en línea de comandos
if (php_sapi_name() !== 'cli') {
    die("Este script debe ejecutarse desde línea de comandos.\n");
}

// Verificar archivo de configuración
if (!file_exists('../config/database.php')) {
    echo "❌ Error: No se encontró config/database.php\n";
    echo "   Copia config/database.example.php como config/database.php\n";
    echo "   y configura tus credenciales de base de datos.\n\n";
    exit(1);
}

require_once '../config/database.php';

try {
    echo "1. Verificando conexión a base de datos...\n";
    $database = new Database();
    $pdo = $database->getConnection();
    echo "   ✅ Conexión exitosa\n\n";
    
    echo "2. Verificando estructura de base de datos...\n";
    
    // Verificar tablas principales
    $requiredTables = [
        'choferes',
        'vehiculos', 
        'rutas',
        'ruta_kilometrajes',
        'admin_users',
        'conductor_users'
    ];
    
    $missingTables = [];
    foreach ($requiredTables as $table) {
        $stmt = $pdo->query("SHOW TABLES LIKE '$table'");
        if ($stmt->rowCount() == 0) {
            $missingTables[] = $table;
        }
    }
    
    if (!empty($missingTables)) {
        echo "   ❌ Faltan tablas: " . implode(', ', $missingTables) . "\n";
        echo "   Ejecuta los scripts SQL en database/\n\n";
        exit(1);
    }
    
    echo "   ✅ Todas las tablas existen\n\n";
    
    echo "3. Verificando usuario administrador...\n";
    $stmt = $pdo->query("SELECT COUNT(*) as total FROM admin_users WHERE role = 'superadmin'");
    $result = $stmt->fetch();
    
    if ($result['total'] == 0) {
        echo "   ⚠️  No hay usuarios administradores\n";
        echo "   Creando usuario administrador por defecto...\n";
        
        $defaultUser = 'admin';
        $defaultPass = 'admin123';
        $hashedPass = password_hash($defaultPass, PASSWORD_DEFAULT);
        
        $stmt = $pdo->prepare("
            INSERT INTO admin_users (username, password, full_name, email, role, status, created_at) 
            VALUES (?, ?, ?, ?, ?, ?, NOW())
        ");
        
        $stmt->execute([
            $defaultUser,
            $hashedPass,
            'Administrador Principal',
            'admin@sistema.com',
            'superadmin',
            'active'
        ]);
        
        echo "   ✅ Usuario administrador creado\n";
        echo "   📝 Usuario: $defaultUser\n";
        echo "   📝 Password: $defaultPass\n";
        echo "   ⚠️  IMPORTANTE: Cambia este password después del primer login\n\n";
    } else {
        echo "   ✅ Usuario administrador ya existe\n\n";
    }
    
    echo "4. Verificando sistema de kilometraje...\n";
    $stmt = $pdo->query("SHOW COLUMNS FROM rutas LIKE 'kilometraje_%'");
    $kmColumns = $stmt->rowCount();
    
    if ($kmColumns < 3) {
        echo "   ❌ Sistema de kilometraje no instalado\n";
        echo "   Ejecuta: mysql -u user -p database < database/add_kilometraje_system.sql\n\n";
        exit(1);
    }
    
    echo "   ✅ Sistema de kilometraje instalado\n\n";
    
    echo "5. Verificando permisos de archivos...\n";
    $writableFiles = [
        '../config/database.php',
        '../.env'
    ];
    
    foreach ($writableFiles as $file) {
        if (file_exists($file) && !is_writable($file)) {
            echo "   ⚠️  $file no es escribible\n";
        }
    }
    
    echo "   ✅ Permisos verificados\n\n";
    
    echo "========================================\n";
    echo "✅ INSTALACIÓN COMPLETADA EXITOSAMENTE\n";
    echo "========================================\n\n";
    
    echo "Próximos pasos:\n";
    echo "1. Accede al panel de administración\n";
    echo "2. Cambia el password del administrador\n";
    echo "3. Configura conductores y vehículos\n";
    echo "4. Comienza a asignar rutas\n\n";
    
    echo "URLs del sistema:\n";
    echo "- Panel Admin: /admin_login.html\n";
    echo "- Login Conductor: /conductor_login.html\n\n";
    
    echo "Credenciales iniciales:\n";
    echo "- Admin: admin / admin123\n\n";
    
} catch (Exception $e) {
    echo "❌ Error durante la instalación: " . $e->getMessage() . "\n";
    exit(1);
}
?>