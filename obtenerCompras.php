<?php

    header("Access-Control-Allow-Origin: *");
    header("Content-Type: application/json; charset=UTF-8");

    // Traemos nuestras herramientas
    require_once 'dataBase.php';
    require_once 'classCompra.php';
    require_once 'CompraDAO.php';

    // Iniciamos la conexión a la base de datos
    $database = new Database();
    $db = $database->getConnection();
    $compraDAO = new CompraDAO($db);

    // Leemos el historial de compras desde la base de datos
    $compras = $compraDAO->read();

    // Devolvemos el historial en formato JSON para el JavaScript
    echo json_encode($compras);
?>
