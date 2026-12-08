// NUEVO (Vercel): equivalente en Node de api/auth.php.
// Vercel no ejecuta PHP, así que en producción el endpoint api/auth.php se
// reescribe (ver vercel.json) a esta función serverless. Mismas acciones y
// mismo formato de respuesta: {success, message, data} o {success, error}.
//
// Diferencias respecto a la versión PHP:
//  - Una función serverless no tiene $_SESSION: la sesión va en una cookie
//    firmada (HMAC-SHA256) con caducidad, en vez de un archivo de sesión.
//  - Las credenciales salen de variables de entorno (no de api/config.php):
//    DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL, SESSION_SECRET.
const crypto = require('crypto');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const COOKIE = 'sesion';
const DURACION_SESION = 60 * 60 * 8; // 8 horas, en segundos

// Pool reutilizable entre invocaciones "calientes" de la función.
let pool = null;
function conexionBD() {
    // Sin DB_HOST no hay base de datos: el frontend pasa a modo local (localStorage).
    if (!process.env.DB_HOST) {
        const e = new Error('Base de datos no configurada.');
        e.code = 'SIN_BD';
        throw e;
    }
    if (!pool) {
        pool = mysql.createPool({
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME || 'uniformes_marianos',
            ssl: process.env.DB_SSL === 'false' ? undefined : { rejectUnauthorized: true },
            charset: 'utf8mb4',
            connectionLimit: 3
        });
    }
    return pool;
}

/*--------------------------------------------------------------------------
* Sesión en cookie firmada
*--------------------------------------------------------------------------*/
function firmar(payload) {
    const secreto = process.env.SESSION_SECRET;
    if (!secreto || secreto.length < 32) {
        throw new Error('Falta SESSION_SECRET (mínimo 32 caracteres).');
    }
    const cuerpo = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const firma = crypto.createHmac('sha256', secreto).update(cuerpo).digest('base64url');
    return `${cuerpo}.${firma}`;
}

// Devuelve el payload si la firma es válida y no ha caducado; si no, null.
function verificar(valor) {
    try {
        const [cuerpo, firma] = String(valor).split('.');
        const esperada = crypto.createHmac('sha256', process.env.SESSION_SECRET).update(cuerpo).digest();
        const recibida = Buffer.from(firma || '', 'base64url');
        if (recibida.length !== esperada.length || !crypto.timingSafeEqual(recibida, esperada)) {
            return null;
        }
        const payload = JSON.parse(Buffer.from(cuerpo, 'base64url').toString());
        return payload.exp > Date.now() / 1000 ? payload : null;
    } catch (e) {
        return null;
    }
}

function leerCookie(req, nombre) {
    const cookies = String(req.headers.cookie || '').split(';');
    for (const c of cookies) {
        const [k, ...v] = c.trim().split('=');
        if (k === nombre) return v.join('=');
    }
    return null;
}

function usuarioDeSesion(req) {
    const valor = leerCookie(req, COOKIE);
    const payload = valor ? verificar(valor) : null;
    return payload ? payload.usuario : null;
}

function ponerCookie(res, valor, maxAge) {
    res.setHeader('Set-Cookie',
        `${COOKIE}=${valor}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`);
}

/*--------------------------------------------------------------------------
* Utilidades de respuesta
*--------------------------------------------------------------------------*/
function responder(res, status, payload) {
    res.status(status).json(payload);
}
const exito = (res, message, data = null) => responder(res, 200, { success: true, message, data });
const error = (res, message, status = 400) => responder(res, status, { success: false, error: message });

// Quita el hash de la contraseña antes de devolver un usuario al cliente.
function usuarioPublico(u) {
    const { password, ...resto } = u;
    return resto;
}

/*--------------------------------------------------------------------------
* Acciones
*--------------------------------------------------------------------------*/
async function registrarUsuario(req, res) {
    if (req.method !== 'POST') return error(res, 'Método no permitido. Usa POST.', 405);

    const b = req.body || {};
    const campos = ['nombre', 'nacimiento', 'telefono', 'educacion', 'municipio', 'email', 'nickname', 'password'];
    for (const campo of campos) {
        if (typeof b[campo] !== 'string' || b[campo].trim() === '') {
            return error(res, `El campo "${campo}" es obligatorio.`, 422);
        }
    }

    const email = b.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) {
        return error(res, 'El correo electrónico no es válido.', 422);
    }

    // La fecha debe tener formato real YYYY-MM-DD y ser anterior a hoy.
    const nacimiento = b.nacimiento.trim();
    const fecha = new Date(nacimiento + 'T00:00:00Z');
    const hoy = new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nacimiento) || isNaN(fecha) ||
        fecha.toISOString().slice(0, 10) !== nacimiento || nacimiento >= hoy) {
        return error(res, 'La fecha de nacimiento no es válida.', 422);
    }

    const nickname = b.nickname.trim();
    if (nickname.length < 6) return error(res, 'El nickname debe tener al menos 6 caracteres.', 422);
    if (b.password.length < 6) return error(res, 'La contraseña debe tener al menos 6 caracteres.', 422);

    const db = conexionBD();
    const [existentes] = await db.execute(
        'SELECT correo_electronico FROM usuarios WHERE correo_electronico = ? OR nickname = ?',
        [email, nickname]
    );
    for (const e of existentes) {
        if (e.correo_electronico.toLowerCase() === email.toLowerCase()) {
            return error(res, 'Ya existe una cuenta registrada con ese correo.', 409);
        }
        return error(res, 'Ese nickname ya está en uso.', 409);
    }

    await db.execute(
        `INSERT INTO usuarios (nombre_completo, fecha_nacimiento, nivel_educativo, municipio, telefono, correo_electronico, nickname, password)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [b.nombre.trim(), nacimiento, b.educacion.trim(), b.municipio.trim(), b.telefono.trim(),
         email, nickname, await bcrypt.hash(b.password, 10)]
    );

    return exito(res, 'Registro exitoso. Ahora puedes iniciar sesión.');
}

async function login(req, res) {
    if (req.method !== 'POST') return error(res, 'Método no permitido. Usa POST.', 405);

    const b = req.body || {};
    const email = String(b.email || '').trim();
    const password = String(b.password || '');
    if (email === '' || password === '') return error(res, 'Correo y contraseña son obligatorios.', 422);

    // Puede haber varias cuentas con el mismo correo (datos previos sin índice
    // único): se acepta la que coincida con la contraseña.
    const [filas] = await conexionBD().execute(
        'SELECT * FROM usuarios WHERE correo_electronico = ? ORDER BY id', [email]
    );
    let encontrado = null;
    for (const f of filas) {
        // bcryptjs verifica también los hashes $2y$ generados por password_hash() de PHP.
        if (await bcrypt.compare(password, f.password)) { encontrado = f; break; }
    }

    // Mismo mensaje para correo inexistente y contraseña incorrecta.
    if (!encontrado) return error(res, 'Correo o contraseña incorrectos.', 401);

    const publico = usuarioPublico(encontrado);
    // fecha_nacimiento llega como Date: se normaliza a YYYY-MM-DD como en PHP.
    if (publico.fecha_nacimiento instanceof Date) {
        publico.fecha_nacimiento = publico.fecha_nacimiento.toISOString().slice(0, 10);
    }
    const exp = Math.floor(Date.now() / 1000) + DURACION_SESION;
    ponerCookie(res, firmar({ usuario: publico, exp }), DURACION_SESION);
    return exito(res, 'Bienvenido de nuevo.', publico);
}

function logout(req, res) {
    ponerCookie(res, '', 0);
    return exito(res, 'Sesión cerrada correctamente.');
}

function checkSession(req, res) {
    const usuario = usuarioDeSesion(req);
    if (!usuario) return error(res, 'No hay una sesión activa.', 401);
    return exito(res, 'Sesión activa.', usuario);
}

/*--------------------------------------------------------------------------
* Enrutador de acciones: el frontend manda ?action=...
*--------------------------------------------------------------------------*/
module.exports = async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const action = (req.query && req.query.action) || (req.body && req.body.action) || null;

    try {
        switch (action) {
            case 'registrar_usuario': return await registrarUsuario(req, res);
            case 'login': return await login(req, res);
            case 'logout': return logout(req, res);
            case 'check_session': return checkSession(req, res);
            default: return error(res, 'Accion no reconocida o no especificada', 404);
        }
    } catch (e) {
        // Base de datos ausente o inalcanzable (errores de mysql2/red llevan e.code):
        // 503 + sinBD para que el frontend use el modo local.
        if (e && typeof e.code === 'string' && e.code !== 'ERR_ASSERTION') {
            console.error('auth sin BD:', e.code);
            return res.status(503).json({ success: false, sinBD: true, error: 'Base de datos no disponible.' });
        }
        // No se filtra el detalle al cliente; queda en los logs de Vercel.
        console.error('auth error:', e);
        return error(res, 'Error interno del servidor.', 500);
    }
};
