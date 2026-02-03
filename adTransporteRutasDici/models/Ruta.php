<?php
require_once __DIR__ . '/../config/database.php';

class Ruta {
    private $conn;
    private $table_name = "rutas";
    private $facturas_table = "ruta_facturas";
    private $eventos_table = "ruta_eventos";

    public $id;
    public $vehicle_id;
    public $chofer_id;
    public $status;
    public $start_time;
    public $end_time;
    public $linear_distance;
    public $osrm_distance;
    public $manual_start_time;
    public $manual_end_time;
    public $time_edited_by;
    public $time_edited_at;
    public $created_at;
    public $updated_at;

    public function __construct($db) {
        $this->conn = $db;
    }

    // Crear nueva ruta
    public function create() {
        $query = "INSERT INTO " . $this->table_name . " 
                  SET vehicle_id=:vehicle_id, chofer_id=:chofer_id, status=:status, start_time=:start_time";

        $stmt = $this->conn->prepare($query);

        // Sanitizar datos
        $this->vehicle_id = htmlspecialchars(strip_tags($this->vehicle_id));
        $this->chofer_id = htmlspecialchars(strip_tags($this->chofer_id));
        $this->status = htmlspecialchars(strip_tags($this->status));
        $this->start_time = htmlspecialchars(strip_tags($this->start_time));

        // Bind valores
        $stmt->bindParam(":vehicle_id", $this->vehicle_id);
        $stmt->bindParam(":chofer_id", $this->chofer_id);
        $stmt->bindParam(":status", $this->status);
        $stmt->bindParam(":start_time", $this->start_time);

        if($stmt->execute()) {
            $this->id = $this->conn->lastInsertId();
            return true;
        }

        return false;
    }

    // Leer todas las rutas
    public function read() {
        $query = "SELECT r.*, v.placa as vehicle_placa, v.marca as vehicle_marca, v.modelo as vehicle_modelo,
                         CONCAT(c.nombre, ' ', c.apellido) as chofer_nombre, c.cedula as chofer_cedula
                  FROM " . $this->table_name . " r
                  INNER JOIN vehiculos v ON r.vehicle_id = v.id
                  INNER JOIN choferes c ON r.chofer_id = c.id
                  ORDER BY r.created_at DESC";

        $stmt = $this->conn->prepare($query);
        $stmt->execute();

        return $stmt;
    }

    // Leer ruta por ID con facturas y eventos
    public function readOne() {
        // Primero obtener todos los campos de la ruta incluyendo el campo JSON invoices
        $query = "SELECT r.*, v.placa as vehicle_placa, v.marca as vehicle_marca, v.modelo as vehicle_modelo,
                         CONCAT(c.nombre, ' ', c.apellido) as chofer_nombre, c.cedula as chofer_cedula
                  FROM " . $this->table_name . " r
                  INNER JOIN vehiculos v ON r.vehicle_id = v.id
                  INNER JOIN choferes c ON r.chofer_id = c.id
                  WHERE r.id = :id
                  LIMIT 0,1";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":id", $this->id);
        $stmt->execute();

        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        if($row) {
            $this->vehicle_id = $row['vehicle_id'];
            $this->chofer_id = $row['chofer_id'];
            $this->status = $row['status'];
            $this->start_time = $row['start_time'];
            $this->end_time = $row['end_time'];
            $this->linear_distance = $row['linear_distance'];
            $this->osrm_distance = $row['osrm_distance'];
            $this->manual_start_time = $row['manual_start_time'];
            $this->manual_end_time = $row['manual_end_time'];
            $this->time_edited_by = $row['time_edited_by'];
            $this->time_edited_at = $row['time_edited_at'];
            $this->created_at = $row['created_at'];
            $this->updated_at = $row['updated_at'];

            // Obtener facturas - PRIORIZAR campo JSON si existe
            $facturas = [];
            if (isset($row['invoices']) && !empty($row['invoices']) && $row['invoices'] !== 'null') {
                // Usar campo JSON si existe y no es null
                $decoded = json_decode($row['invoices'], true);
                if (is_array($decoded) && count($decoded) > 0) {
                    $facturas = $decoded;
                }
            }
            
            // Si no hay facturas en JSON, intentar tabla separada
            if (empty($facturas)) {
                $facturas = $this->getFacturas();
            }
            
            // Obtener eventos
            $eventos = $this->getEventos();

            return [
                'id' => $this->id,
                'vehicleId' => (int)$this->vehicle_id,
                'choferId' => (int)$this->chofer_id,
                'status' => $this->status,
                'startTime' => (int)$this->start_time,
                'endTime' => $this->end_time ? (int)$this->end_time : null,
                'manualStartTime' => $this->manual_start_time ? (int)$this->manual_start_time : null,
                'manualEndTime' => $this->manual_end_time ? (int)$this->manual_end_time : null,
                'timeEditedBy' => $this->time_edited_by,
                'timeEditedAt' => $this->time_edited_at,
                'linearDistance' => $this->linear_distance ? (float)$this->linear_distance : 0,
                'osrmDistance' => $this->osrm_distance ? (float)$this->osrm_distance : 0,
                'invoices' => $facturas,
                'events' => $eventos,
                'vehicle_info' => [
                    'placa' => $row['vehicle_placa'],
                    'marca' => $row['vehicle_marca'],
                    'modelo' => $row['vehicle_modelo']
                ],
                'chofer_info' => [
                    'nombre' => $row['chofer_nombre'],
                    'cedula' => $row['chofer_cedula']
                ]
            ];
        }

        return false;
    }

    // Actualizar ruta
    public function update() {
        $query = "UPDATE " . $this->table_name . " 
                  SET status=:status, end_time=:end_time, linear_distance=:linear_distance, osrm_distance=:osrm_distance
                  WHERE id=:id";

        $stmt = $this->conn->prepare($query);

        $this->status = htmlspecialchars(strip_tags($this->status));
        $this->end_time = htmlspecialchars(strip_tags($this->end_time));
        $this->linear_distance = htmlspecialchars(strip_tags($this->linear_distance));
        $this->osrm_distance = htmlspecialchars(strip_tags($this->osrm_distance));
        $this->id = htmlspecialchars(strip_tags($this->id));

        $stmt->bindParam(":status", $this->status);
        $stmt->bindParam(":end_time", $this->end_time);
        $stmt->bindParam(":linear_distance", $this->linear_distance);
        $stmt->bindParam(":osrm_distance", $this->osrm_distance);
        $stmt->bindParam(":id", $this->id);

        if($stmt->execute()) {
            return true;
        }

        return false;
    }

    // Actualizar tiempos manualmente
    public function updateManualTimes($manual_start_time, $manual_end_time, $edited_by) {
        error_log("=== RUTA MODEL UPDATE MANUAL TIMES ===");
        error_log("ID: {$this->id}");
        error_log("Manual start time: {$manual_start_time}");
        error_log("Manual end time: {$manual_end_time}");
        error_log("Edited by: {$edited_by}");
        
        try {
            $query = "UPDATE " . $this->table_name . " 
                      SET manual_start_time=:manual_start_time, 
                          manual_end_time=:manual_end_time, 
                          time_edited_by=:time_edited_by, 
                          time_edited_at=NOW()
                      WHERE id=:id";

            error_log("Query: {$query}");
            
            $stmt = $this->conn->prepare($query);
            
            if (!$stmt) {
                error_log("Failed to prepare statement: " . print_r($this->conn->errorInfo(), true));
                return false;
            }

            // Validate and sanitize inputs
            $manual_start_time = filter_var($manual_start_time, FILTER_VALIDATE_INT);
            $manual_end_time = filter_var($manual_end_time, FILTER_VALIDATE_INT);
            $edited_by = htmlspecialchars(strip_tags($edited_by));
            $id = filter_var($this->id, FILTER_VALIDATE_INT);
            
            if ($manual_start_time === false || $manual_end_time === false || $id === false) {
                error_log("Invalid input data: start_time={$manual_start_time}, end_time={$manual_end_time}, id={$id}");
                return false;
            }

            $stmt->bindParam(":manual_start_time", $manual_start_time, PDO::PARAM_INT);
            $stmt->bindParam(":manual_end_time", $manual_end_time, PDO::PARAM_INT);
            $stmt->bindParam(":time_edited_by", $edited_by, PDO::PARAM_STR);
            $stmt->bindParam(":id", $id, PDO::PARAM_INT);

            $result = $stmt->execute();
            
            if (!$result) {
                error_log("Failed to execute statement: " . print_r($stmt->errorInfo(), true));
            } else {
                error_log("Statement executed successfully. Affected rows: " . $stmt->rowCount());
            }
            
            error_log("=== RUTA MODEL UPDATE MANUAL TIMES END ===");
            
            return $result;
            
        } catch (Exception $e) {
            error_log("Exception in updateManualTimes: " . $e->getMessage());
            error_log("Exception trace: " . $e->getTraceAsString());
            return false;
        }
    }

    // Eliminar ruta
    public function delete() {
        $query = "DELETE FROM " . $this->table_name . " WHERE id = :id";

        $stmt = $this->conn->prepare($query);

        $this->id = htmlspecialchars(strip_tags($this->id));

        $stmt->bindParam(":id", $this->id);

        if($stmt->execute()) {
            return true;
        }

        return false;
    }

    // Agregar factura a la ruta
    public function addFactura($invoice_id, $number, $location, $amount) {
        $query = "INSERT INTO " . $this->facturas_table . " 
                  SET ruta_id=:ruta_id, invoice_id=:invoice_id, number=:number, location=:location, amount=:amount";

        $stmt = $this->conn->prepare($query);

        $stmt->bindParam(":ruta_id", $this->id);
        $stmt->bindParam(":invoice_id", $invoice_id);
        $stmt->bindParam(":number", $number);
        $stmt->bindParam(":location", $location);
        $stmt->bindParam(":amount", $amount);

        return $stmt->execute();
    }

    // Actualizar estado de factura
    public function updateFacturaStatus($factura_id, $status, $delivery_time = null) {
        $query = "UPDATE " . $this->facturas_table . " 
                  SET status=:status, delivery_time=:delivery_time
                  WHERE id=:factura_id AND ruta_id=:ruta_id";

        $stmt = $this->conn->prepare($query);

        $stmt->bindParam(":status", $status);
        $stmt->bindParam(":delivery_time", $delivery_time);
        $stmt->bindParam(":factura_id", $factura_id);
        $stmt->bindParam(":ruta_id", $this->id);

        return $stmt->execute();
    }

    // Agregar evento a la ruta
    public function addEvento($type, $description, $coords_lat = null, $coords_lng = null, $timestamp = null) {
        if ($timestamp === null) {
            $timestamp = time() * 1000; // JavaScript timestamp
        }

        $query = "INSERT INTO " . $this->eventos_table . " 
                  SET ruta_id=:ruta_id, type=:type, description=:description, 
                      coords_lat=:coords_lat, coords_lng=:coords_lng, timestamp=:timestamp";

        $stmt = $this->conn->prepare($query);

        $stmt->bindParam(":ruta_id", $this->id);
        $stmt->bindParam(":type", $type);
        $stmt->bindParam(":description", $description);
        $stmt->bindParam(":coords_lat", $coords_lat);
        $stmt->bindParam(":coords_lng", $coords_lng);
        $stmt->bindParam(":timestamp", $timestamp);

        return $stmt->execute();
    }

    // Obtener facturas de la ruta
    private function getFacturas() {
        $query = "SELECT * FROM " . $this->facturas_table . " WHERE ruta_id = :ruta_id ORDER BY created_at";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":ruta_id", $this->id);
        $stmt->execute();

        $facturas = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $facturas[] = [
                'id' => (int)$row['id'],
                'invoiceId' => $row['invoice_id'],
                'number' => $row['number'],
                'location' => $row['location'],
                'amount' => (float)$row['amount'],
                'status' => $row['status'],
                'deliveryTime' => $row['delivery_time'] ? (int)$row['delivery_time'] : null
            ];
        }

        return $facturas;
    }

    // Obtener eventos de la ruta
    private function getEventos() {
        $query = "SELECT * FROM " . $this->eventos_table . " WHERE ruta_id = :ruta_id ORDER BY timestamp";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":ruta_id", $this->id);
        $stmt->execute();

        $eventos = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $evento = [
                'id' => (int)$row['id'],
                'type' => $row['type'],
                'description' => $row['description'],
                'timestamp' => (int)$row['timestamp']
            ];

            if ($row['coords_lat'] && $row['coords_lng']) {
                $evento['coords'] = [
                    'lat' => (float)$row['coords_lat'],
                    'lng' => (float)$row['coords_lng']
                ];
            }

            $eventos[] = $evento;
        }

        return $eventos;
    }

    // Obtener rutas activas
    public function getActiveRoutes() {
        $query = "SELECT r.*, v.placa as vehicle_placa, v.marca as vehicle_marca, v.modelo as vehicle_modelo,
                         CONCAT(c.nombre, ' ', c.apellido) as chofer_nombre, c.cedula as chofer_cedula,
                         COUNT(rf.id) as total_facturas,
                         COUNT(CASE WHEN rf.status = 'delivered' THEN 1 END) as facturas_entregadas
                  FROM " . $this->table_name . " r
                  INNER JOIN vehiculos v ON r.vehicle_id = v.id
                  INNER JOIN choferes c ON r.chofer_id = c.id
                  LEFT JOIN " . $this->facturas_table . " rf ON r.id = rf.ruta_id
                  WHERE r.status = 'active'
                  GROUP BY r.id
                  ORDER BY r.created_at DESC";

        $stmt = $this->conn->prepare($query);
        $stmt->execute();

        $rutas = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            // Obtener facturas y eventos para cada ruta
            $this->id = $row['id'];
            $facturas = $this->getFacturas();
            $eventos = $this->getEventos();

            $rutas[] = [
                'id' => (int)$row['id'],
                'vehicleId' => (int)$row['vehicle_id'],
                'choferId' => (int)$row['chofer_id'],
                'status' => $row['status'],
                'startTime' => (int)$row['start_time'],
                'endTime' => $row['end_time'] ? (int)$row['end_time'] : null,
                'linearDistance' => isset($row['linear_distance']) ? (float)$row['linear_distance'] : 0,
                'osrmDistance' => isset($row['osrm_distance']) ? (float)$row['osrm_distance'] : 0,
                'invoices' => $facturas,
                'events' => $eventos
            ];
        }

        return $rutas;
    }

    // Obtener todas las rutas con formato JavaScript
    public function getAllFormatted() {
        $stmt = $this->read();
        $rutas = [];

        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            // Obtener facturas - PRIORIZAR campo JSON si existe
            $this->id = $row['id'];
            $facturas = [];
            
            // Primero intentar obtener del campo JSON
            $jsonQuery = "SELECT invoices FROM " . $this->table_name . " WHERE id = :id";
            $jsonStmt = $this->conn->prepare($jsonQuery);
            $jsonStmt->bindParam(":id", $this->id);
            $jsonStmt->execute();
            $jsonRow = $jsonStmt->fetch(PDO::FETCH_ASSOC);
            
            if ($jsonRow && isset($jsonRow['invoices']) && !empty($jsonRow['invoices'])) {
                // Usar campo JSON si existe
                $facturas = json_decode($jsonRow['invoices'], true);
                if (!is_array($facturas)) {
                    $facturas = [];
                }
            } else {
                // Fallback a tabla separada
                $facturas = $this->getFacturas();
            }
            
            $eventos = $this->getEventos();

            $rutas[] = [
                'id' => (int)$row['id'],
                'vehicleId' => (int)$row['vehicle_id'],
                'choferId' => (int)$row['chofer_id'],
                'status' => $row['status'],
                'startTime' => (int)$row['start_time'],
                'endTime' => $row['end_time'] ? (int)$row['end_time'] : null,
                'manualStartTime' => isset($row['manual_start_time']) && $row['manual_start_time'] ? (int)$row['manual_start_time'] : null,
                'manualEndTime' => isset($row['manual_end_time']) && $row['manual_end_time'] ? (int)$row['manual_end_time'] : null,
                'timeEditedBy' => isset($row['time_edited_by']) ? $row['time_edited_by'] : null,
                'timeEditedAt' => isset($row['time_edited_at']) ? $row['time_edited_at'] : null,
                'linearDistance' => isset($row['linear_distance']) ? (float)$row['linear_distance'] : 0,
                'osrmDistance' => isset($row['osrm_distance']) ? (float)$row['osrm_distance'] : 0,
                'invoices' => $facturas,
                'events' => $eventos
            ];
        }

        return $rutas;
    }
}
?>