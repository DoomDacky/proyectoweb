<?php

    header("Content-Type: application/json; charset=UTF-8");

    require_once 'dataBase.php';
    require_once 'classVenta.php';
    require_once 'VentaDAO.php';

    // Recibe el carrito completo como JSON: {"usuario": "...", "items": [{nivel, modelo, talla, cantidad, precio}, ...]}
    $entrada = json_decode(file_get_contents('php://input'), true);

    if (!is_array($entrada) || empty($entrada['items']) || !is_array($entrada['items'])) {
        echo json_encode("Datos incompletos");
        exit;
    }

    $usuario = $entrada['usuario'] ?? 'Invitado';

    $database = new Database();
    $db = $database->getConnection();
    $ventaDAO = new VentaDAO($db);

    // Todo el carrito se guarda en una transacción: o se registran todos los artículos o ninguno
    try {
        $db->beginTransaction();

        foreach ($entrada['items'] as $item) {
            if (empty($item['modelo']) || empty($item['nivel'])) {
                throw new Exception("Artículo incompleto");
            }
            $cantidad = max(1, (int) ($item['cantidad'] ?? 1));
            $precio   = (float) ($item['precio'] ?? 0);

            $venta = new Venta(
                null,
                $usuario,
                $item['nivel'],
                $item['modelo'],
                $item['talla'] ?? '',
                $cantidad,
                $precio,
                $precio * $cantidad // el total lo calcula el servidor
            );

            if (!$ventaDAO->create($venta)) {
                throw new Exception("No se pudo guardar");
            }
        }

        $db->commit();
        echo json_encode("Correcto");
    } catch (Exception $e) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        echo json_encode("Error");
    }
?>
