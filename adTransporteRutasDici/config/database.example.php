<?php
/**
 * Configuración de Base de Datos - Ejemplo
 * 
 * Copia este archivo como database.php y configura tus credenciales
 * 
 * Para desarrollo local (WAMP/XAMPP):
 * - host: localhost
 * - dbname: sistema_distribucion
 * - username: root
 * - password: (vacío o tu password de MySQL)
 * 
 * Para producción (Namecheap):
 * - Usa las credenciales proporcionadas por tu hosting
 */

class Database {
    private $host;
    private $db_name;
    private $username;
    private $password;
    private $conn;

    public function __construct() {
        // Detectar entorno automáticamente
        if ($this->isProduction()) {
            // Configuración de producción (Namecheap)
            $this->host = $_ENV['DB_HOST'] ?? 'localhost';
            $this->db_name = $_ENV['DB_NAME'] ?? 'tu_usuario_sistema_distribucion';
            $this->username = $_ENV['DB_USER'] ?? 'tu_usuario_db';
            $this->password = $_ENV['DB_PASS'] ?? 'tu_password_seguro';
        } else {
            // Configuración de desarrollo local
            $this->host = 'localhost';
            $this->db_name = 'sistema_distribucion';
            $this->username = 'root';
            $this->password = ''; // Cambiar si tienes password en WAMP
        }
    }

    public function getConnection() {
        $this->conn = null;

        try {
            $this->conn = new PDO(
                "mysql:host=" . $this->host . ";dbname=" . $this->db_name . ";charset=utf8",
                $this->username,
                $this->password,
                [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8"
                ]
            );
        } catch(PDOException $exception) {
            error_log("Error de conexión: " . $exception->getMessage());
            
            // En producción, no mostrar detalles del error
            if ($this->isProduction()) {
                die("Error de conexión a la base de datos. Contacte al administrador.");
            } else {
                die("Error de conexión: " . $exception->getMessage());
            }
        }

        return $this->conn;
    }

    private function isProduction() {
        // Detectar si estamos en producción
        return isset($_SERVER['HTTP_HOST']) && 
               !in_array($_SERVER['HTTP_HOST'], ['localhost', '127.0.0.1', 'localhost:8080']);
    }

    public function getEnvironment() {
        return $this->isProduction() ? 'production' : 'development';
    }
}
?>