<?php
/**
 * Configuración específica para Producción
 * 
 * Este archivo contiene configuraciones específicas para el entorno de producción
 * Copia como production.php y ajusta según tu hosting
 */

// Configuración de errores para producción
ini_set('display_errors', 0);
ini_set('log_errors', 1);
error_reporting(E_ERROR | E_WARNING | E_PARSE);

// Configuración de sesiones seguras
ini_set('session.cookie_secure', 1);
ini_set('session.cookie_httponly', 1);
ini_set('session.use_strict_mode', 1);
ini_set('session.cookie_samesite', 'Strict');

// Configuración de timezone
date_default_timezone_set('America/Caracas');

// Configuraciones específicas de Namecheap
if (isset($_SERVER['HTTP_HOST'])) {
    // Headers de seguridad
    header('X-Frame-Options: SAMEORIGIN');
    header('X-Content-Type-Options: nosniff');
    header('X-XSS-Protection: 1; mode=block');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    
    // Configurar HTTPS si está disponible
    if (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') {
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
    }
}

// Configuración de logs
ini_set('log_errors_max_len', 1024);
ini_set('error_log', __DIR__ . '/../logs/php_errors.log');

// Crear directorio de logs si no existe
$logDir = __DIR__ . '/../logs';
if (!is_dir($logDir)) {
    mkdir($logDir, 0755, true);
}

// Configuración de memoria y tiempo
ini_set('memory_limit', '256M');
ini_set('max_execution_time', 300);

// Configuración específica para Namecheap shared hosting
if (strpos($_SERVER['HTTP_HOST'], '.namecheaphosting.com') !== false || 
    strpos($_SERVER['HTTP_HOST'], '.webhostbox.net') !== false) {
    
    // Configuraciones específicas para Namecheap
    ini_set('max_input_vars', 3000);
    ini_set('post_max_size', '10M');
    ini_set('upload_max_filesize', '10M');
}

// Función para logging personalizado
function logError($message, $level = 'ERROR') {
    $timestamp = date('Y-m-d H:i:s');
    $logMessage = "[$timestamp] [$level] $message" . PHP_EOL;
    error_log($logMessage, 3, __DIR__ . '/../logs/app.log');
}

// Función para detectar entorno
function isProduction() {
    return !in_array($_SERVER['HTTP_HOST'] ?? 'localhost', [
        'localhost',
        '127.0.0.1',
        'localhost:8080',
        'localhost:3000'
    ]);
}

// Configuración de base de datos para producción
class ProductionConfig {
    public static function getDatabaseConfig() {
        return [
            'host' => $_ENV['DB_HOST'] ?? 'localhost',
            'dbname' => $_ENV['DB_NAME'] ?? '',
            'username' => $_ENV['DB_USER'] ?? '',
            'password' => $_ENV['DB_PASS'] ?? '',
            'charset' => 'utf8',
            'options' => [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8",
                PDO::ATTR_PERSISTENT => false, // Desactivar conexiones persistentes en shared hosting
                PDO::ATTR_TIMEOUT => 30
            ]
        ];
    }
    
    public static function getAppConfig() {
        return [
            'app_url' => $_ENV['APP_URL'] ?? 'https://tu-dominio.com',
            'app_env' => $_ENV['APP_ENV'] ?? 'production',
            'app_debug' => filter_var($_ENV['APP_DEBUG'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'session_lifetime' => intval($_ENV['SESSION_LIFETIME'] ?? 7200),
            'log_level' => $_ENV['LOG_LEVEL'] ?? 'error'
        ];
    }
}

// Cargar variables de entorno si existe el archivo
if (file_exists(__DIR__ . '/../.env')) {
    $envFile = file_get_contents(__DIR__ . '/../.env');
    $lines = explode("\n", $envFile);
    
    foreach ($lines as $line) {
        $line = trim($line);
        if (empty($line) || strpos($line, '#') === 0) {
            continue;
        }
        
        if (strpos($line, '=') !== false) {
            list($key, $value) = explode('=', $line, 2);
            $_ENV[trim($key)] = trim($value);
        }
    }
}
?>