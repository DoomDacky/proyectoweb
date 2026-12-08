-- Base de datos para el proyecto Uniformes Mariano's
-- Ejecuta este script en MySQL (phpMyAdmin o consola) antes de usar el sitio.

CREATE DATABASE IF NOT EXISTS uniformes_marianos
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE uniformes_marianos;

-- Tabla de usuarios (registro y login)
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre_completo     VARCHAR(150) NOT NULL,
    fecha_nacimiento    DATE,
    nivel_educativo     VARCHAR(50),
    municipio           VARCHAR(50),
    telefono            VARCHAR(20),
    correo_electronico  VARCHAR(150) NOT NULL,
    nickname            VARCHAR(50) NOT NULL,
    password            VARCHAR(255) NOT NULL
);

-- Tabla del historial de compras (se muestra en compras.html)
CREATE TABLE IF NOT EXISTS compras (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id   VARCHAR(20)  NOT NULL,
    fecha       VARCHAR(30)  NOT NULL,
    articulos   VARCHAR(255) NOT NULL,
    total       VARCHAR(30)  NOT NULL,
    estado      VARCHAR(30)  NOT NULL
);

-- Datos de ejemplo para el historial de compras
INSERT INTO compras (pedido_id, fecha, articulos, total, estado) VALUES
('#PED-8924', '02 May 2026', '2x Camisa Polo Primaria Talla 10',        '$450.00 MXN', 'Entregado'),
('#PED-8945', '05 May 2026', '1x Pantalon Deportivo Secundaria Talla 14','$320.00 MXN', 'En Camino'),
('#PED-8500', '12 Ago 2025', '1x Sueter Escolar Kinder Talla 6',         '$280.00 MXN', 'Entregado');

-- Tabla de ventas (se llena desde el formulario de compra de cada nivel educativo)
CREATE TABLE IF NOT EXISTS ventas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario     VARCHAR(50)   NOT NULL,
    nivel       VARCHAR(50)   NOT NULL,
    modelo      VARCHAR(100)  NOT NULL,
    talla       VARCHAR(20)   NOT NULL,
    cantidad    INT           NOT NULL,
    precio      DECIMAL(10,2) NOT NULL,
    total       DECIMAL(10,2) NOT NULL,
    fecha       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
);
