<?php
//Autenticar.php
header("Acces-Control_Allow_Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'dataBase.php';
require_once 'classUser.php';
require_once 'UserDAO.php';
//funcion que verifica si una cadena tiene algunos de los caracteres prohibidos
function verificarCaracteres($cadena, $caracteresProhibidos){
    return strpbrk($cadena, $caracteresProhibidos);
}
//se reciben los datos enciados por POST desde el formulario
$nickUsuario = $_POST['nickname'];
$passwordUsuario = $_POST['password'];

//lista de caracteres que no se permiten en el nick ni password
$caracteresProhibidos = "-\_$&'--;*=\"";

$database = new Database();
$db = $database->getConnection();
$userDAO = new UserDAO($db);



if(isset($_POST['nickname'])&&isset($_POST['password'])){
    $nickUsuario = $_POST['nickname'];
    $passwordUsuario = $_POST['password'];

    if(!verificarCaracteres($nickUsuario, $caracteresProhibidos)&& !verificarCaracteres($passwordUsuario, $caracteresProhibidos)){

        //Buscamos al usuario en la base de datos
        $loggedUser = $userDAO->validateUser($nickUsuario, $passwordUsuario);

        if ($loggedUser != null) {
            //Si las credenciales coinciden, debolvemos exito
            echo json_encode("Correcto");
        }else {
            //Si el usuario no existe o la clave es incorrecta
            echo json_encode("Usuario no reconocido");
        }
    }else {
        //Si se detectan caracteres prohibidos
        echo json_encode("Error1");
    }
}else {
    //Si dejaron campos vacios
    echo json_encode("Error1");
}
?>
