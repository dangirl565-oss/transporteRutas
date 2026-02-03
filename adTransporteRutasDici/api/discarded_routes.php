<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, POST, DELETE");
header("Access-Control-Max-Age: 3600");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

require_once __DIR__ . '/../config/database.php';

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];

switch($method) {
    case 'GET':
        // Get all discarded routes
        try {
            $query = "SELECT route_id FROM discarded_routes ORDER BY discarded_at DESC";
            $stmt = $db->prepare($query);
            $stmt->execute();
            
            $discarded_routes = array();
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $discarded_routes[] = (int)$row['route_id'];
            }
            
            http_response_code(200);
            echo json_encode($discarded_routes);
        } catch(Exception $e) {
            http_response_code(500);
            echo json_encode(array("message" => "Error al obtener rutas descartadas: " . $e->getMessage()));
        }
        break;

    case 'POST':
        // Discard a route
        $data = json_decode(file_get_contents("php://input"));

        if(!empty($data->routeId)) {
            try {
                // Check if route is already discarded
                $check_query = "SELECT COUNT(*) as count FROM discarded_routes WHERE route_id = :route_id";
                $check_stmt = $db->prepare($check_query);
                $check_stmt->bindParam(':route_id', $data->routeId);
                $check_stmt->execute();
                $result = $check_stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result['count'] > 0) {
                    http_response_code(409);
                    echo json_encode(array("message" => "La ruta ya está descartada."));
                    break;
                }
                
                // Insert new discarded route
                $query = "INSERT INTO discarded_routes (route_id) VALUES (:route_id)";
                $stmt = $db->prepare($query);
                $stmt->bindParam(':route_id', $data->routeId);
                
                if($stmt->execute()) {
                    http_response_code(201);
                    echo json_encode(array("message" => "Ruta descartada exitosamente."));
                } else {
                    http_response_code(503);
                    echo json_encode(array("message" => "No se pudo descartar la ruta."));
                }
            } catch(Exception $e) {
                http_response_code(500);
                echo json_encode(array("message" => "Error al descartar ruta: " . $e->getMessage()));
            }
        } else {
            http_response_code(400);
            echo json_encode(array("message" => "ID de ruta requerido."));
        }
        break;

    case 'DELETE':
        // Restore a discarded route (remove from discarded list)
        $data = json_decode(file_get_contents("php://input"));

        if(!empty($data->routeId)) {
            try {
                $query = "DELETE FROM discarded_routes WHERE route_id = :route_id";
                $stmt = $db->prepare($query);
                $stmt->bindParam(':route_id', $data->routeId);
                
                if($stmt->execute()) {
                    if($stmt->rowCount() > 0) {
                        http_response_code(200);
                        echo json_encode(array("message" => "Ruta restaurada exitosamente."));
                    } else {
                        http_response_code(404);
                        echo json_encode(array("message" => "Ruta no encontrada en la lista de descartadas."));
                    }
                } else {
                    http_response_code(503);
                    echo json_encode(array("message" => "No se pudo restaurar la ruta."));
                }
            } catch(Exception $e) {
                http_response_code(500);
                echo json_encode(array("message" => "Error al restaurar ruta: " . $e->getMessage()));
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