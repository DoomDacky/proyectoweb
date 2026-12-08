// Registro del service worker (PWA) + enlace "Carrito" con contador en la barra de navegación.
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js')
            .then(reg => console.log('Service Worker registrado', reg.scope))
            .catch(err => console.error('Error al registrar Service Worker', err));
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const lista = document.querySelector('nav .navbar-nav.ml-auto');
    if (!lista || !window.Carrito) return;

    const li = document.createElement('li');
    li.className = 'nav-item mr-lg-2 mb-2 mb-lg-0';
    li.innerHTML = '<a class="btn btn-warning font-weight-bold" href="carrito.html">' +
        '🛒 Carrito <span class="badge badge-dark" id="carrito-contador">0</span></a>';
    lista.insertBefore(li, lista.firstChild);

    const actualizar = () => {
        document.getElementById('carrito-contador').textContent = window.Carrito.totalPiezas();
    };
    actualizar();
    window.addEventListener('carrito:cambio', actualizar);
    window.addEventListener('storage', actualizar); // otra pestaña modificó el carrito
});
