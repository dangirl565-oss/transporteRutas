// Verificar sesión de administrador al cargar la página
async function checkAdminSession() {
    console.log('🔐 Verificando sesión de administrador...');
    try {
        const response = await fetch('api/admin_check_session.php');
        const result = await response.json();
        
        console.log('📋 Resultado de sesión:', result);
        
        if (!result.logged_in) {
            console.log('❌ No hay sesión activa, redirigiendo a login...');
            // Redirigir al login
            window.location.href = 'admin_login.html';
        } else {
            console.log('✅ Sesión activa:', result.user.username);
            // Actualizar UI con información del usuario
            // Opcional: Mostrar nombre del usuario en la UI
        }
    } catch (error) {
        console.error('❌ Error checking session:', error);
        window.location.href = 'admin_login.html';
    }
}

// Cerrar sesión
async function logoutAdmin() {
    if (!confirm('¿Estás seguro de que deseas cerrar sesión?')) {
        return;
    }
    
    try {
        await fetch('api/admin_logout.php');
        window.location.href = 'admin_login.html';
    } catch (error) {
        console.error('Error logging out:', error);
        window.location.href = 'admin_login.html';
    }
}

// Verificar sesión al cargar
document.addEventListener('DOMContentLoaded', () => {
    checkAdminSession();
});
