<?php
class Chofer {
    private $conn;
    private $table_name = "choferes";
    
    public $id;
    public $nombre;
    public $apellido;
    public $cedula;
    public $fecha_registro;
    
    public function __construct($db) {
        $this->conn = $db;
    }
    
    // Crear chofer
    public function create() {
        $query = "INSERT INTO " . $this->table_name . " 
                  SET nombre=:nombre, apellido=:apellido, cedula=:cedula";
        
        $stmt = $this->conn->prepare($query);
        
        // Limpiar datos
        $this->nombre = htmlspecialchars(strip_tags($this->nombre));
        $this->apellido = htmlspecialchars(strip_tags($this->apellido));
        $this->cedula = htmlspecialchars(strip_tags($this->cedula));
        
        // Bind valores
        $stmt->bindParam(":nombre", $this->nombre);
        $stmt->bindParam(":apellido", $this->apellido);
        $stmt->bindParam(":cedula", $this->cedula);
        
        if($stmt->execute()) {
            $this->id = $this->conn->lastInsertId();
            
            // Crear usuario conductor automáticamente
            $this->createConductorUser();
            
            return true;
        }
        
        return false;
    }
    
    // Crear usuario conductor para login
    private function createConductorUser() {
        // Username = cédula
        $username = $this->cedula;
        
        // Password = últimos 4 dígitos de la cédula
        $last4 = substr($username, -4);
        $password_hash = password_hash($last4, PASSWORD_DEFAULT);
        
        $query = "INSERT INTO conductor_users (chofer_id, username, password) 
                  VALUES (:chofer_id, :username, :password)
                  ON DUPLICATE KEY UPDATE password = :password2";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":chofer_id", $this->id);
        $stmt->bindParam(":username", $username);
        $stmt->bindParam(":password", $password_hash);
        $stmt->bindParam(":password2", $password_hash);
        
        return $stmt->execute();
    }
    
    // Actualizar usuario conductor cuando cambia la cédula
    private function updateConductorUser($old_cedula) {
        // Nuevo username = nueva cédula
        $new_username = $this->cedula;
        
        // Nueva password = últimos 4 dígitos de la nueva cédula
        $last4 = substr($new_username, -4);
        $password_hash = password_hash($last4, PASSWORD_DEFAULT);
        
        // Actualizar usando el username antiguo
        $query = "UPDATE conductor_users 
                  SET username = :new_username, password = :password 
                  WHERE username = :old_username";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":new_username", $new_username);
        $stmt->bindParam(":password", $password_hash);
        $stmt->bindParam(":old_username", $old_cedula);
        
        return $stmt->execute();
    }
    
    // Leer todos los choferes
    public function read() {
        $query = "SELECT id, nombre, apellido, cedula, fecha_registro 
                  FROM " . $this->table_name . " 
                  ORDER BY fecha_registro DESC";
        
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        
        return $stmt;
    }
    
    // Leer un chofer específico
    public function readOne() {
        $query = "SELECT id, nombre, apellido, cedula, fecha_registro 
                  FROM " . $this->table_name . " 
                  WHERE id = ? LIMIT 0,1";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $this->id);
        $stmt->execute();
        
        return $stmt;
    }
    
    // Actualizar chofer
    public function update() {
        // Primero obtener la cédula anterior para detectar cambios
        $query_old = "SELECT cedula FROM " . $this->table_name . " WHERE id = :id";
        $stmt_old = $this->conn->prepare($query_old);
        $stmt_old->bindParam(':id', $this->id);
        $stmt_old->execute();
        $old_data = $stmt_old->fetch(PDO::FETCH_ASSOC);
        $old_cedula = $old_data ? $old_data['cedula'] : null;
        
        // Actualizar chofer
        $query = "UPDATE " . $this->table_name . " 
                  SET nombre = :nombre, apellido = :apellido, cedula = :cedula 
                  WHERE id = :id";
        
        $stmt = $this->conn->prepare($query);
        
        // Limpiar datos
        $this->nombre = htmlspecialchars(strip_tags($this->nombre));
        $this->apellido = htmlspecialchars(strip_tags($this->apellido));
        $this->cedula = htmlspecialchars(strip_tags($this->cedula));
        $this->id = htmlspecialchars(strip_tags($this->id));
        
        // Bind valores
        $stmt->bindParam(':nombre', $this->nombre);
        $stmt->bindParam(':apellido', $this->apellido);
        $stmt->bindParam(':cedula', $this->cedula);
        $stmt->bindParam(':id', $this->id);
        
        if($stmt->execute()) {
            // Si cambió la cédula, actualizar usuario conductor
            if ($old_cedula && $old_cedula !== $this->cedula) {
                $this->updateConductorUser($old_cedula);
            }
            
            return true;
        }
        
        return false;
    }
    
    // Eliminar chofer
    public function delete() {
        // Verificar si el chofer está asignado a algún vehículo
        $check_query = "SELECT COUNT(*) as count FROM vehiculos WHERE chofer_id = ?";
        $check_stmt = $this->conn->prepare($check_query);
        $check_stmt->bindParam(1, $this->id);
        $check_stmt->execute();
        $row = $check_stmt->fetch(PDO::FETCH_ASSOC);
        
        if($row['count'] > 0) {
            return false; // No se puede eliminar porque está asignado a vehículos
        }
        
        // Eliminar usuario conductor usando chofer_id
        $delete_user_query = "DELETE FROM conductor_users WHERE chofer_id = ?";
        $delete_user_stmt = $this->conn->prepare($delete_user_query);
        $delete_user_stmt->bindParam(1, $this->id);
        $delete_user_stmt->execute();
        
        // Eliminar chofer
        $query = "DELETE FROM " . $this->table_name . " WHERE id = ?";
        
        $stmt = $this->conn->prepare($query);
        $this->id = htmlspecialchars(strip_tags($this->id));
        $stmt->bindParam(1, $this->id);
        
        if($stmt->execute()) {
            return true;
        }
        
        return false;
    }
    
    // Verificar si la cédula ya existe
    public function cedulaExists() {
        $query = "SELECT id FROM " . $this->table_name . " WHERE cedula = ? AND id != ?";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $this->cedula);
        $stmt->bindParam(2, $this->id);
        $stmt->execute();
        
        if($stmt->rowCount() > 0) {
            return true;
        }
        
        return false;
    }
}
?>