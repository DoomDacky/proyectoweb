// MODIFICADO (SP2): login convertido en SPA (misma mecánica que SP2-1-Web2/js/app.js).
// Una sola página (login.html), enrutador por hash (#/login, #/registro, #/logout),
// sesión PHP en el servidor y guardián de rutas. Reemplaza al login anterior,
// que recargaba la página y guardaba el usuario solo en localStorage.
(() => {
    const API_ENDPOINT = 'api/auth.php';
    const DESTINO = 'dashboard.html'; // página a la que se entra tras iniciar sesión

    // Estado centralizado: fuente de verdad de la sesión en el cliente.
    const state = {
        isAuthenticated: false,
        usuarioActual: null
    };

    // Referencias al DOM, buscadas una sola vez.
    const dom = {
        formRegistro: document.getElementById('formularioRegistro'),
        formLogin: document.getElementById('formularioLogin'),
        viewRegistro: document.getElementById('form-registro'),
        viewLogin: document.getElementById('form-login'),
        tabs: document.querySelectorAll('.tab-btn'),
        mensaje: document.getElementById('message'),
        transicion: document.getElementById('transicion'),
        nacimiento: document.getElementById('nacimiento')
    };

    let timerMensaje = null; // evita que un mensaje viejo borre uno nuevo

    // Muestra un mensaje de éxito (verde) o error (rojo) y lo borra a los 4 s.
    function mostrarMensaje(texto, ok) {
        clearTimeout(timerMensaje);
        dom.mensaje.textContent = texto;
        dom.mensaje.className = 'text-center mt-3 ' + (ok ? 'text-success' : 'text-danger');
        timerMensaje = setTimeout(() => { dom.mensaje.textContent = ''; }, 4000);
    }

    // Devuelve la fecha de ayer en formato YYYY-MM-DD (el que usa el input date)
    function obtenerFechaAyer() {
        const ayer = new Date();
        ayer.setDate(ayer.getDate() - 1);
        const mes = String(ayer.getMonth() + 1).padStart(2, '0');
        const dia = String(ayer.getDate()).padStart(2, '0');
        return `${ayer.getFullYear()}-${mes}-${dia}`;
    }

    // Llama a api/auth.php. Lanza Error con el mensaje del servidor si la
    // respuesta no es exitosa o no es JSON (p. ej. cuando PHP no está corriendo).
    async function llamarApi(action, opciones) {
        const response = await fetch(`${API_ENDPOINT}?action=${action}`, opciones);
        let result = null;
        try {
            result = await response.json();
        } catch (e) {
            const err = new Error('El servidor no respondió correctamente. ¿Está corriendo PHP?');
            err.sinBD = true; // sin backend utilizable -> modo local
            throw err;
        }
        if (!response.ok || !result.success) {
            const err = new Error(result.error || 'Error al procesar la solicitud.');
            err.sinBD = !!result.sinBD;
            throw err;
        }
        return result;
    }

    // Sesión iniciada: guarda el nickname (lo leen tienda.js, perfil.js y
    // dashboard.html), muestra la transición y redirige al dashboard.
    function entrarAlSitio(usuario) {
        // tienda.js, perfil.js y dashboard.html leen este valor.
        try { localStorage.setItem('usuarioLogueado', usuario.nickname); } catch (e) {}
        dom.transicion.classList.add('show');
        setTimeout(() => { window.location.href = DESTINO; }, 1200);
    }

    // Borra el rastro de la sesión en el navegador (logout o sesión expirada).
    function limpiarSesionLocal() {
        try { localStorage.removeItem('usuarioLogueado'); } catch (e) {}
    }

    // Alterna entre el formulario de registro y el de login sin recargar la página.
    function mostrarVista(ruta) {
        const esRegistro = ruta === '#/registro';
        dom.viewRegistro.classList.toggle('hidden', !esRegistro);
        dom.viewLogin.classList.toggle('hidden', esRegistro);
        dom.tabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.route === ruta);
        });
    }

    // ENRUTADOR BASADO EN HASH: se ejecuta al cargar y en cada cambio de hash.
    async function handleRouting() {
        const ruta = window.location.hash || '#/login';

        // #/logout: lo usan los botones "Cerrar Sesión" de las demás páginas.
        if (ruta === '#/logout') {
            try { await llamarApi('logout'); } catch (e) { /* la sesión local se limpia igual */ }
            state.isAuthenticated = false;
            state.usuarioActual = null;
            limpiarSesionLocal();
            if (window.LocalDB) window.LocalDB.logout();
            window.location.hash = '#/login';
            return;
        }

        // GUARDIÁN DE RUTAS: con sesión activa no tiene sentido ver login/registro.
        if (state.isAuthenticated) {
            entrarAlSitio(state.usuarioActual);
            return;
        }

        // Cualquier otra ruta desconocida regresa al login.
        if (ruta !== '#/login' && ruta !== '#/registro') {
            window.location.hash = '#/login';
            return;
        }

        mostrarVista(ruta);
    }

    // Pregunta al servidor si ya hay sesión y, pase lo que pase, arranca el enrutador.
    async function checkActiveSession() {
        try {
            const result = await llamarApi('check_session');
            state.isAuthenticated = true;
            state.usuarioActual = result.data;
        } catch (e) {
            // Sin sesión en el servidor: ¿hay una sesión en modo local en este dispositivo?
            const local = window.LocalDB && window.LocalDB.sesion();
            if (local && e.sinBD) {
                state.isAuthenticated = true;
                state.usuarioActual = local;
            } else {
                limpiarSesionLocal();
                if (window.LocalDB) window.LocalDB.logout();
            }
        } finally {
            handleRouting();
        }
    }

    // Envía un formulario por fetch a la acción indicada. Deshabilita el botón
    // mientras espera (evita doble envío) y muestra el error si falla.
    async function enviarFormulario(form, action, alExito) {
        const boton = form.querySelector('button[type="submit"]');
        const textoOriginal = boton.textContent;
        boton.textContent = 'Procesando...';
        boton.disabled = true;

        try {
            // urlencoded en vez de FormData (multipart): la función serverless de Vercel
            // lo parsea sin librerías extra y api/auth.php lo lee igual en $_POST.
            const datos = new URLSearchParams(new FormData(form));
            let result;
            try {
                result = await llamarApi(action, { method: 'POST', body: datos });
            } catch (error) {
                // Sin base de datos en el servidor: cuentas y sesión se guardan en este dispositivo
                if (!error.sinBD || !window.LocalDB) throw error;
                result = await window.LocalDB[action](Object.fromEntries(new FormData(form)));
            }
            alExito(result);
        } catch (error) {
            mostrarMensaje(error.message, false);
        } finally {
            boton.textContent = textoOriginal;
            boton.disabled = false;
        }
    }

    function setupEvents() {
        // Las pestañas solo cambian el hash; el enrutador hace el resto.
        dom.tabs.forEach(tab => {
            tab.addEventListener('click', () => { window.location.hash = tab.dataset.route; });
        });

        // Registro: valida la fecha en el cliente y luego manda los datos al servidor.
        dom.formRegistro.addEventListener('submit', (e) => {
            e.preventDefault(); // evita la recarga de la página

            if (dom.nacimiento.value > obtenerFechaAyer()) {
                mostrarMensaje('¡La fecha de nacimiento no puede ser mayor a ayer!', false);
                return;
            }

            enviarFormulario(dom.formRegistro, 'registrar_usuario', (result) => {
                dom.formRegistro.reset();
                mostrarMensaje(result.message, true);
                window.location.hash = '#/login';
            });
        });

        // Login: si el servidor valida correo y contraseña, se actualiza el estado y se entra.
        dom.formLogin.addEventListener('submit', (e) => {
            e.preventDefault();

            enviarFormulario(dom.formLogin, 'login', (result) => {
                state.isAuthenticated = true;
                state.usuarioActual = result.data;
                dom.formLogin.reset();
                entrarAlSitio(result.data);
            });
        });

        window.addEventListener('hashchange', handleRouting);
    }

    // Inicialización de la aplicación.
    document.addEventListener('DOMContentLoaded', () => {
        dom.nacimiento.max = obtenerFechaAyer(); // la fecha de nacimiento no puede ser mayor a ayer
        setupEvents();
        checkActiveSession(); // Verifica si ya hay sesión y luego enruta
    });
})();
