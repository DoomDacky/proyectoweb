<?php

class Database {
    // Variables para la configuración de la base de datos
    private $host = "localhost";
    private $db_name = "uniformes_marianos"; // Cambia esto por el nombre de tu BD
    private $username = "root";     // Tu usuario de MySQL
    private $password = "Maverick2905";         // Tu contraseña de MySQL
    public $conn;

    // Esta función intenta conectarse a la base de datos y retorna la conexión
    public function getConnection() {
        $this->conn = null;

        try {
            // Creamos la conexión usando PDO
            $this->conn = new PDO(
                "mysql:host=" . $this->host . ";dbname=" . $this->db_name,
                $this->username,
                $this->password
            );

            // Le decimos a PDO que nos avise si hay errores
            $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

        } catch(PDOException $exception) {
            // Si algo falla, mostramos el error
            echo "Error de conexión: " . $exception->getMessage();
        }

        return $this->conn;
    }
}

?>
