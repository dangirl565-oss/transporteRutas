-- Tabla para usuarios de conductores
CREATE TABLE IF NOT EXISTS conductor_users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    chofer_id INT NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_chofer_id (chofer_id),
    INDEX idx_is_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insertar usuarios por defecto para todos los choferes existentes
-- Contraseña por defecto: últimos 4 dígitos de la cédula
INSERT IGNORE INTO conductor_users (chofer_id, username, password, is_active)
SELECT 
    id,
    cedula,
    MD5(RIGHT(cedula, 4)),
    TRUE
FROM choferes
WHERE NOT EXISTS (
    SELECT 1 FROM conductor_users WHERE conductor_users.chofer_id = choferes.id
);

-- Verificar usuarios creados
SELECT 
    cu.id,
    cu.username,
    c.nombre,
    c.cedula,
    RIGHT(c.cedula, 4) as password_default,
    cu.is_active,
    cu.created_at
FROM conductor_users cu
JOIN choferes c ON cu.chofer_id = c.id
ORDER BY c.nombre;
