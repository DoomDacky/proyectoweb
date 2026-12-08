<?php

class Venta {
    public $id;
    public $usuario;
    public $nivel;
    public $modelo;
    public $talla;
    public $cantidad;
    public $precio;
    public $total;
    public $fecha;

    public function __construct(
        $id = null, $usuario = null, $nivel = null, $modelo = null,
        $talla = null, $cantidad = null, $precio = null, $total = null, $fecha = null
    ) {
        $this->id = $id;
        $this->usuario = $usuario;
        $this->nivel = $nivel;
        $this->modelo = $modelo;
        $this->talla = $talla;
        $this->cantidad = $cantidad;
        $this->precio = $precio;
        $this->total = $total;
        $this->fecha = $fecha;
    }
}

?>
