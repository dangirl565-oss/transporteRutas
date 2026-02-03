<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config/database.php';
require_once '../models/Chofer.php';

$database = new Database();
$db = $database->getConnection();
$chofer = new Chofer($db);

$method = $_SERVER['REQUEST_METHOD'];

switch($method) {
    case 'GET':
        if(isset($_GET['id'])) {
            // Obtener un chofer específico
            $chofer->id = $_GET['id'];
            $result = $chofer->readOne();
            
            if($result->rowCount() > 0) {
                $row = $result->fetch(PDO::FETCH_ASSOC);
                echo json_encode($row);
            } else {
                echo json_encode(array('message' => 'Chofer no encontrado'));
            }
        } else {
            // Obtener todos los choferes
            $result = $chofer->read();
            $choferes_arr = array();
            
            while($row = $result->fetch(PDO::FETCH_ASSOC)) {
                $chofer_item = array(
                    'id' => $row['id'],
                    'nombre' => $row['nombre'],
                    'apellido' => $row['apellido'],
                    'cedula' => $row['cedula'],
                    'fecha_registro' => $row['fecha_registro']
                );
                array_push($choferes_arr, $chofer_item);
            }
            
            echo json_encode($choferes_arr);
        }
        break;
        
    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        
        if(!empty($data->nombre) && !empty($data->apellido) && !empty($data->cedula)) {
            $chofer->nombre = $data->nombre;
            $chofer->apellido = $data->apellido;
            $chofer->cedula = $data->cedula;
            
            if($chofer->create()) {
                echo json_encode(array(
                    'message' => 'Chofer creado exitosamente',
                    'id' => $chofer->id,
                    'username' => $data->cedula,
                    'password' => substr($data->cedula, -4)
                ));
            } else {
                echo json_encode(array('message' => 'Error al crear el chofer'));
            }
        } else {
            echo json_encode(array('message' => 'Datos incompletos'));
        }
        break;
        
    case 'PUT':
        $data = json_decode(file_get_contents("php://input"));
        
        if(!empty($data->id) && !empty($data->nombre) && !empty($data->apellido) && !empty($data->cedula)) {
            $chofer->id = $data->id;
            $chofer->nombre = $data->nombre;
            $chofer->apellido = $data->apellido;
            $chofer->cedula = $data->cedula;
            
            if($chofer->update()) {
                echo json_encode(array('message' => 'Chofer actualizado exitosamente'));
            } else {
                echo json_encode(array('message' => 'Error al actualizar el chofer'));
            }
        } else {
            echo json_encode(array('message' => 'Datos incompletos'));
        }
        break;
        
    case 'DELETE':
        $data = json_decode(file_get_contents("php://input"));
        
        if(!empty($data->id)) {
            $chofer->id = $data->id;
            
            if($chofer->delete()) {
                echo json_encode(array('message' => 'Chofer eliminado exitosamente'));
            } else {
                echo json_encode(array('message' => 'Error al eliminar el chofer'));
            }
        } else {
            echo json_encode(array('message' => 'ID requerido'));
        }
        break;
        
    default:
        echo json_encode(array('message' => 'Método no permitido'));
        break;
}
?>