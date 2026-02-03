<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE");
header("Access-Control-Max-Age: 3600");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

require_once '../config/database.php';

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];

switch($method) {
    case 'GET':
        // Get all return trips
        try {
            $query = "SELECT * FROM return_trips ORDER BY created_at DESC";
            $stmt = $db->prepare($query);
            $stmt->execute();
            
            $return_trips = array();
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $return_trip = array(
                    'id' => (int)$row['id'],
                    'originalRouteId' => (int)$row['original_route_id'],
                    'startLocation' => $row['start_location'],
                    'endLocation' => $row['end_location'],
                    'startCoords' => json_decode($row['start_coords'], true),
                    'endCoords' => json_decode($row['end_coords'], true),
                    'intermediateLocations' => json_decode($row['intermediate_locations'], true) ?: [],
                    'invoices' => json_decode($row['invoices'], true) ?: [],
                    'status' => $row['status'],
                    'createdAt' => $row['created_at'],
                    'startTime' => $row['start_time'],
                    'endTime' => $row['end_time'],
                    'linearDistance' => $row['linear_distance'] ? (float)$row['linear_distance'] : null,
                    'osrmDistance' => $row['osrm_distance'] ? (float)$row['osrm_distance'] : null
                );
                $return_trips[] = $return_trip;
            }
            
            http_response_code(200);
            echo json_encode($return_trips);
        } catch(Exception $e) {
            http_response_code(500);
            echo json_encode(array("message" => "Error al obtener viajes de regreso: " . $e->getMessage()));
        }
        break;

    case 'POST':
        // Create new return trip
        $data = json_decode(file_get_contents("php://input"));

        if(!empty($data->originalRouteId) && !empty($data->startLocation) && !empty($data->endLocation)) {
            try {
                $query = "INSERT INTO return_trips 
                         (original_route_id, start_location, end_location, start_coords, end_coords, 
                          intermediate_locations, invoices, status, created_at, start_time) 
                         VALUES 
                         (:original_route_id, :start_location, :end_location, :start_coords, :end_coords, 
                          :intermediate_locations, :invoices, :status, :created_at, :start_time)";
                
                $stmt = $db->prepare($query);
                
                $created_at = date('Y-m-d H:i:s');
                $start_time = isset($data->startTime) ? date('Y-m-d H:i:s', $data->startTime / 1000) : $created_at;
                
                $stmt->bindParam(':original_route_id', $data->originalRouteId);
                $stmt->bindParam(':start_location', $data->startLocation);
                $stmt->bindParam(':end_location', $data->endLocation);
                $stmt->bindParam(':start_coords', json_encode($data->startCoords));
                $stmt->bindParam(':end_coords', json_encode($data->endCoords));
                $stmt->bindParam(':intermediate_locations', json_encode($data->intermediateLocations ?: []));
                $stmt->bindParam(':invoices', json_encode($data->invoices ?: []));
                $stmt->bindParam(':status', $data->status);
                $stmt->bindParam(':created_at', $created_at);
                $stmt->bindParam(':start_time', $start_time);
                
                if($stmt->execute()) {
                    $return_trip_id = $db->lastInsertId();
                    
                    http_response_code(201);
                    echo json_encode(array(
                        "message" => "Viaje de regreso creado exitosamente.",
                        "id" => (int)$return_trip_id
                    ));
                } else {
                    http_response_code(503);
                    echo json_encode(array("message" => "No se pudo crear el viaje de regreso."));
                }
            } catch(Exception $e) {
                http_response_code(500);
                echo json_encode(array("message" => "Error al crear viaje de regreso: " . $e->getMessage()));
            }
        } else {
            http_response_code(400);
            echo json_encode(array("message" => "Datos incompletos. Se requieren originalRouteId, startLocation y endLocation."));
        }
        break;

    case 'PUT':
        // Update return trip
        $data = json_decode(file_get_contents("php://input"));

        if(!empty($data->id)) {
            try {
                if(isset($data->action)) {
                    switch($data->action) {
                        case 'deliver_invoice':
                            // Update specific invoice status
                            $query = "SELECT invoices FROM return_trips WHERE id = :id";
                            $stmt = $db->prepare($query);
                            $stmt->bindParam(':id', $data->returnTripId);
                            $stmt->execute();
                            
                            if($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                                $invoices = json_decode($row['invoices'], true) ?: [];
                                
                                // Update the specific invoice
                                foreach($invoices as &$invoice) {
                                    if($invoice['id'] == $data->invoiceId) {
                                        $invoice['status'] = 'delivered';
                                        $invoice['deliveryTime'] = $data->deliveryTime;
                                        break;
                                    }
                                }
                                
                                // Update the database
                                $update_query = "UPDATE return_trips SET invoices = :invoices WHERE id = :id";
                                $update_stmt = $db->prepare($update_query);
                                $update_stmt->bindParam(':invoices', json_encode($invoices));
                                $update_stmt->bindParam(':id', $data->returnTripId);
                                
                                if($update_stmt->execute()) {
                                    http_response_code(200);
                                    echo json_encode(array("message" => "Factura entregada exitosamente."));
                                } else {
                                    http_response_code(503);
                                    echo json_encode(array("message" => "No se pudo actualizar la factura."));
                                }
                            } else {
                                http_response_code(404);
                                echo json_encode(array("message" => "Viaje de regreso no encontrado."));
                            }
                            break;
                            
                        case 'complete':
                            // Complete return trip
                            $end_time = date('Y-m-d H:i:s', $data->endTime / 1000);
                            
                            $query = "UPDATE return_trips SET 
                                     status = 'completed', 
                                     end_time = :end_time 
                                     WHERE id = :id";
                            
                            $stmt = $db->prepare($query);
                            $stmt->bindParam(':end_time', $end_time);
                            $stmt->bindParam(':id', $data->id);
                            
                            if($stmt->execute()) {
                                http_response_code(200);
                                echo json_encode(array("message" => "Viaje de regreso completado exitosamente."));
                            } else {
                                http_response_code(503);
                                echo json_encode(array("message" => "No se pudo completar el viaje de regreso."));
                            }
                            break;
                            
                        default:
                            http_response_code(400);
                            echo json_encode(array("message" => "Acción no válida."));
                    }
                } else {
                    // General update
                    $fields = [];
                    $params = [':id' => $data->id];
                    
                    if(isset($data->status)) {
                        $fields[] = "status = :status";
                        $params[':status'] = $data->status;
                    }
                    
                    if(isset($data->invoices)) {
                        $fields[] = "invoices = :invoices";
                        $params[':invoices'] = json_encode($data->invoices);
                    }
                    
                    if(isset($data->linearDistance)) {
                        $fields[] = "linear_distance = :linear_distance";
                        $params[':linear_distance'] = $data->linearDistance;
                    }
                    
                    if(isset($data->osrmDistance)) {
                        $fields[] = "osrm_distance = :osrm_distance";
                        $params[':osrm_distance'] = $data->osrmDistance;
                    }
                    
                    if(!empty($fields)) {
                        $query = "UPDATE return_trips SET " . implode(', ', $fields) . " WHERE id = :id";
                        $stmt = $db->prepare($query);
                        
                        foreach($params as $key => $value) {
                            $stmt->bindValue($key, $value);
                        }
                        
                        if($stmt->execute()) {
                            http_response_code(200);
                            echo json_encode(array("message" => "Viaje de regreso actualizado exitosamente."));
                        } else {
                            http_response_code(503);
                            echo json_encode(array("message" => "No se pudo actualizar el viaje de regreso."));
                        }
                    } else {
                        http_response_code(400);
                        echo json_encode(array("message" => "No hay campos para actualizar."));
                    }
                }
            } catch(Exception $e) {
                http_response_code(500);
                echo json_encode(array("message" => "Error al actualizar viaje de regreso: " . $e->getMessage()));
            }
        } else {
            http_response_code(400);
            echo json_encode(array("message" => "ID del viaje de regreso requerido."));
        }
        break;

    case 'DELETE':
        // Delete/discard return trip
        $data = json_decode(file_get_contents("php://input"));

        if(!empty($data->id)) {
            try {
                $query = "DELETE FROM return_trips WHERE id = :id";
                $stmt = $db->prepare($query);
                $stmt->bindParam(':id', $data->id);
                
                if($stmt->execute()) {
                    http_response_code(200);
                    echo json_encode(array("message" => "Viaje de regreso eliminado exitosamente."));
                } else {
                    http_response_code(503);
                    echo json_encode(array("message" => "No se pudo eliminar el viaje de regreso."));
                }
            } catch(Exception $e) {
                http_response_code(500);
                echo json_encode(array("message" => "Error al eliminar viaje de regreso: " . $e->getMessage()));
            }
        } else {
            http_response_code(400);
            echo json_encode(array("message" => "ID del viaje de regreso requerido."));
        }
        break;

    default:
        http_response_code(405);
        echo json_encode(array("message" => "Método no permitido."));
        break;
}
?>