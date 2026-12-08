# SP2 – Interfaz reactiva de perfiles (Uniformes Mariano's)

Resumen de lo agregado al proyecto en esta práctica. Todo el código nuevo o
modificado está marcado en los archivos con comentarios `NUEVO (SP2)` /
`MODIFICADO (SP2)` para facilitar la documentación. La base es la práctica
pasada (`SP1.4_web2`): mismas funciones, mismo flujo, adaptadas al proyecto.

## Archivos nuevos

| Archivo | Origen | Qué hace |
|---|---|---|
| `perfil.html` | `SP1.4_web2/index.html` | Página "Mi Perfil": SPA con dos vistas (`#/crear` y `#/galeria`) dentro del layout de Bootstrap del proyecto. |
| `CONTROLER/perfil.js` | `SP1.4_web2/js/apps.js` | Estado global (`state`), renderizado reactivo (`renderCard`), selector de logos (`initAvatarSelector`), guardado (`saveCardToServer`), galería (`loadGalleryData`) y enrutador por hash (`handleRouting`). |
| `CSS/perfil.css` | `SP1.4_web2/css/estilos.css` | Mismos estilos, anidados bajo `#app` para no chocar con Bootstrap 4 y con la paleta azul rey (`#004182`). |
| `api/guardar-perfil.php` | `SP1.4_web2/api/guardar-tarjeta.php` | Recibe el perfil por POST, le asigna `id` y `createdAt` y lo anexa a `api/perfiles-usuarios.json`. |
| `api/perfiles-usuarios.json` | — | Se genera solo al guardar el primer perfil (no se incluye en el repo). PHP necesita permiso de escritura en `api/`. |
| `img/escuelas/Escuela0.png … Escuela11.png` | Wikimedia Commons | 12 logos de escuelas/instituciones que se usan como foto de perfil. |
| `img/escuelas/creditos.json` | — | Nombre, nivel, fuente, licencia y autor de cada logo. |

## Archivos modificados

- `dashboard.html`, `kinder.html`, `primaria.html`, `secundaria.html`, `compras.html`:
  enlace **Mi Perfil** en la sección *Cuenta* de la barra lateral.

## Cambios respecto a la práctica pasada (SP1.4_web2)

1. **Foto de perfil = logo de escuela.** El arreglo `escuelas` en `perfil.js`
   sustituye al ciclo `for` sobre `Avatares0..11.png`. Al hacer clic se guarda
   `avatarUrl` y también `escuela` (nombre) en el estado.
2. **Campos nuevos en el estado:** `escuela`, `nivel` (select con las mismas
   opciones que el registro de `login.html`) y `usuario` (nickname tomado de
   `localStorage.usuarioLogueado`, igual que en `tienda.js`).
3. **Tarjeta:** además de nombre y biografía muestra la escuela y una etiqueta
   con el nivel; en la galería también quién la creó y cuándo.
4. **GitHub eliminado:** el bloque "Autocompletar desde GitHub" y la función
   `fetchGitHubData` se quitaron porque no aplican a una tienda de uniformes
   (marcado como `ELIMINADO (SP2)` en HTML, JS y CSS).
5. **PHP:** el campo POST se llama `datos_perfil`, el archivo es
   `perfiles-usuarios.json`, y se valida que `avatarUrl` sea un logo de
   `img/escuelas/`.

## Probar

Con Apache: `http://localhost/NuevoProyecto/perfil.html`
(o `php -S localhost:8000` dentro de `NuevoProyecto/`).
