-- Script to check if manual times columns exist in rutas table
-- Run this to verify the database structure

-- Check if columns exist
SELECT 
    COLUMN_NAME,
    DATA_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'rutas' 
AND COLUMN_NAME IN ('manual_start_time', 'manual_end_time', 'time_edited_by', 'time_edited_at')
ORDER BY COLUMN_NAME;

-- If columns don't exist, create them
-- ALTER TABLE rutas ADD COLUMN manual_start_time BIGINT NULL;
-- ALTER TABLE rutas ADD COLUMN manual_end_time BIGINT NULL;
-- ALTER TABLE rutas ADD COLUMN time_edited_by VARCHAR(100) NULL;
-- ALTER TABLE rutas ADD COLUMN time_edited_at TIMESTAMP NULL;

-- Check table structure
DESCRIBE rutas;