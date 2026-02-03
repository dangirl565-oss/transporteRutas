-- Crear base de datos
CREATE DATABASE IF NOT EXISTS sistema_distribucion;
USE sistema_distribucion;

-- Tabla de choferes
CREATE TABLE IF NOT EXISTS choferes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    cedula VARCHAR(20) NOT NULL UNIQUE,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cedula (cedula),
    INDEX idx_nombre (nombre, apellido)
);

-- Tabla de vehículos
CREATE TABLE IF NOT EXISTS vehiculos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    placa VARCHAR(20) NOT NULL UNIQUE,
    marca VARCHAR(50) NOT NULL,
    modelo VARCHAR(50) NOT NULL,
    ano YEAR NOT NULL,
    color VARCHAR(30) NOT NULL,
    tipo ENUM('Camión', 'Camioneta', 'Furgón', 'Motocicleta') NOT NULL,
    kilometraje INT NOT NULL DEFAULT 0,
    chofer_id INT NOT NULL,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chofer_id) REFERENCES choferes(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_placa (placa),
    INDEX idx_chofer (chofer_id),
    INDEX idx_tipo (tipo)
);

-- Tabla de rutas
CREATE TABLE IF NOT EXISTS rutas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id INT NOT NULL,
    chofer_id INT NOT NULL,
    status ENUM('active', 'completed', 'cancelled') NOT NULL DEFAULT 'active',
    start_time BIGINT NOT NULL,
    end_time BIGINT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehiculos(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (chofer_id) REFERENCES choferes(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_status (status),
    INDEX idx_vehicle (vehicle_id),
    INDEX idx_chofer (chofer_id),
    INDEX idx_start_time (start_time)
);

-- Tabla de facturas/invoices de rutas
CREATE TABLE IF NOT EXISTS ruta_facturas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ruta_id INT NOT NULL,
    invoice_id VARCHAR(50) NOT NULL,
    number VARCHAR(100) NOT NULL,
    location VARCHAR(100) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    status ENUM('pending', 'delivered') NOT NULL DEFAULT 'pending',
    delivery_time BIGINT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (ruta_id) REFERENCES rutas(id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_ruta (ruta_id),
    INDEX idx_status (status),
    INDEX idx_location (location),
    INDEX idx_invoice_id (invoice_id)
);

-- Tabla de eventos de rutas
CREATE TABLE IF NOT EXISTS ruta_eventos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ruta_id INT NOT NULL,
    type VARCHAR(50) NOT NULL,
    description TEXT,
    coords_lat DECIMAL(10, 8) NULL,
    coords_lng DECIMAL(11, 8) NULL,
    timestamp BIGINT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ruta_id) REFERENCES rutas(id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_ruta (ruta_id),
    INDEX idx_type (type),
    INDEX idx_timestamp (timestamp)
);

-- Insertar datos de ejemplo para choferes
INSERT INTO choferes (nombre, apellido, cedula) VALUES
('Juan', 'Pérez', '12345678'),
('María', 'González', '87654321'),
('Carlos', 'Rodríguez', '11223344'),
('Ana', 'Martínez', '44332211'),
('Luis', 'López', '55667788');

-- Insertar datos de ejemplo para vehículos
INSERT INTO vehiculos (placa, marca, modelo, ano, color, tipo, kilometraje, chofer_id) VALUES
('ABC-123', 'Toyota', 'Hilux', 2020, 'Blanco', 'Camioneta', 45000, 1),
('DEF-456', 'Chevrolet', 'NPR', 2019, 'Azul', 'Camión', 78000, 2),
('GHI-789', 'Ford', 'Transit', 2021, 'Gris', 'Furgón', 32000, 3),
('JKL-012', 'Honda', 'CB190R', 2022, 'Rojo', 'Motocicleta', 15000, 4),
('MNO-345', 'Isuzu', 'D-Max', 2020, 'Negro', 'Camioneta', 52000, 5);

-- Crear vista para consultas complejas
CREATE VIEW vista_vehiculos_completa AS
SELECT 
    v.id,
    v.placa,
    v.marca,
    v.modelo,
    v.ano,
    v.color,
    v.tipo,
    v.kilometraje,
    v.fecha_registro as vehiculo_fecha_registro,
    c.id as chofer_id,
    c.nombre as chofer_nombre,
    c.apellido as chofer_apellido,
    c.cedula as chofer_cedula,
    c.fecha_registro as chofer_fecha_registro,
    CONCAT(c.nombre, ' ', c.apellido) as chofer_completo
FROM vehiculos v
INNER JOIN choferes c ON v.chofer_id = c.id;

-- Vista para rutas completas
CREATE VIEW vista_rutas_completas AS
SELECT 
    r.id,
    r.vehicle_id,
    r.chofer_id,
    r.status,
    r.start_time,
    r.end_time,
    r.created_at,
    r.updated_at,
    v.placa as vehicle_placa,
    v.marca as vehicle_marca,
    v.modelo as vehicle_modelo,
    CONCAT(c.nombre, ' ', c.apellido) as chofer_nombre,
    c.cedula as chofer_cedula,
    COUNT(rf.id) as total_facturas,
    COUNT(CASE WHEN rf.status = 'delivered' THEN 1 END) as facturas_entregadas,
    SUM(rf.amount) as monto_total
FROM rutas r
INNER JOIN vehiculos v ON r.vehicle_id = v.id
INNER JOIN choferes c ON r.chofer_id = c.id
LEFT JOIN ruta_facturas rf ON r.id = rf.ruta_id
GROUP BY r.id, r.vehicle_id, r.chofer_id, r.status, r.start_time, r.end_time, 
         r.created_at, r.updated_at, v.placa, v.marca, v.modelo, c.nombre, c.apellido, c.cedula;

-- Procedimiento almacenado para obtener estadísticas
DELIMITER //
CREATE PROCEDURE ObtenerEstadisticas()
BEGIN
    SELECT 
        (SELECT COUNT(*) FROM choferes) as total_choferes,
        (SELECT COUNT(*) FROM vehiculos) as total_vehiculos,
        (SELECT COUNT(*) FROM rutas WHERE status = 'active') as rutas_activas,
        (SELECT COUNT(*) FROM rutas WHERE status = 'completed') as rutas_completadas,
        (SELECT COUNT(*) FROM vehiculos WHERE tipo = 'Camión') as total_camiones,
        (SELECT COUNT(*) FROM vehiculos WHERE tipo = 'Camioneta') as total_camionetas,
        (SELECT COUNT(*) FROM vehiculos WHERE tipo = 'Furgón') as total_furgones,
        (SELECT COUNT(*) FROM vehiculos WHERE tipo = 'Motocicleta') as total_motocicletas,
        (SELECT AVG(kilometraje) FROM vehiculos) as promedio_kilometraje;
END //
DELIMITER ;

-- Trigger para validar que un chofer no tenga más de un vehículo asignado
DELIMITER //
CREATE TRIGGER validar_chofer_unico 
BEFORE INSERT ON vehiculos
FOR EACH ROW
BEGIN
    DECLARE chofer_count INT;
    SELECT COUNT(*) INTO chofer_count 
    FROM vehiculos 
    WHERE chofer_id = NEW.chofer_id;
    
    IF chofer_count > 0 THEN
        SIGNAL SQLSTATE '45000' 
        SET MESSAGE_TEXT = 'Este chofer ya tiene un vehículo asignado';
    END IF;
END //
DELIMITER ;

-- Trigger para validar en actualizaciones
DELIMITER //
CREATE TRIGGER validar_chofer_unico_update 
BEFORE UPDATE ON vehiculos
FOR EACH ROW
BEGIN
    DECLARE chofer_count INT;
    SELECT COUNT(*) INTO chofer_count 
    FROM vehiculos 
    WHERE chofer_id = NEW.chofer_id AND id != NEW.id;
    
    IF chofer_count > 0 THEN
        SIGNAL SQLSTATE '45000' 
        SET MESSAGE_TEXT = 'Este chofer ya tiene un vehículo asignado';
    END IF;
END //
DELIMITER ;
-- Add distance columns to rutas table
ALTER TABLE rutas ADD COLUMN linear_distance DECIMAL(10,2) DEFAULT 0 AFTER end_time;
ALTER TABLE rutas ADD COLUMN osrm_distance DECIMAL(10,2) DEFAULT 0 AFTER linear_distance;

-- Add manual override fields for delivery times
ALTER TABLE rutas ADD COLUMN manual_start_time BIGINT NULL AFTER osrm_distance;
ALTER TABLE rutas ADD COLUMN manual_end_time BIGINT NULL AFTER manual_start_time;
ALTER TABLE rutas ADD COLUMN time_edited_by VARCHAR(100) NULL AFTER manual_end_time;
ALTER TABLE rutas ADD COLUMN time_edited_at TIMESTAMP NULL AFTER time_edited_by;