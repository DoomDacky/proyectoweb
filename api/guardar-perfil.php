<?php
// ============================================================================
// NUEVO (SP2 - Perfiles): Endpoint que guarda los perfiles en un archivo JSON.
// Copiado de SP1.4_web2/api/guardar-tarjeta.php. Los cambios respecto a la
// práctica pasada están marcados con "MODIFICADO (SP2)" o "NUEVO (SP2)".
// ============================================================================

// Desactivamos la muestra de errores directo en la salida para evitar que rompan el formato JSON
error_reporting(0);
date_default_timezone_set("America/Mexico_City");
header('Content-Type: application/json; charset=utf-8');

try {
    // Solo permitimos peticiones POST
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Método no permitido. Usa POST.', 405);
    }

    // Leemos los datos enviados desde JavaScript (FormData)
    // MODIFICADO (SP2): el campo ahora se llama "datos_perfil" (antes "datos_tarjeta")
    $inputJSON = isset($_POST['datos_perfil']) ? $_POST['datos_perfil'] : file_get_contents('php://input');
    $nuevoPerfil = json_decode($inputJSON, true);

    if (!$nuevoPerfil || empty($nuevoPerfil['name'])) {
        throw new Exception('Datos inválidos o incompletos.', 400);
    }

    // NUEVO (SP2): la foto de perfil solo puede ser uno de los logos de escuela del proyecto
    // (evita que se guarden rutas externas o inexistentes en el JSON)
    if (empty($nuevoPerfil['avatarUrl']) || !preg_match('#^img/escuelas/Escuela\d+\.png$#', $nuevoPerfil['avatarUrl'])) {
        throw new Exception('Selecciona el logo de una escuela como foto de perfil.', 400);
    }

    // Asignamos un ID único y la fecha de creación
    // MODIFICADO (SP2): el prefijo del id ahora es "perfil_" (antes "user_")
    $nuevoPerfil['id'] = uniqid('perfil_');
    $nuevoPerfil['createdAt'] = date('Y-m-d H:i:s');

    // Ruta del archivo JSON dentro de la carpeta api/
    // MODIFICADO (SP2): el archivo ahora es perfiles-usuarios.json (antes tarjetas-usuarios.json)
    $rutaArchivo = __DIR__ . '/perfiles-usuarios.json';
    $perfiles = [];

    // Si el archivo ya existe, leemos su contenido
    if (file_exists($rutaArchivo)) {
        $contenidoActual = file_get_contents($rutaArchivo);
        if ($contenidoActual) {
            $perfiles = json_decode($contenidoActual, true);
            if (!is_array($perfiles)) {
                $perfiles = [];
            }
        }
    }

    // Agregamos el nuevo perfil al arreglo
    $perfiles[] = $nuevoPerfil;

    // Intentamos guardar el archivo
    // MODIFICADO (SP2): JSON_UNESCAPED_UNICODE para que los acentos se lean bien en el archivo
    $resultadoGuardado = file_put_contents($rutaArchivo, json_encode($perfiles, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

    if ($resultadoGuardado === false) {
        throw new Exception('Error de permisos. El servidor no permite a PHP escribir en la carpeta api/.', 500);
    }

    http_response_code(201);
    echo json_encode([
        'success' => true,
        'message' => '¡Perfil guardado correctamente en el servidor!',
        'data' => $nuevoPerfil
    ]);

} catch (Exception $e) {
    // Retornamos errores siempre con formato JSON estructurado
    $codigoHttp = $e->getCode() ?: 500;
    http_response_code($codigoHttp);
    echo json_encode(['error' => $e->getMessage()]);
}
?>
