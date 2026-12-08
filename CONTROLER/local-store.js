// Modo local (sin base de datos): cuando el servidor no tiene MySQL configurado,
// las cuentas, la sesión y las compras se guardan como JSON en el localStorage
// de ESTE dispositivo. Sirve para demos; los datos no se comparten entre dispositivos.
(() => {
    const K_USUARIOS = 'localUsuarios';
    const K_SESION = 'localSesion';
    const K_COMPRAS = 'localCompras';

    const leer = (k, def) => {
        try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? def : v; } catch (e) { return def; }
    };
    const escribir = (k, v) => {
        try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { throw new Error('No se pudo guardar en este dispositivo.'); }
    };

    // SHA-256 con sal. crypto.subtle solo existe en HTTPS/localhost; si no, hash simple de respaldo.
    async function hash(texto, sal) {
        const dato = sal + ':' + texto;
        if (window.crypto && crypto.subtle) {
            const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(dato));
            return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
        }
        let h = 5381;
        for (let i = 0; i < dato.length; i++) h = ((h << 5) + h + dato.charCodeAt(i)) >>> 0;
        return 'f' + h.toString(16);
    }
    const salAleatoria = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
    const publico = (u) => { const { password, sal, ...resto } = u; return resto; };

    async function registrar_usuario(d) {
        for (const c of ['nombre', 'nacimiento', 'telefono', 'educacion', 'municipio', 'email', 'nickname', 'password']) {
            if (!d[c] || !String(d[c]).trim()) throw new Error(`El campo "${c}" es obligatorio.`);
        }
        const email = String(d.email).trim();
        const nickname = String(d.nickname).trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('El correo electrónico no es válido.');
        if (nickname.length < 6) throw new Error('El nickname debe tener al menos 6 caracteres.');
        if (String(d.password).length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.');

        const usuarios = leer(K_USUARIOS, []);
        if (usuarios.some(u => u.correo_electronico.toLowerCase() === email.toLowerCase())) {
            throw new Error('Ya existe una cuenta registrada con ese correo.');
        }
        if (usuarios.some(u => u.nickname === nickname)) throw new Error('Ese nickname ya está en uso.');

        const sal = salAleatoria();
        usuarios.push({
            id: Date.now(),
            nombre_completo: String(d.nombre).trim(),
            fecha_nacimiento: String(d.nacimiento).trim(),
            nivel_educativo: String(d.educacion).trim(),
            municipio: String(d.municipio).trim(),
            telefono: String(d.telefono).trim(),
            correo_electronico: email,
            nickname: nickname,
            sal: sal,
            password: await hash(String(d.password), sal)
        });
        escribir(K_USUARIOS, usuarios);
        return { message: 'Registro exitoso (modo local en este dispositivo). Ahora puedes iniciar sesión.' };
    }

    async function login(d) {
        const email = String(d.email || '').trim().toLowerCase();
        const password = String(d.password || '');
        if (!email || !password) throw new Error('Correo y contraseña son obligatorios.');
        for (const u of leer(K_USUARIOS, [])) {
            if (u.correo_electronico.toLowerCase() === email && u.password === await hash(password, u.sal)) {
                escribir(K_SESION, publico(u));
                return { message: 'Bienvenido de nuevo.', data: publico(u) };
            }
        }
        throw new Error('Correo o contraseña incorrectos.');
    }

    const sesion = () => leer(K_SESION, null);
    function logout() { try { localStorage.removeItem(K_SESION); } catch (e) {} }

    // Compras del modo local: se guardan por usuario con un id de pedido.
    function guardarCompra(usuario, items) {
        const compras = leer(K_COMPRAS, []);
        const total = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
        compras.push({
            usuario: usuario,
            pedido_id: '#LOC-' + (compras.length + 1),
            fecha: new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }),
            articulos: items.map(i => `${i.cantidad}x ${i.modelo} Talla ${i.talla}`).join(', '),
            total: '$' + total.toFixed(2) + ' MXN',
            estado: 'Pendiente'
        });
        escribir(K_COMPRAS, compras);
    }
    const compras = (usuario) => leer(K_COMPRAS, []).filter(c => c.usuario === usuario);

    // Marca de "estoy en modo local": se activa al registrarse/entrar sin servidor.
    const modoLocal = () => !!sesion();

    window.LocalDB = { registrar_usuario, login, sesion, logout, guardarCompra, compras, modoLocal };
})();
