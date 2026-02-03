<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, PATCH');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config/database.php';
require_once '../models/Vehiculo.php';

$database = new Database();
$db = $database->getConnection();
$vehiculo = new Vehiculo($db);

$method = $_SERVER['REQUEST_METHOD'];

switch($method) {
    case 'GET':
        if(isset($_GET['id'])) {
            // Obtener un vehículo específico
            $vehiculo->id = $_GET['id'];
            $result = $vehiculo->readOne();
            
            if($result->rowCount() > 0) {
                $row = $result->fetch(PDO::FETCH_ASSOC);
                echo json_encode($row);
            } else {
                echo json_encode(array('message' => 'Vehículo no encontrado'));
            }
        } else {
            // Obtener todos los vehículos con información del chofer
            $result = $vehiculo->readWithChofer();
            $vehiculos_arr = array();
            
            while($row = $result->fetch(PDO::FETCH_ASSOC)) {
                $vehiculo_item = array(
                    'id' => $row['id'],
                    'placa' => $row['placa'],
                    'marca' => $row['marca'],
                    'modelo' => $row['modelo'],
                    'ano' => $row['ano'],
                    'color' => $row['color'],
                    'tipo' => $row['tipo'],
                    'kilometraje' => $row['kilometraje'],
                    'chofer_id' => $row['chofer_id'],
                    'chofer_nombre' => $row['chofer_nombre'],
                    'chofer_apellido' => $row['chofer_apellido'],
                    'fecha_registro' => $row['fecha_registro']
                );
                array_push($vehiculos_arr, $vehiculo_item);
            }
            
            echo json_encode($vehiculos_arr);
        }
        break;
        
    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        
        if(!empty($data->placa) && !empty($data->marca) && !empty($data->modelo) && 
           !empty($data->ano) && !empty($data->color) && !empty($data->tipo) && 
           isset($data->kilometraje) && !empty($data->chofer_id)) {
            
            $vehiculo->placa = $data->placa;
            $vehiculo->marca = $data->marca;
            $vehiculo->modelo = $data->modelo;
            $vehiculo->ano = $data->ano;
            $vehiculo->color = $data->color;
            $vehiculo->tipo = $data->tipo;
            $vehiculo->kilometraje = $data->kilometraje;
            $vehiculo->chofer_id = $data->chofer_id;
            
            // Check if placa already exists
            if($vehiculo->placaExists()) {
                http_response_code(409);
                echo json_encode(array('message' => 'Ya existe un vehículo con esta placa'));
                break;
            }
            
            // Check if chofer is already assigned to another vehicle
            if($vehiculo->choferAssigned()) {
                http_response_code(409);
                echo json_encode(array('message' => 'Este chofer ya tiene un vehículo asignado. Debe desasignar el chofer del vehículo actual primero.'));
                break;
            }
            
            try {
                if($vehiculo->create()) {
                    http_response_code(201);
                    echo json_encode(array('message' => 'Vehículo creado exitosamente'));
                } else {
                    http_response_code(500);
                    echo json_encode(array('message' => 'Error al crear el vehículo'));
                }
            } catch(PDOException $e) {
                // Handle database constraint errors
                if(strpos($e->getMessage(), 'chofer ya tiene un vehículo asignado') !== false) {
                    http_response_code(409);
                    echo json_encode(array('message' => 'Este chofer ya tiene un vehículo asignado. Debe desasignar el chofer del vehículo actual primero.'));
                } else if(strpos($e->getMessage(), 'Duplicate entry') !== false && strpos($e->getMessage(), 'placa') !== false) {
                    http_response_code(409);
                    echo json_encode(array('message' => 'Ya existe un vehículo con esta placa'));
                } else {
                    http_response_code(500);
                    echo json_encode(array('message' => 'Error de base de datos: ' . $e->getMessage()));
                }
            }
        } else {
            http_response_code(400);
            echo json_encode(array('message' => 'Datos incompletos'));
        }
        break;
        
    case 'PUT':
        $data = json_decode(file_get_contents("php://input"));
        
        if(!empty($data->id) && !empty($data->placa) && !empty($data->marca) && 
           !empty($data->modelo) && !empty($data->ano) && !empty($data->color) && 
           !empty($data->tipo) && isset($data->kilometraje) && !empty($data->chofer_id)) {
            
            $vehiculo->id = $data->id;
            $vehiculo->placa = $data->placa;
            $vehiculo->marca = $data->marca;
            $vehiculo->modelo = $data->modelo;
            $vehiculo->ano = $data->ano;
            $vehiculo->color = $data->color;
            $vehiculo->tipo = $data->tipo;
            $vehiculo->kilometraje = $data->kilometraje;
            $vehiculo->chofer_id = $data->chofer_id;
            
            // Check if placa already exists (excluding current vehicle)
            if($vehiculo->placaExists()) {
                http_response_code(409);
                echo json_encode(array('message' => 'Ya existe un vehículo con esta placa'));
                break;
            }
            
            // Check if chofer is already assigned to another vehicle (excluding current vehicle)
            if($vehiculo->choferAssigned()) {
                http_response_code(409);
                echo json_encode(array('message' => 'Este chofer ya tiene un vehículo asignado. Debe desasignar el chofer del vehículo actual primero.'));
                break;
            }
            
            try {
                if($vehiculo->update()) {
                    http_response_code(200);
                    echo json_encode(array('message' => 'Vehículo actualizado exitosamente'));
                } else {
                    http_response_code(500);
                    echo json_encode(array('message' => 'Error al actualizar el vehículo'));
                }
            } catch(PDOException $e) {
                // Handle database constraint errors
                if(strpos($e->getMessage(), 'chofer ya tiene un vehículo asignado') !== false) {
                    http_response_code(409);
                    echo json_encode(array('message' => 'Este chofer ya tiene un vehículo asignado. Debe desasignar el chofer del vehículo actual primero.'));
                } else if(strpos($e->getMessage(), 'Duplicate entry') !== false && strpos($e->getMessage(), 'placa') !== false) {
                    http_response_code(409);
                    echo json_encode(array('message' => 'Ya existe un vehículo con esta placa'));
                } else {
                    http_response_code(500);
                    echo json_encode(array('message' => 'Error de base de datos: ' . $e->getMessage()));
                }
            }
        } else {
            http_response_code(400);
            echo json_encode(array('message' => 'Datos incompletos'));
        }
        break;
        
    case 'DELETE':
        $data = json_decode(file_get_contents("php://input"));
        
        if(!empty($data->id)) {
            $vehiculo->id = $data->id;
            
            if($vehiculo->delete()) {
                echo json_encode(array('message' => 'Vehículo eliminado exitosamente'));
            } else {
                echo json_encode(array('message' => 'Error al eliminar el vehículo'));
            }
        } else {
            echo json_encode(array('message' => 'ID requerido'));
        }
        break;
        
    case 'PATCH':
        // Handle partial updates like unassigning chofer
        $data = json_decode(file_get_contents("php://input"));
        
        if(!empty($data->id) && isset($data->action)) {
            if($data->action === 'unassign_chofer') {
                // Get the unassigned chofer ID
                try {
                    $unassignedQuery = "SELECT id FROM choferes WHERE cedula = 'UNASSIGNED' LIMIT 1";
                    $unassignedStmt = $db->prepare($unassignedQuery);
                    $unassignedStmt->execute();
                    $unassignedChofer = $unassignedStmt->fetch(PDO::FETCH_ASSOC);
                    
                    if (!$unassignedChofer) {
                        http_response_code(500);
                        echo json_encode(array('message' => 'No se encontró el chofer sin asignar en el sistema'));
                        break;
                    }
                    
                    $unassignedId = $unassignedChofer['id'];
                    
                    // Unassign chofer by setting chofer_id to unassigned chofer ID
                    $query = "UPDATE vehiculos SET chofer_id = ? WHERE id = ?";
                    $stmt = $db->prepare($query);
                    $stmt->bindParam(1, $unassignedId);
                    $stmt->bindParam(2, $data->id);
                    
                    if($stmt->execute()) {
                        http_response_code(200);
                        echo json_encode(array('message' => 'Chofer desasignado exitosamente'));
                    } else {
                        http_response_code(500);
                        echo json_encode(array('message' => 'Error al desasignar el chofer'));
                    }
                } catch(PDOException $e) {
                    http_response_code(500);
                    echo json_encode(array('message' => 'Error de base de datos: ' . $e->getMessage()));
                }
            } else {
                http_response_code(400);
                echo json_encode(array('message' => 'Acción no válida'));
            }
        } else {
            http_response_code(400);
            echo json_encode(array('message' => 'ID y acción requeridos'));
        }
        break;
        
    default:
        echo json_encode(array('message' => 'Método no permitido'));
        break;
}
?>