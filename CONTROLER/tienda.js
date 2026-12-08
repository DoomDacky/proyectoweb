// Logica de la tienda: abre el formulario y agrega el modelo elegido al carrito de compras

// Muestra el nombre del usuario logueado en el encabezado
var usuario = localStorage.getItem("usuarioLogueado");
if (usuario) {
    document.getElementById("header-user-name").innerText = "Bienvenido, " + usuario;
}

// Cuando el usuario presiona "Comprar" en una tarjeta, llenamos el formulario del modal
function abrirCompra(boton) {
    // Leemos la informacion del modelo desde los atributos data-* del boton
    var nivel  = boton.getAttribute("data-nivel");
    var modelo = boton.getAttribute("data-modelo");
    var precio = boton.getAttribute("data-precio");

    // Pasamos esos datos a los campos (ocultos y visibles) del formulario
    document.getElementById("venta-nivel").value  = nivel;
    document.getElementById("venta-modelo").value = modelo;
    document.getElementById("venta-precio").value = precio;
    document.getElementById("venta-usuario").value = usuario ? usuario : "Invitado";

    // Texto informativo para el usuario
    document.getElementById("modeloSeleccionado").innerText = modelo;
    document.getElementById("precioSeleccionado").innerText = "$" + precio + ".00 MXN";

    // Reiniciamos cantidad y total
    document.getElementById("venta-cantidad").value = 1;
    actualizarTotal();

    // Abrimos el modal de Bootstrap
    $("#modalCompra").modal("show");
}

// Recalcula el total (precio x cantidad) cada vez que cambia la cantidad
function actualizarTotal() {
    var precio   = parseFloat(document.getElementById("venta-precio").value) || 0;
    var cantidad = parseInt(document.getElementById("venta-cantidad").value) || 1;
    if (cantidad < 1) {
        cantidad = 1;
        document.getElementById("venta-cantidad").value = 1;
    }
    var total = precio * cantidad;
    document.getElementById("totalCompra").innerText = "$" + total.toFixed(2) + " MXN";
}

// Listeners: se ejecutan cuando la pagina termina de cargar
document.addEventListener("DOMContentLoaded", function () {
    document.getElementById("venta-cantidad").addEventListener("input", actualizarTotal);

    // Al enviar el formulario, el artículo se agrega al carrito (la compra se confirma en carrito.html)
    document.getElementById("formularioCompra").addEventListener("submit", function (event) {
        event.preventDefault();

        var mensaje = document.getElementById("mensajeCompra");

        window.Carrito.agregar({
            nivel:    document.getElementById("venta-nivel").value,
            modelo:   document.getElementById("venta-modelo").value,
            talla:    document.getElementById("venta-talla").value,
            precio:   document.getElementById("venta-precio").value,
            cantidad: document.getElementById("venta-cantidad").value
        });

        document.getElementById("venta-talla").value = "";
        mensaje.innerHTML =
            '<div class="alert alert-success">Agregado al carrito. ' +
            '<a href="carrito.html" class="alert-link">Ver carrito</a></div>';
        setTimeout(function () {
            mensaje.innerHTML = "";
            $("#modalCompra").modal("hide");
        }, 1500);
    });
});
