<?php
class Vehiculo {
    private $conn;
    private $table_name = "vehiculos";
    
    public $id;
    public $placa;
    public $marca;
    public $modelo;
    public $ano;
    public $color;
    public $tipo;
    public $kilometraje;
    public $chofer_id;
    public $fecha_registro;
    
    public function __construct($db) {
        $this->conn = $db;
    }
    
    // Crear vehículo
    public function create() {
        $query = "INSERT INTO " . $this->table_name . " 
                  SET placa=:placa, marca=:marca, modelo=:modelo, ano=:ano, 
                      color=:color, tipo=:tipo, kilometraje=:kilometraje, chofer_id=:chofer_id";
        
        $stmt = $this->conn->prepare($query);
        
        // Limpiar datos
        $this->placa = htmlspecialchars(strip_tags($this->placa));
        $this->marca = htmlspecialchars(strip_tags($this->marca));
        $this->modelo = htmlspecialchars(strip_tags($this->modelo));
        $this->ano = htmlspecialchars(strip_tags($this->ano));
        $this->color = htmlspecialchars(strip_tags($this->color));
        $this->tipo = htmlspecialchars(strip_tags($this->tipo));
        $this->kilometraje = htmlspecialchars(strip_tags($this->kilometraje));
        $this->chofer_id = htmlspecialchars(strip_tags($this->chofer_id));
        
        // Bind valores
        $stmt->bindParam(":placa", $this->placa);
        $stmt->bindParam(":marca", $this->marca);
        $stmt->bindParam(":modelo", $this->modelo);
        $stmt->bindParam(":ano", $this->ano);
        $stmt->bindParam(":color", $this->color);
        $stmt->bindParam(":tipo", $this->tipo);
        $stmt->bindParam(":kilometraje", $this->kilometraje);
        $stmt->bindParam(":chofer_id", $this->chofer_id);
        
        if($stmt->execute()) {
            return true;
        }
        
        return false;
    }
    
    // Leer todos los vehículos
    public function read() {
        $query = "SELECT id, placa, marca, modelo, ano, color, tipo, kilometraje, chofer_id, fecha_registro 
                  FROM " . $this->table_name . " 
                  ORDER BY fecha_registro DESC";
        
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        
        return $stmt;
    }
    
    // Leer vehículos con información del chofer
    public function readWithChofer() {
        $query = "SELECT v.id, v.placa, v.marca, v.modelo, v.ano, v.color, v.tipo, 
                         v.kilometraje, v.chofer_id, v.fecha_registro,
                         c.nombre as chofer_nombre, c.apellido as chofer_apellido
                  FROM " . $this->table_name . " v
                  LEFT JOIN choferes c ON v.chofer_id = c.id
                  ORDER BY v.fecha_registro DESC";
        
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        
        return $stmt;
    }
    
    // Leer un vehículo específico
    public function readOne() {
        $query = "SELECT v.id, v.placa, v.marca, v.modelo, v.ano, v.color, v.tipo, 
                         v.kilometraje, v.chofer_id, v.fecha_registro,
                         c.nombre as chofer_nombre, c.apellido as chofer_apellido
                  FROM " . $this->table_name . " v
                  LEFT JOIN choferes c ON v.chofer_id = c.id
                  WHERE v.id = ? LIMIT 0,1";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $this->id);
        $stmt->execute();
        
        return $stmt;
    }
    
    // Actualizar vehículo
    public function update() {
        $query = "UPDATE " . $this->table_name . " 
                  SET placa = :placa, marca = :marca, modelo = :modelo, ano = :ano,
                      color = :color, tipo = :tipo, kilometraje = :kilometraje, chofer_id = :chofer_id
                  WHERE id = :id";
        
        $stmt = $this->conn->prepare($query);
        
        // Limpiar datos
        $this->placa = htmlspecialchars(strip_tags($this->placa));
        $this->marca = htmlspecialchars(strip_tags($this->marca));
        $this->modelo = htmlspecialchars(strip_tags($this->modelo));
        $this->ano = htmlspecialchars(strip_tags($this->ano));
        $this->color = htmlspecialchars(strip_tags($this->color));
        $this->tipo = htmlspecialchars(strip_tags($this->tipo));
        $this->kilometraje = htmlspecialchars(strip_tags($this->kilometraje));
        $this->chofer_id = htmlspecialchars(strip_tags($this->chofer_id));
        $this->id = htmlspecialchars(strip_tags($this->id));
        
        // Bind valores
        $stmt->bindParam(':placa', $this->placa);
        $stmt->bindParam(':marca', $this->marca);
        $stmt->bindParam(':modelo', $this->modelo);
        $stmt->bindParam(':ano', $this->ano);
        $stmt->bindParam(':color', $this->color);
        $stmt->bindParam(':tipo', $this->tipo);
        $stmt->bindParam(':kilometraje', $this->kilometraje);
        $stmt->bindParam(':chofer_id', $this->chofer_id);
        $stmt->bindParam(':id', $this->id);
        
        if($stmt->execute()) {
            return true;
        }
        
        return false;
    }
    
    // Eliminar vehículo
    public function delete() {
        $query = "DELETE FROM " . $this->table_name . " WHERE id = ?";
        
        $stmt = $this->conn->prepare($query);
        $this->id = htmlspecialchars(strip_tags($this->id));
        $stmt->bindParam(1, $this->id);
        
        if($stmt->execute()) {
            return true;
        }
        
        return false;
    }
    
    // Verificar si la placa ya existe
    public function placaExists() {
        $query = "SELECT id FROM " . $this->table_name . " WHERE placa = ?";
        $params = array($this->placa);
        
        // If updating (id is set), exclude current vehicle
        if (!empty($this->id)) {
            $query .= " AND id != ?";
            $params[] = $this->id;
        }
        
        $stmt = $this->conn->prepare($query);
        $stmt->execute($params);
        
        return $stmt->rowCount() > 0;
    }
    
    // Verificar si el chofer ya está asignado a otro vehículo
    public function choferAssigned() {
        // Get unassigned chofer ID
        $unassignedQuery = "SELECT id FROM choferes WHERE cedula = 'UNASSIGNED' LIMIT 1";
        $unassignedStmt = $this->conn->prepare($unassignedQuery);
        $unassignedStmt->execute();
        $unassignedChofer = $unassignedStmt->fetch(PDO::FETCH_ASSOC);
        
        // If it's the unassigned chofer, allow multiple assignments
        if ($unassignedChofer && $this->chofer_id == $unassignedChofer['id']) {
            return false;
        }
        
        $query = "SELECT id FROM " . $this->table_name . " WHERE chofer_id = ?";
        $params = array($this->chofer_id);
        
        // If updating (id is set), exclude current vehicle
        if (!empty($this->id)) {
            $query .= " AND id != ?";
            $params[] = $this->id;
        }
        
        $stmt = $this->conn->prepare($query);
        $stmt->execute($params);
        
        return $stmt->rowCount() > 0;
    }
}
?>