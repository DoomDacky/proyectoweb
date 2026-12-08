<?php
    // NUEVO (SP2): endpoint único del login SPA (basado en SP2-1-Web2/api/index.php).
    // Se llama desde CONTROLER/controler.js como api/auth.php?action=<accion>
    // y siempre responde JSON: {success, message, data} o {success, error}.
    error_reporting(0);
    header('Content-Type: application/json; charset=utf-8');

    // Sesión PHP: se usa para login/logout y para saber quién está dentro.
    session_start();

    /*--------------------------------------------------------------------------
    * Utilidades de respuesta: todas terminan la ejecución con exit.
    *--------------------------------------------------------------------------*/
    function responder($statusCode, $payload) {
        http_response_code($statusCode);
        echo json_encode($payload);
        exit;
    }

    function responderExito($mensaje, $data = null) {
        responder(200, ['success' => true, 'message' => $mensaje, 'data' => $data]);
    }

    function responderError($mensaje, $statusCode = 400) {
        responder($statusCode, ['success' => false, 'error' => $mensaje]);
    }

    // Conexión PDO reutilizable (static: se abre una sola vez por petición).
    // Las credenciales viven en api/config.php.
    function conexionBD() {
        static $pdo = null;
        if ($pdo !== null) {
            return $pdo;
        }

        $cfg = require __DIR__ . '/config.php';

        try {
            $pdo = new PDO(
                "mysql:host={$cfg['host']};dbname={$cfg['db']};charset=utf8mb4",
                $cfg['user'],
                $cfg['password'],
                [
                    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES   => false,
                ]
            );
        } catch (PDOException $e) {
            responderError('No se pudo conectar con la base de datos.', 500);
        }

        return $pdo;
    }

    // Quita el hash de la contraseña antes de devolver un usuario al cliente.
    function usuarioPublico($usuario) {
        unset($usuario['password']);
        return $usuario;
    }

    // Enrutador de acciones: el frontend manda ?action=... (GET o POST).
    $action = $_GET['action'] ?? $_POST['action'] ?? null;
    switch ($action) {
        case 'registrar_usuario':
            accionRegistrarUsuario();
            break;
        case 'login':
            accionLogin();
            break;
        case 'logout':
            accionLogout();
            break;
        case 'check_session':
            accionCheckSession();
            break;
        default:
            responderError('Accion no reconocida o no especificada', 404);
    }

    /*--------------------------------------------------------------------------
    * Acciones
    *--------------------------------------------------------------------------*/
    // Registra un usuario nuevo. Valida campos, correo, fecha y longitudes, y
    // comprueba que el correo y el nickname no existan ya.
    function accionRegistrarUsuario() {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            responderError('Método no permitido. Usa POST.', 405);
        }

        // Mismos campos (name) que el formulario de registro de login.html.
        $camposObligatorios = [
            'nombre', 'nacimiento', 'telefono', 'educacion',
            'municipio', 'email', 'nickname', 'password',
        ];
        foreach ($camposObligatorios as $campo) {
            if (!isset($_POST[$campo]) || trim((string) $_POST[$campo]) === '') {
                responderError("El campo \"$campo\" es obligatorio.", 422);
            }
        }

        $email = trim($_POST['email']);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            responderError('El correo electrónico no es válido.', 422);
        }

        // La fecha debe tener formato real YYYY-MM-DD y ser anterior a hoy.
        $nacimiento = trim($_POST['nacimiento']);
        $fecha = DateTime::createFromFormat('Y-m-d', $nacimiento);
        if (!$fecha || $fecha->format('Y-m-d') !== $nacimiento || $nacimiento >= date('Y-m-d')) {
            responderError('La fecha de nacimiento no es válida.', 422);
        }

        $nickname = trim($_POST['nickname']);
        $password = (string) $_POST['password'];
        if (strlen($nickname) < 6) {
            responderError('El nickname debe tener al menos 6 caracteres.', 422);
        }
        if (strlen($password) < 6) {
            responderError('La contraseña debe tener al menos 6 caracteres.', 422);
        }

        $pdo = conexionBD();

        try {
            // La tabla no tiene índices únicos (hay datos previos repetidos),
            // por eso la unicidad se comprueba aquí.
            $consulta = $pdo->prepare('SELECT correo_electronico FROM usuarios WHERE correo_electronico = ? OR nickname = ?');
            $consulta->execute([$email, $nickname]);
            foreach ($consulta->fetchAll() as $existente) {
                if (strcasecmp($existente['correo_electronico'], $email) === 0) {
                    responderError('Ya existe una cuenta registrada con ese correo.', 409);
                }
                responderError('Ese nickname ya está en uso.', 409);
            }

            $insertar = $pdo->prepare(
                'INSERT INTO usuarios (nombre_completo, fecha_nacimiento, nivel_educativo, municipio, telefono, correo_electronico, nickname, password)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $insertar->execute([
                trim($_POST['nombre']),
                $nacimiento,
                trim($_POST['educacion']),
                trim($_POST['municipio']),
                trim($_POST['telefono']),
                $email,
                $nickname,
                password_hash($password, PASSWORD_DEFAULT), // la contraseña nunca se guarda en texto plano
            ]);
        } catch (PDOException $e) {
            // 1062 = clave duplicada (por si se agregan índices únicos a futuro)
            if (($e->errorInfo[1] ?? 0) === 1062) {
                responderError('El correo o el nickname ya están registrados.', 409);
            }
            responderError('No se pudo guardar el usuario en la base de datos.', 500);
        }

        responderExito('Registro exitoso. Ahora puedes iniciar sesión.');
    }

    // Inicia sesión con correo + contraseña y guarda al usuario en $_SESSION.
    function accionLogin() {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            responderError('Método no permitido. Usa POST.', 405);
        }

        $email = trim($_POST['email'] ?? '');
        $password = (string) ($_POST['password'] ?? '');

        if ($email === '' || $password === '') {
            responderError('Correo y contraseña son obligatorios.', 422);
        }

        try {
            // Puede haber varias cuentas con el mismo correo (datos previos sin
            // índice único): se acepta la que coincida con la contraseña.
            $consulta = conexionBD()->prepare('SELECT * FROM usuarios WHERE correo_electronico = ? ORDER BY id');
            $consulta->execute([$email]);
            $usuarioEncontrado = null;
            foreach ($consulta->fetchAll() as $candidato) {
                if (password_verify($password, $candidato['password'])) {
                    $usuarioEncontrado = $candidato;
                    break;
                }
            }
        } catch (PDOException $e) {
            responderError('No se pudo consultar la base de datos.', 500);
        }

        // Mismo mensaje para correo inexistente y contraseña incorrecta:
        // así no se filtra qué correos están registrados.
        if ($usuarioEncontrado === null) {
            responderError('Correo o contraseña incorrectos.', 401);
        }

        // Evita fijación de sesión al iniciar sesión.
        session_regenerate_id(true);
        $_SESSION['usuario'] = usuarioPublico($usuarioEncontrado);

        responderExito('Bienvenido de nuevo.', usuarioPublico($usuarioEncontrado));
    }

    // Cierra la sesión: vacía $_SESSION, borra la cookie y destruye la sesión.
    function accionLogout() {
        $_SESSION = [];

        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }

        session_destroy();
        responderExito('Sesión cerrada correctamente.');
    }

    // Lo usa el frontend al cargar para saber si ya hay sesión (200) o no (401).
    function accionCheckSession() {
        if (empty($_SESSION['usuario'])) {
            responderError('No hay una sesión activa.', 401);
        }

        responderExito('Sesión activa.', $_SESSION['usuario']);
    }
