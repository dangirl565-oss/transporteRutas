<?php
/**
 * Instalación Web del Sistema de Distribución
 * 
 * IMPORTANTE: Eliminar este archivo después de la instalación
 */

// Verificar que no estemos en producción con este archivo
if (isset($_SERVER['HTTP_HOST']) && $_SERVER['HTTP_HOST'] !== 'localhost' && !isset($_GET['force'])) {
    die('Este archivo debe eliminarse en producción. Usa install/setup.php desde línea de comandos.');
}

?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Instalación - Sistema de Distribución</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        .header { background: #667eea; color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
        .step { background: #f8f9fa; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #667eea; }
        .success { border-left-color: #28a745; background: #d4edda; }
        .error { border-left-color: #dc3545; background: #f8d7da; }
        .warning { border-left-color: #ffc107; background: #fff3cd; }
        .code { background: #f1f1f1; padding: 10px; border-radius: 4px; font-family: monospace; }
        button { background: #667eea; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; }
        button:hover { background: #5a6fd8; }
    </style>
</head>
<body>
    <div class="header">
        <h1>🚚 Instalación del Sistema de Distribución</h1>
        <p>Configuración automática para producción</p>
    </div>

    <?php
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        echo "<div class='step'><h3>Iniciando instalación...</h3></div>";
        
        try {
            // Verificar archivo de configuración
            if (!file_exists('../config/database.php')) {
                throw new Exception('No se encontró config/database.php. Copia config/database.example.php primero.');
            }
            
            require_once '../config/database.php';
            
            echo "<div class='step success'><h4>✅ 1. Configuración cargada</h4></div>";
            
            // Conectar a base de datos
            $database = new Database();
            $pdo = $database->getConnection();
            
            echo "<div class='step success'><h4>✅ 2. Conexión a base de datos exitosa</h4></div>";
            
            // Verificar tablas
            $requiredTables = ['choferes', 'vehiculos', 'rutas', 'ruta_kilometrajes', 'admin_users', 'conductor_users'];
            $missingTables = [];
            
            foreach ($requiredTables as $table) {
                $stmt = $pdo->query("SHOW TABLES LIKE '$table'");
                if ($stmt->rowCount() == 0) {
                    $missingTables[] = $table;
                }
            }
            
            if (!empty($missingTables)) {
                throw new Exception('Faltan tablas: ' . implode(', ', $missingTables) . '. Importa los scripts SQL primero.');
            }
            
            echo "<div class='step success'><h4>✅ 3. Estructura de base de datos verificada</h4></div>";
            
            // Crear usuario administrador si no existe
            $stmt = $pdo->query("SELECT COUNT(*) as total FROM admin_users WHERE role = 'superadmin'");
            $result = $stmt->fetch();
            
            if ($result['total'] == 0) {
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
                
                echo "<div class='step success'><h4>✅ 4. Usuario administrador creado</h4>";
                echo "<p><strong>Usuario:</strong> $defaultUser<br>";
                echo "<strong>Password:</strong> $defaultPass</p>";
                echo "<p class='warning'>⚠️ <strong>IMPORTANTE:</strong> Cambia este password después del primer login</p></div>";
            } else {
                echo "<div class='step success'><h4>✅ 4. Usuario administrador ya existe</h4></div>";
            }
            
            // Verificar sistema de kilometraje
            $stmt = $pdo->query("SHOW COLUMNS FROM rutas LIKE 'kilometraje_%'");
            if ($stmt->rowCount() < 3) {
                throw new Exception('Sistema de kilometraje no instalado. Ejecuta database/add_kilometraje_system.sql');
            }
            
            echo "<div class='step success'><h4>✅ 5. Sistema de kilometraje verificado</h4></div>";
            
            echo "<div class='step success'>";
            echo "<h3>🎉 ¡Instalación Completada Exitosamente!</h3>";
            echo "<p><strong>URLs del sistema:</strong></p>";
            echo "<ul>";
            echo "<li><a href='../admin_login.html'>Panel de Administración</a></li>";
            echo "<li><a href='../conductor_login.html'>Login de Conductores</a></li>";
            echo "</ul>";
            echo "<p><strong>Credenciales iniciales:</strong></p>";
            echo "<ul><li>Admin: admin / admin123</li></ul>";
            echo "</div>";
            
            echo "<div class='step warning'>";
            echo "<h4>⚠️ Pasos de Seguridad Obligatorios</h4>";
            echo "<ol>";
            echo "<li><strong>Elimina este archivo inmediatamente:</strong> <code>install/web_setup.php</code></li>";
            echo "<li><strong>Cambia el password del administrador</strong></li>";
            echo "<li><strong>Configura HTTPS</strong> en tu hosting</li>";
            echo "<li><strong>Verifica permisos</strong> de archivos sensibles</li>";
            echo "</ol>";
            echo "</div>";
            
        } catch (Exception $e) {
            echo "<div class='step error'>";
            echo "<h4>❌ Error durante la instalación</h4>";
            echo "<p>" . htmlspecialchars($e->getMessage()) . "</p>";
            echo "</div>";
        }
    } else {
        ?>
        <div class="step">
            <h3>Antes de continuar, verifica que:</h3>
            <ul>
                <li>✅ Has copiado <code>config/database.example.php</code> como <code>config/database.php</code></li>
                <li>✅ Has configurado las credenciales de base de datos</li>
                <li>✅ Has importado los scripts SQL:
                    <div class="code">
                        mysql -u usuario -p base_datos &lt; database/schema.sql<br>
                        mysql -u usuario -p base_datos &lt; database/add_kilometraje_system.sql
                    </div>
                </li>
                <li>✅ La base de datos está accesible</li>
            </ul>
        </div>

        <form method="POST">
            <button type="submit">🚀 Iniciar Instalación</button>
        </form>

        <div class="step warning">
            <h4>⚠️ Importante</h4>
            <p>Este archivo debe <strong>eliminarse</strong> después de la instalación por seguridad.</p>
            <p>Para instalaciones en producción, usa preferiblemente <code>install/setup.php</code> desde línea de comandos.</p>
        </div>
        <?php
    }
    ?>
</body>
</html>