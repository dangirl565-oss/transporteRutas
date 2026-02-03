<?php
class TransferInvoice
{
    private $conn;
    private $table_name = "transfer_invoices";

    public $id;
    public $origin;
    public $destination;
    public $invoice_number;
    public $amount;
    public $description;
    public $status;
    public $route_id;
    public $created_at;

    public function __construct($db)
    {
        $this->conn = $db;
    }

    public function read($filters = [])
    {
        $query = "SELECT * FROM " . $this->table_name;
        $conditions = [];
        $params = [];

        if (!empty($filters['status'])) {
            $conditions[] = "status = :status";
            $params[':status'] = $filters['status'];
        }

        if (!empty($filters['date'])) {
            // Assumes DATE(created_at)
            $conditions[] = "DATE(created_at) = :date";
            $params[':date'] = $filters['date'];
        }

        if (!empty($filters['search'])) {
            $conditions[] = "(invoice_number LIKE :search OR description LIKE :search2 OR origin LIKE :search3 OR destination LIKE :search4)";
            $params[':search'] = "%" . $filters['search'] . "%";
            $params[':search2'] = "%" . $filters['search'] . "%";
            $params[':search3'] = "%" . $filters['search'] . "%";
            $params[':search4'] = "%" . $filters['search'] . "%";
        }

        if (count($conditions) > 0) {
            $query .= " WHERE " . implode(" AND ", $conditions);
        }

        $query .= " ORDER BY created_at DESC";

        $stmt = $this->conn->prepare($query);
        foreach ($params as $key => $val) {
            $stmt->bindValue($key, $val);
        }

        $stmt->execute();
        return $stmt;
    }

    public function create()
    {
        $query = "INSERT INTO " . $this->table_name . "
                SET
                    origin = :origin,
                    destination = :destination,
                    invoice_number = :invoice_number,
                    amount = :amount,
                    description = :description,
                    status = 'pending'";

        $stmt = $this->conn->prepare($query);

        // Sanitize
        $this->origin = htmlspecialchars(strip_tags($this->origin));
        $this->destination = htmlspecialchars(strip_tags($this->destination));
        $this->invoice_number = htmlspecialchars(strip_tags($this->invoice_number));
        $this->amount = htmlspecialchars(strip_tags($this->amount));
        $this->description = htmlspecialchars(strip_tags($this->description));

        // Bind
        $stmt->bindParam(':origin', $this->origin);
        $stmt->bindParam(':destination', $this->destination);
        $stmt->bindParam(':invoice_number', $this->invoice_number);
        $stmt->bindParam(':amount', $this->amount);
        $stmt->bindParam(':description', $this->description);

        if ($stmt->execute()) {
            return true;
        }
        return false;
    }

    public function update()
    {
        $query = "UPDATE " . $this->table_name . "
                SET
                    origin = :origin,
                    destination = :destination,
                    invoice_number = :invoice_number,
                    amount = :amount,
                    description = :description
                WHERE id = :id";

        $stmt = $this->conn->prepare($query);

        // Sanitize
        $this->origin = htmlspecialchars(strip_tags($this->origin));
        $this->destination = htmlspecialchars(strip_tags($this->destination));
        $this->invoice_number = htmlspecialchars(strip_tags($this->invoice_number));
        $this->amount = htmlspecialchars(strip_tags($this->amount));
        $this->description = htmlspecialchars(strip_tags($this->description));
        $this->id = htmlspecialchars(strip_tags($this->id));

        // Bind
        $stmt->bindParam(':origin', $this->origin);
        $stmt->bindParam(':destination', $this->destination);
        $stmt->bindParam(':invoice_number', $this->invoice_number);
        $stmt->bindParam(':amount', $this->amount);
        $stmt->bindParam(':description', $this->description);
        $stmt->bindParam(':id', $this->id);

        if ($stmt->execute()) {
            return true;
        }
        return false;
    }

    public function updateStatus()
    {
        $query = "UPDATE " . $this->table_name . "
                SET status = :status, route_id = :route_id
                WHERE id = :id";

        $stmt = $this->conn->prepare($query);

        $this->status = htmlspecialchars(strip_tags($this->status));
        $this->route_id = htmlspecialchars(strip_tags($this->route_id));
        $this->id = htmlspecialchars(strip_tags($this->id));

        $stmt->bindParam(':status', $this->status);
        $stmt->bindParam(':route_id', $this->route_id);
        $stmt->bindParam(':id', $this->id);

        if ($stmt->execute()) {
            return true;
        }
        return false;
    }
}
?>