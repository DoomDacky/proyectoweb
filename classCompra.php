<?php

class Compra {
    public $id;
    public $pedido_id;
    public $fecha;
    public $articulos;
    public $total;
    public $estado;

    public function __construct(
        $id = null, $pedido_id = null, $fecha = null,
        $articulos = null, $total = null, $estado = null
    ) {
        $this->id = $id;
        $this->pedido_id = $pedido_id;
        $this->fecha = $fecha;
        $this->articulos = $articulos;
        $this->total = $total;
        $this->estado = $estado;
    }
}

?>
