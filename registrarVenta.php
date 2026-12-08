<?php

    header("Access-Control-Allow-Origin: *");
    header("Content-Type: application/json; charset=UTF-8");

    // Traemos nuestras herramientas
    require_once 'dataBase.php';
    require_once 'classVenta.php';
    require_once 'VentaDAO.php';

    // Iniciamos la conexión a la base de datos
    $database = new Database();
    $db = $database->getConnection();
    $ventaDAO = new VentaDAO($db);

    // Validamos que vengan los datos minimos del formulario de compra
    if (isset($_POST['modelo']) && isset($_POST['nivel']) && isset($_POST['cantidad'])) {

        // Recibimos los datos enviados por POST desde el formulario
        $usuario  = $_POST['usuario']  ?? 'Invitado';   // Nickname del usuario logueado
        $nivel    = $_POST['nivel'];                     // Nivel educativo
        $modelo   = $_POST['modelo'];                    // Modelo de uniforme elegido
        $talla    = $_POST['talla']    ?? '';            // Talla seleccionada
        $cantidad = (int) ($_POST['cantidad'] ?? 1);     // Cantidad de piezas
        $precio   = (float) ($_POST['precio'] ?? 0);     // Precio unitario

        // El total se calcula en el servidor para que no dependa del navegador
        if ($cantidad < 1) {
            $cantidad = 1;
        }
        $total = $precio * $cantidad;

        // Creamos el objeto Venta con los datos del formulario
        $nuevaVenta = new Venta(
            null,
            $usuario,
            $nivel,
            $modelo,
            $talla,
            $cantidad,
            $precio,
            $total
        );

        // Intentamos insertarlo en la base de datos
        if ($ventaDAO->create($nuevaVenta)) {
            echo json_encode("Correcto");
        } else {
            echo json_encode("Error");
        }
    } else {
        echo json_encode("Datos incompletos");
    }
?>
