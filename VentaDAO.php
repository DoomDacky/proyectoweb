<?php

require_once 'classVenta.php';

class VentaDAO {
    private $conn;
    private $table_name = "ventas";

    public function __construct($db) {
        $this->conn = $db;
    }

    // Método para registrar (insertar) una venta nueva
    public function create(Venta $venta) {
        $query = "INSERT INTO " . $this->table_name . "
        (usuario, nivel, modelo, talla, cantidad, precio, total)
        VALUES
        (:usuario, :nivel, :modelo, :talla, :cantidad, :precio, :total)";

        $stmt = $this->conn->prepare($query);

        // Enlazamos los datos limpios (igual que en el registro de usuarios)
        $stmt->bindValue(":usuario",  htmlspecialchars(strip_tags($venta->usuario)));
        $stmt->bindValue(":nivel",    htmlspecialchars(strip_tags($venta->nivel)));
        $stmt->bindValue(":modelo",   htmlspecialchars(strip_tags($venta->modelo)));
        $stmt->bindValue(":talla",    htmlspecialchars(strip_tags($venta->talla)));
        $stmt->bindValue(":cantidad", (int) $venta->cantidad, PDO::PARAM_INT);
        $stmt->bindValue(":precio",   $venta->precio);
        $stmt->bindValue(":total",    $venta->total);

        return $stmt->execute();
    }
}

?>
