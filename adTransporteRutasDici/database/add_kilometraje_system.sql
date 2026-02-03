-- =====================================================
-- SISTEMA DE KILOMETRAJE POR RUTA
-- =====================================================

-- 1. Agregar columna kilometraje_carretera a vehiculos
ALTER TABLE vehiculos 
ADD COLUMN kilometraje_carretera DECIMAL(10,2) DEFAULT 0 
COMMENT 'Kilometraje acumulado en carretera';

-- 2. Crear tabla para registrar kilometrajes por entrega
CREATE TABLE IF NOT EXISTS ruta_kilometrajes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ruta_id INT NOT NULL,
    entrega_numero INT NOT NULL COMMENT 'Número de entrega en la ruta',
    ubicacion VARCHAR(255) NOT NULL,
    kilometraje DECIMAL(10,2) NOT NULL COMMENT 'Kilometraje registrado en esta entrega',
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_ruta (ruta_id),
    FOREIGN KEY (ruta_id) REFERENCES rutas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Registro de kilometrajes por entrega';

-- 3. Agregar columnas a tabla rutas para totales
ALTER TABLE rutas 
ADD COLUMN kilometraje_inicial DECIMAL(10,2) DEFAULT 0 
COMMENT 'Kilometraje al iniciar la ruta';

ALTER TABLE rutas 
ADD COLUMN kilometraje_final DECIMAL(10,2) DEFAULT 0 
COMMENT 'Kilometraje al finalizar la ruta';

ALTER TABLE rutas 
ADD COLUMN kilometraje_total DECIMAL(10,2) DEFAULT 0 
COMMENT 'Total de kilómetros recorridos en la ruta';

-- Verificar cambios
SELECT 'Migración completada exitosamente' as status;
