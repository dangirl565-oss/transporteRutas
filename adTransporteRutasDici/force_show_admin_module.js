// Script para forzar la visualización del módulo admin-users
// Ejecutar en la consola del navegador (F12 → Console)

console.log('🔧 Forzando visualización del módulo admin-users...');

// 1. Obtener el módulo
const module = document.getElementById('admin-users');
console.log('Módulo encontrado:', module);

if (!module) {
    console.error('❌ No se encontró el módulo #admin-users');
} else {
    // 2. Verificar clases actuales
    console.log('Clases actuales:', module.className);
    
    // 3. Verificar estilos computados
    const styles = window.getComputedStyle(module);
    console.log('Display:', styles.display);
    console.log('Visibility:', styles.visibility);
    console.log('Opacity:', styles.opacity);
    console.log('Position:', styles.position);
    console.log('Z-index:', styles.zIndex);
    
    // 4. Forzar visualización
    module.classList.add('active');
    module.style.display = 'block';
    module.style.visibility = 'visible';
    module.style.opacity = '1';
    module.style.position = 'relative';
    module.style.zIndex = '10';
    
    console.log('✅ Estilos forzados aplicados');
    
    // 5. Verificar tabla
    const tbody = document.getElementById('adminUsersTableBody');
    console.log('Tabla encontrada:', tbody);
    console.log('Contenido de la tabla:', tbody ? tbody.innerHTML.substring(0, 200) : 'N/A');
    
    // 6. Verificar si hay otros módulos activos que puedan estar encima
    const allModules = document.querySelectorAll('.module');
    console.log('Total de módulos:', allModules.length);
    allModules.forEach((mod, index) => {
        const modStyles = window.getComputedStyle(mod);
        console.log(`Módulo ${index} (${mod.id}):`, {
            display: modStyles.display,
            zIndex: modStyles.zIndex,
            hasActive: mod.classList.contains('active')
        });
    });
}
