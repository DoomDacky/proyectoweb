// NUEVO (Vercel): equivalente en Node de registrarCarrito.php.
// vercel.json reescribe /registrarCarrito.php -> /api/carrito, así que el
// frontend (carrito.html) no cambia. Guarda todo el carrito en una transacción.
// Requiere sesión: el usuario sale de la cookie firmada de api/auth.js, no del cliente.
const crypto = require('crypto');
const mysql = require('mysql2/promise');

let pool = null;
function conexionBD() {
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

// Misma verificación de cookie que api/auth.js
function usuarioDeSesion(req) {
    try {
        const cookie = String(req.headers.cookie || '').split(';')
            .map(c => c.trim()).find(c => c.startsWith('sesion='));
        if (!cookie || !process.env.SESSION_SECRET) return null;
        const [cuerpo, firma] = cookie.slice('sesion='.length).split('.');
        const esperada = crypto.createHmac('sha256', process.env.SESSION_SECRET).update(cuerpo).digest();
        const recibida = Buffer.from(firma || '', 'base64url');
        if (recibida.length !== esperada.length || !crypto.timingSafeEqual(recibida, esperada)) return null;
        const payload = JSON.parse(Buffer.from(cuerpo, 'base64url').toString());
        return payload.exp > Date.now() / 1000 ? payload.usuario : null;
    } catch (e) {
        return null;
    }
}

const limpiar = (t) => String(t ?? '').replace(/<[^>]*>/g, '').slice(0, 100);

module.exports = async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    // El frontend espera un JSON simple: "Correcto", "Error", etc. (igual que el PHP)
    if (req.method !== 'POST') return res.status(405).json('Método no permitido');

    const usuario = usuarioDeSesion(req);
    if (!usuario) return res.status(401).json('Inicia sesión para comprar');

    const items = req.body && req.body.items;
    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
        return res.status(400).json('Datos incompletos');
    }

    let conn;
    try {
        conn = await conexionBD().getConnection();
    } catch (e) {
        // Sin base de datos: el frontend guarda la compra en modo local
        console.error('carrito sin BD:', e.code);
        return res.status(503).json({ sinBD: true });
    }
    try {
        await conn.beginTransaction();
        for (const it of items) {
            if (!it.modelo || !it.nivel) throw new Error('Artículo incompleto');
            const cantidad = Math.max(1, parseInt(it.cantidad, 10) || 1);
            const precio = Number(it.precio) || 0;
            await conn.execute(
                'INSERT INTO ventas (usuario, nivel, modelo, talla, cantidad, precio, total) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [limpiar(usuario.nickname), limpiar(it.nivel), limpiar(it.modelo), limpiar(it.talla),
                 cantidad, precio, precio * cantidad]
            );
        }
        await conn.commit();
        return res.status(200).json('Correcto');
    } catch (e) {
        await conn.rollback();
        console.error('carrito error:', e);
        return res.status(500).json('Error');
    } finally {
        conn.release();
    }
};
