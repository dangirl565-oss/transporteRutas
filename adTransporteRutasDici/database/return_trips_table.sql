-- Tabla para almacenar los viajes de regreso
CREATE TABLE IF NOT EXISTS return_trips (
    id INT AUTO_INCREMENT PRIMARY KEY,
    original_route_id INT NOT NULL,
    start_location VARCHAR(255) NOT NULL,
    end_location VARCHAR(255) NOT NULL,
    start_coords JSON NOT NULL,
    end_coords JSON NOT NULL,
    intermediate_locations JSON DEFAULT NULL,
    invoices JSON DEFAULT NULL,
    status ENUM('active', 'completed', 'discarded') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    start_time TIMESTAMP NULL,
    end_time TIMESTAMP NULL,
    linear_distance DECIMAL(10,2) DEFAULT NULL,
    osrm_distance DECIMAL(10,2) DEFAULT NULL,
    
    INDEX idx_original_route_id (original_route_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Tabla para almacenar rutas descartadas para regresos
CREATE TABLE IF NOT EXISTS discarded_routes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    route_id INT NOT NULL,
    discarded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE KEY unique_route_id (route_id),
    INDEX idx_route_id (route_id),
    INDEX idx_discarded_at (discarded_at)
);

-- Comentarios para documentar la estructura
ALTER TABLE return_trips 
COMMENT = 'Tabla para almacenar los viajes de regreso creados a partir de rutas completadas';

ALTER TABLE discarded_routes 
COMMENT = 'Tabla para almacenar las rutas que han sido descartadas para no usarse en regresos';

-- Agregar comentarios a las columnas
ALTER TABLE return_trips 
MODIFY COLUMN original_route_id INT NOT NULL COMMENT 'ID de la ruta original de la cual se creó este regreso',
MODIFY COLUMN start_location VARCHAR(255) NOT NULL COMMENT 'Nombre de la ubicación de inicio del regreso',
MODIFY COLUMN end_location VARCHAR(255) NOT NULL COMMENT 'Nombre de la ubicación de destino del regreso',
MODIFY COLUMN start_coords JSON NOT NULL COMMENT 'Coordenadas de la ubicación de inicio {lat, lng}',
MODIFY COLUMN end_coords JSON NOT NULL COMMENT 'Coordenadas de la ubicación de destino {lat, lng}',
MODIFY COLUMN intermediate_locations JSON DEFAULT NULL COMMENT 'Array de ubicaciones intermedias seleccionadas',
MODIFY COLUMN invoices JSON DEFAULT NULL COMMENT 'Array de facturas asignadas al regreso con su estado de entrega',
MODIFY COLUMN status ENUM('active', 'completed', 'discarded') DEFAULT 'active' COMMENT 'Estado del viaje de regreso',
MODIFY COLUMN linear_distance DECIMAL(10,2) DEFAULT NULL COMMENT 'Distancia lineal total en kilómetros',
MODIFY COLUMN osrm_distance DECIMAL(10,2) DEFAULT NULL COMMENT 'Distancia por carreteras (OSRM) en kilómetros';

ALTER TABLE discarded_routes 
MODIFY COLUMN route_id INT NOT NULL COMMENT 'ID de la ruta que fue descartada para regresos',
MODIFY COLUMN discarded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Fecha y hora cuando se descartó la ruta';