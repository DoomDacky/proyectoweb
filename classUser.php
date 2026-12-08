<?php

class User {
    public $id;
    public $nombre_completo;
    public $fecha_nacimiento;
    public $nivel_educativo;
    public $municipio;
    public $telefono;
    public $correo_electronico;
    public $nickname;
    public $password;

    public function __construct(
        $id = null, $nombre_completo = null, $fecha_nacimiento = null,
        $nivel_educativo = null, $municipio = null, $telefono = null,
        $correo_electronico = null, $nickname = null, $password = null
    ) {
        $this->id = $id;
        $this->nombre_completo = $nombre_completo;
        $this->fecha_nacimiento = $fecha_nacimiento;
        $this->nivel_educativo = $nivel_educativo;
        $this->municipio = $municipio;
        $this->telefono = $telefono;
        $this->correo_electronico = $correo_electronico;
        $this->nickname = $nickname;
        $this->password = $password;
    }
}

?>
