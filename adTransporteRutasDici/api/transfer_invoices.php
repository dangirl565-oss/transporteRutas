<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config/database.php';
require_once '../models/TransferInvoice.php';

$database = new Database();
$db = $database->getConnection();
$invoice = new TransferInvoice($db);

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $filters = [];
        if (isset($_GET['status']))
            $filters['status'] = $_GET['status'];
        if (isset($_GET['date']))
            $filters['date'] = $_GET['date'];
        if (isset($_GET['search']))
            $filters['search'] = $_GET['search'];

        $stmt = $invoice->read($filters);

        $lines = array();
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            // Map 'destination' to 'location' for compatibility if needed, or update frontend
            $row['location'] = $row['destination'];
            array_push($lines, $row);
        }
        echo json_encode($lines);
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"));

        if (!empty($data->origin) && !empty($data->destination) && !empty($data->invoice_number) && !empty($data->amount)) {
            $invoice->origin = $data->origin;
            $invoice->destination = $data->destination;
            $invoice->invoice_number = $data->invoice_number;
            $invoice->amount = $data->amount;
            $invoice->description = isset($data->description) ? $data->description : '';

            if ($invoice->create()) {
                echo json_encode(array('message' => 'Factura creada exitosamente'));
            } else {
                echo json_encode(array('message' => 'Error al crear la factura'));
            }
        } else {
            echo json_encode(array('message' => 'Datos incompletos'));
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"));

        if (!empty($data->id)) {
            $invoice->id = $data->id;

            // Check if it's a Status Update or Full Edit
            if (isset($data->status)) {
                $invoice->status = $data->status;
                $invoice->route_id = isset($data->route_id) ? $data->route_id : null;
                if ($invoice->updateStatus()) {
                    echo json_encode(array('message' => 'Estado actualizado'));
                } else {
                    echo json_encode(array('message' => 'Error al actualizar estado'));
                }
            } else {
                // Full Edit
                $invoice->origin = $data->origin;
                $invoice->destination = $data->destination;
                $invoice->invoice_number = $data->invoice_number;
                $invoice->amount = $data->amount;
                $invoice->description = isset($data->description) ? $data->description : '';

                if ($invoice->update()) {
                    echo json_encode(array('message' => 'Factura actualizada exitosamente'));
                } else {
                    echo json_encode(array('message' => 'Error al actualizar la factura'));
                }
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