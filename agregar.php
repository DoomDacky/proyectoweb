<?php

    header("Access-Control-Allow-Origin: *");
    header("Content-Type: application/json; charset=UTF-8");

    // Traemos nuestras herramientas
    require_once 'dataBase.php';
    require_once 'classUser.php';
    require_once 'UserDAO.php';

    //Funcion que verifica si una cadena contiene alguno de los caracteres prohibidos
    function verificarCaracteres($cadena, $caracteresProhibidos){
        //strpbrk busca el primer caracter de caracteresProhibidos detro de cadena
        //Si encuentra alguno, devuekve la subcadena desde ese punto, si no devuelve false
        return strpbrk($cadena, $caracteresProhibidos);
    }

    //Lista de caracteres prohibidos
    $caracteresProhibidos = "-\_$&'--;*=\"";

    // Iniciamos la conexión a la base de datos
    $database = new Database();
    $db = $database->getConnection();
    $userDAO = new UserDAO($db);

    // Validamos que al menos el correo y el password vengan en el POST
    if (isset($_POST['email']) && isset($_POST['password'])) {

         //Se reciben datos enviados por Post desde un formulario
        $nombreUsr = $_POST['nombre'] ?? ''; //Nombre del usuario
        $nacimientoUsr = $_POST['nacimiento'] ?? ''; //Fecha de nacimiento
        $nivelEducUsr = $_POST['educacion'] ?? ''; //Nivel educativo
        $municipioUsr = $_POST['municipio'] ?? ''; //Municipio
        $telefonoUsr  = $_POST['telefono'] ?? ''; //Telefono del usuario
        $correoUsr = $_POST['email']; //Correo electronico
        $nickUsr = $_POST['nickname'] ?? ''; //Apodo o nickname
        $passwordUsr = $_POST['password']; //Contraseña

        //Validacion: se revizan los campos criticos no tengas caracteres prohibidos
        if (!verificarCaracteres($nombreUsr, $caracteresProhibidos)&&
            !verificarCaracteres($telefonoUsr, $caracteresProhibidos)&&
            !verificarCaracteres($correoUsr, $caracteresProhibidos)&&
            !verificarCaracteres($nickUsr, $caracteresProhibidos)&&
            !verificarCaracteres($passwordUsr, $caracteresProhibidos)){

            //Creamos el objeto User con los datos exactos que vienen en el formulario
            $newUser = new User(
                null,
                $nombreUsr,
                $nacimientoUsr,
                $nivelEducUsr,
                $municipioUsr,
                $telefonoUsr,
                $correoUsr,
                $nickUsr,
                $passwordUsr
            );

            //Intentamos insertarlo en la base de datos
            if ($userDAO->create($newUser)) {
                // Si tiene éxito, devolvemos el texto que espera tu JavaScript
                echo json_encode("Correcto");
            } else {
                echo json_encode("Error");
            }
        }else {
                //Si al menos uno contiene caracteres prohibidos
                echo json_encode("Error");
        }
    } else {
        echo json_encode("Datos incompletos");
    }
?>
