<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

// Iniciar sesión
session_start();

// Destruir sesión
session_destroy();

// Respuesta
echo json_encode([
    'success' => true,
    'message' => 'Sesión cerrada correctamente'
]);
?>
