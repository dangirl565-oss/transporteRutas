<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

// Iniciar sesión
session_start();

// Verificar si hay sesión activa
if (isset($_SESSION['conductor_logged_in']) && $_SESSION['conductor_logged_in'] === true) {
    
    // Verificar timeout de sesión (30 minutos de inactividad)
    $timeout = 1800; // 30 minutos en segundos
    
    if (isset($_SESSION['login_time']) && (time() - $_SESSION['login_time']) > $timeout) {
        // Sesión expirada
        session_destroy();
        echo json_encode([
            'success' => false,
            'logged_in' => false,
            'message' => 'Sesión expirada'
        ]);
        exit;
    }
    
    // Actualizar tiempo de actividad
    $_SESSION['login_time'] = time();
    
    // Sesión válida
    echo json_encode([
        'success' => true,
        'logged_in' => true,
        'conductor' => [
            'id' => $_SESSION['conductor_id'],
            'nombre' => $_SESSION['conductor_nombre'],
            'cedula' => $_SESSION['conductor_cedula']
        ]
    ]);
    
} else {
    // No hay sesión activa
    echo json_encode([
        'success' => false,
        'logged_in' => false,
        'message' => 'No hay sesión activa'
    ]);
}
?>
