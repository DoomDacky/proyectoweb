<?php

require_once 'classCompra.php';

class CompraDAO {
    private $conn;
    private $table_name = "compras";

    public function __construct($db) {
        $this->conn = $db;
    }

    // Método para leer el historial de compras
    public function read() {
        $query = "SELECT * FROM " . $this->table_name . " ORDER BY id ASC";
        $stmt = $this->conn->prepare($query);
        $stmt->execute();

        $compras = array();

        // Recorremos fila por fila usando fetch (igual que en el login)
        while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $compras[] = new Compra(
                $row['id'],
                $row['pedido_id'],
                $row['fecha'],
                $row['articulos'],
                $row['total'],
                $row['estado']
            );
        }

        return $compras;
    }
}

?>
