<?php
// Enable error reporting for debugging (remove in production)
error_reporting(E_ALL);
ini_set('display_errors', 0); // Don't display errors in output
ini_set('log_errors', 1); // Log errors instead

// Set error handler to prevent HTML output
set_error_handler(function($severity, $message, $file, $line) {
    error_log("PHP Error: $message in $file on line $line");
    if (!(error_reporting() & $severity)) {
        return false;
    }
    throw new ErrorException($message, 0, $severity, $file, $line);
});

// Set exception handler to return JSON errors
set_exception_handler(function($exception) {
    http_response_code(500);
    echo json_encode(array(
        "message" => "Server error: " . $exception->getMessage(),
        "error" => true,
        "file" => $exception->getFile(),
        "line" => $exception->getLine()
    ));
    exit;
});

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, PUT");
header("Access-Control-Max-Age: 3600");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

require_once '../config/database.php';
require_once '../models/Ruta.php';

// Log successful includes
error_log("Files included successfully");

try {
    $database = new Database();
    error_log("Database object created");
    
    $db = $database->getConnection();
    error_log("Database connection obtained");
    
    $ruta = new Ruta($db);
    error_log("Ruta object created");
    
} catch (Exception $e) {
    error_log("Error during initialization: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(array(
        "message" => "Initialization error: " . $e->getMessage(),
        "error" => true
    ));
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';

if($method !== 'POST' && $method !== 'PUT') {
    http_response_code(405);
    echo json_encode(array("message" => "Método no permitido."));
    exit;
}

$data = json_decode(file_get_contents("php://input"));

switch($action) {
    case 'test':
        // Simple test case
        http_response_code(200);
        echo json_encode(array(
            "message" => "Test successful",
            "timestamp" => time(),
            "data" => $data
        ));
        break;
        
    case 'deliver_invoice':
        if(!empty($data->rutaId) && !empty($data->facturaId)) {
            $ruta->id = $data->rutaId;
            $delivery_time = isset($data->deliveryTime) ? $data->deliveryTime : time() * 1000;
            
            if($ruta->updateFacturaStatus($data->facturaId, 'delivered', $delivery_time)) {
                http_response_code(200);
                echo json_encode(array("message" => "Factura entregada exitosamente."));
            } else {
                http_response_code(503);
                echo json_encode(array("message" => "No se pudo actualizar la factura."));
            }
        } else {
            http_response_code(400);
            echo json_encode(array("message" => "Datos incompletos."));
        }
        break;

    case 'add_event':
        if(!empty($data->rutaId) && !empty($data->type)) {
            $ruta->id = $data->rutaId;
            $coords_lat = isset($data->coords->lat) ? $data->coords->lat : null;
            $coords_lng = isset($data->coords->lng) ? $data->coords->lng : null;
            $timestamp = isset($data->timestamp) ? $data->timestamp : time() * 1000;
            
            if($ruta->addEvento($data->type, $data->description, $coords_lat, $coords_lng, $timestamp)) {
                http_response_code(200);
                echo json_encode(array("message" => "Evento agregado exitosamente."));
            } else {
                http_response_code(503);
                echo json_encode(array("message" => "No se pudo agregar el evento."));
            }
        } else {
            http_response_code(400);
            echo json_encode(array("message" => "Datos incompletos."));
        }
        break;

    case 'complete_route':
        if(!empty($data->rutaId)) {
            $ruta->id = $data->rutaId;
            $ruta->status = 'completed';
            $ruta->end_time = isset($data->endTime) ? $data->endTime : time() * 1000;
            $ruta->linear_distance = isset($data->linearDistance) ? $data->linearDistance : 0;
            $ruta->osrm_distance = isset($data->osrmDistance) ? $data->osrmDistance : 0;
            
            if($ruta->update()) {
                http_response_code(200);
                echo json_encode(array("message" => "Ruta completada exitosamente."));
            } else {
                http_response_code(503);
                echo json_encode(array("message" => "No se pudo completar la ruta."));
            }
        } else {
            http_response_code(400);
            echo json_encode(array("message" => "ID de ruta requerido."));
        }
        break;

    case 'update_manual_times':
        error_log("=== UPDATE MANUAL TIMES DEBUG ===");
        error_log("Raw input: " . file_get_contents('php://input'));
        error_log("Data object: " . print_r($data, true));
        
        if(!empty($data->rutaId) && isset($data->manualStartTime) && isset($data->manualEndTime)) {
            $ruta->id = $data->rutaId;
            $edited_by = isset($data->editedBy) ? $data->editedBy : 'Usuario';
            
            error_log("Calling updateManualTimes with: rutaId={$data->rutaId}, manualStartTime={$data->manualStartTime}, manualEndTime={$data->manualEndTime}, editedBy={$edited_by}");
            
            $result = $ruta->updateManualTimes($data->manualStartTime, $data->manualEndTime, $edited_by);
            error_log("updateManualTimes result: " . ($result ? 'true' : 'false'));
            
            if($result) {
                http_response_code(200);
                $response = array(
                    "message" => "Tiempos actualizados exitosamente.",
                    "data" => array(
                        "rutaId" => $data->rutaId,
                        "manualStartTime" => $data->manualStartTime,
                        "manualEndTime" => $data->manualEndTime,
                        "editedBy" => $edited_by
                    )
                );
                error_log("Success response: " . json_encode($response));
                echo json_encode($response);
            } else {
                http_response_code(503);
                $error_response = array("message" => "No se pudieron actualizar los tiempos.");
                error_log("Error response: " . json_encode($error_response));
                echo json_encode($error_response);
            }
        } else {
            http_response_code(400);
            $error_response = array("message" => "Datos incompletos. Se requieren rutaId, manualStartTime y manualEndTime.");
            error_log("Bad request response: " . json_encode($error_response));
            echo json_encode($error_response);
        }
        error_log("=== UPDATE MANUAL TIMES END ===");
        break;

    default:
        http_response_code(400);
        echo json_encode(array("message" => "Acción no válida."));
        break;
}
?>