// Carrito de compras: se guarda en localStorage, así sobrevive a recargas y funciona sin conexión.
// Expone window.Carrito para que lo usen tienda.js, pwa.js (contador) y carrito.html.
(() => {
    const CLAVE = 'carritoUniformes';

    function leer() {
        try {
            const items = JSON.parse(localStorage.getItem(CLAVE));
            return Array.isArray(items) ? items : [];
        } catch (e) {
            return [];
        }
    }

    function guardar(items) {
        try { localStorage.setItem(CLAVE, JSON.stringify(items)); } catch (e) {}
        window.dispatchEvent(new Event('carrito:cambio'));
    }

    // Agrega un artículo; si ya existe el mismo modelo en la misma talla, suma la cantidad.
    function agregar(item) {
        const items = leer();
        const cantidad = Math.max(1, parseInt(item.cantidad, 10) || 1);
        const existente = items.find(i => i.modelo === item.modelo && i.talla === item.talla);
        if (existente) {
            existente.cantidad += cantidad;
        } else {
            items.push({
                nivel: item.nivel,
                modelo: item.modelo,
                talla: item.talla,
                precio: parseFloat(item.precio) || 0,
                cantidad: cantidad
            });
        }
        guardar(items);
    }

    function cambiarCantidad(indice, cantidad) {
        const items = leer();
        if (!items[indice]) return;
        items[indice].cantidad = Math.max(1, parseInt(cantidad, 10) || 1);
        guardar(items);
    }

    function quitar(indice) {
        const items = leer();
        items.splice(indice, 1);
        guardar(items);
    }

    function vaciar() { guardar([]); }

    function totalPiezas() { return leer().reduce((s, i) => s + i.cantidad, 0); }

    function total() { return leer().reduce((s, i) => s + i.precio * i.cantidad, 0); }

    window.Carrito = { leer, agregar, cambiarCantidad, quitar, vaciar, totalPiezas, total };
})();
