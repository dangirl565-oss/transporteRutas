<?php
require_once 'config/database.php';

$database = new Database();
$db = $database->getConnection();

// Crear tabla
$db->exec("
CREATE TABLE IF NOT EXISTS admin_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    role VARCHAR(20) DEFAULT 'admin',
    status ENUM('active', 'inactive') DEFAULT 'active',
    last_login DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
");

echo "✅ Tabla creada\n";

// Generar hash correcto para la contraseña
$passwordHash = password_hash('admin123', PASSWORD_DEFAULT);

// Insertar usuario admin
$stmt = $db->prepare("
INSERT INTO admin_users (username, password, full_name, email, role) 
VALUES ('admin', :password, 'Administrador Principal', 'admin@sistema.com', 'superadmin')
ON DUPLICATE KEY UPDATE password = :password
");
$stmt->execute(['password' => $passwordHash]);

echo "✅ Usuario admin creado\n";
echo "\nCredenciales:\n";
echo "Usuario: admin\n";
echo "Contraseña: admin123\n";
?>
