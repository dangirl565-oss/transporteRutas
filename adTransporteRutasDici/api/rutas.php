<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE");
header("Access-Control-Max-Age: 3600");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

require_once '../config/database.php';
require_once '../models/Ruta.php';

$database = new Database();
$db = $database->getConnection();

$ruta = new Ruta($db);

$method = $_SERVER['REQUEST_METHOD'];

switch($method) {
    case 'GET':
        if(isset($_GET['id'])) {
            // Obtener ruta específica
            $ruta->id = $_GET['id'];
            $result = $ruta->readOne();
            
            if($result) {
                http_response_code(200);
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(array("message" => "Ruta no encontrada."));
            }
        } else if(isset($_GET['active'])) {
            // Obtener solo rutas activas
            $result = $ruta->getActiveRoutes();
            http_response_code(200);
            echo json_encode($result);
        } else {
            // Obtener todas las rutas
            $result = $ruta->getAllFormatted();
            http_response_code(200);
            echo json_encode($result);
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"));

        if(!empty($data->vehicleId) && !empty($data->choferId) && !empty($data->startTime)) {
            $ruta->vehicle_id = $data->vehicleId;
            $ruta->chofer_id = $data->choferId;
            $ruta->status = isset($data->status) ? $data->status : 'active';
            $ruta->start_time = $data->startTime;

            if($ruta->create()) {
                // Preparar facturas para guardar en JSON
                $invoices_array = [];
                
                // Agregar facturas si existen
                if(isset($data->invoices) && is_array($data->invoices)) {
                    foreach($data->invoices as $invoice) {
                        // Agregar a tabla separada (compatibilidad)
                        $ruta->addFactura(
                            $invoice->id,
                            $invoice->number,
                            $invoice->location,
                            $invoice->amount
                        );
                        
                        // Agregar al array JSON
                        $invoices_array[] = [
                            'id' => $invoice->id,
                            'invoiceNumber' => $invoice->number,
                            'location' => $invoice->location,
                            'amount' => (float)$invoice->amount,
                            'status' => 'pending'
                        ];
                    }
                    
                    // Guardar facturas en campo JSON
                    $invoices_json = json_encode($invoices_array);
                    $update_query = "UPDATE rutas SET invoices = :invoices WHERE id = :id";
                    $update_stmt = $db->prepare($update_query);
                    $update_stmt->bindParam(':invoices', $invoices_json);
                    $update_stmt->bindParam(':id', $ruta->id);
                    $update_stmt->execute();
                }
                
                // Guardar includes_base si existe
                if(isset($data->includesBase)) {
                    $includes_base = $data->includesBase ? 1 : 0;
                    $update_base_query = "UPDATE rutas SET includes_base = :includes_base WHERE id = :id";
                    $update_base_stmt = $db->prepare($update_base_query);
                    $update_base_stmt->bindParam(':includes_base', $includes_base);
                    $update_base_stmt->bindParam(':id', $ruta->id);
                    $update_base_stmt->execute();
                }

                // Agregar eventos si existen
                if(isset($data->events) && is_array($data->events)) {
                    foreach($data->events as $event) {
                        $coords_lat = isset($event->coords->lat) ? $event->coords->lat : null;
                        $coords_lng = isset($event->coords->lng) ? $event->coords->lng : null;
                        
                        $ruta->addEvento(
                            $event->type,
                            $event->description,
                            $coords_lat,
                            $coords_lng,
                            $event->timestamp
                        );
                    }
                }

                http_response_code(201);
                echo json_encode(array("message" => "Ruta creada exitosamente.", "id" => $ruta->id));
            } else {
                http_response_code(503);
                echo json_encode(array("message" => "No se pudo crear la ruta."));
            }
        } else {
            http_response_code(400);
            echo json_encode(array("message" => "Datos incompletos."));
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"));

        if(!empty($data->id)) {
            $ruta->id = $data->id;

            // Actualizar ruta básica
            if(isset($data->status)) {
                $ruta->status = $data->status;
                $ruta->end_time = isset($data->endTime) ? $data->endTime : null;
                
                if(!$ruta->update()) {
                    http_response_code(503);
                    echo json_encode(array("message" => "No se pudo actualizar la ruta."));
                    exit;
                }
            }

            // Actualizar facturas si se proporcionan
            if(isset($data->invoices) && is_array($data->invoices)) {
                foreach($data->invoices as $invoice) {
                    if(isset($invoice->status) && $invoice->status === 'delivered') {
                        $delivery_time = isset($invoice->deliveryTime) ? $invoice->deliveryTime : time() * 1000;
                        $ruta->updateFacturaStatus($invoice->id, 'delivered', $delivery_time);
                    }
                }
            }

            // Agregar nuevos eventos si se proporcionan
            if(isset($data->newEvents) && is_array($data->newEvents)) {
                foreach($data->newEvents as $event) {
                    $coords_lat = isset($event->coords->lat) ? $event->coords->lat : null;
                    $coords_lng = isset($event->coords->lng) ? $event->coords->lng : null;
                    
                    $ruta->addEvento(
                        $event->type,
                        $event->description,
                        $coords_lat,
                        $coords_lng,
                        $event->timestamp
                    );
                }
            }

            http_response_code(200);
            echo json_encode(array("message" => "Ruta actualizada exitosamente."));
        } else {
            http_response_code(400);
            echo json_encode(array("message" => "ID de ruta requerido."));
        }
        break;

    case 'DELETE':
        if(isset($_GET['id'])) {
            $ruta->id = $_GET['id'];

            if($ruta->delete()) {
                http_response_code(200);
                echo json_encode(array("message" => "Ruta eliminada exitosamente."));
            } else {
                http_response_code(503);
                echo json_encode(array("message" => "No se pudo eliminar la ruta."));
            }
        } else {
            http_response_code(400);
            echo json_encode(array("message" => "ID de ruta requerido."));
        }
        break;

    default:
        http_response_code(405);
        echo json_encode(array("message" => "Método no permitido."));
        break;
}
?>