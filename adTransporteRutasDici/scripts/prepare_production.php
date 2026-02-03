<?php
/**
 * Script para preparar el sistema para producción
 * 
 * Este script limpia archivos de desarrollo y prepara el sistema
 * para ser desplegado en producción
 */

echo "========================================\n";
echo "PREPARANDO SISTEMA PARA PRODUCCIÓN\n";
echo "========================================\n\n";

$rootDir = dirname(__DIR__);
$filesToDelete = [];
$dirsToDelete = [];

// Archivos de desarrollo a eliminar
$developmentFiles = [
    // Scripts de test
    'test_*.php',
    'debug_*.php',
    'check_*.php',
    'verify_*.php',
    'listar_*.php',
    
    // Scripts de configuración local
    'cambiar_password_*.php',
    'generar_hash_password.php',
    'exportar_*.php',
    'importar_*.php',
    'setup_*.php',
    'crear_tabla_*.php',
    'migrar_*.php',
    'sincronizar_*.php',
    'ver_hash_*.php',
    
    // Archivos de Cloudflare Tunnel
    '*.bat',
    
    // Archivos temporales
    '*.tmp',
    '*.temp',
    '*.log',
    '*.bak',
    
    // Archivos específicos
    'diagnose_visual.js'
];

// Directorios de desarrollo a eliminar
$developmentDirs = [
    'backup_google_sheets',
    'Mapa/extracted',
    '.vscode',
    '.idea'
];

// Documentación de desarrollo a eliminar (mantener solo la esencial)
$developmentDocs = [
    'FIX_*.md',
    'RESUMEN_*.md',
    'CORRECCION_*.md',
    'SOLUCION_*.md',
    'TROUBLESHOOTING_*.md',
    'AUTO_*.md',
    'SYNC_*.md'
];

echo "1. Buscando archivos de desarrollo...\n";

// Buscar archivos por patrón
function findFilesByPattern($dir, $patterns) {
    $files = [];
    $iterator = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($dir, RecursiveDirectoryIterator::SKIP_DOTS)
    );
    
    foreach ($iterator as $file) {
        if ($file->isFile()) {
            $filename = $file->getFilename();
            $relativePath = str_replace($dir . DIRECTORY_SEPARATOR, '', $file->getPathname());
            
            foreach ($patterns as $pattern) {
                if (fnmatch($pattern, $filename) || fnmatch($pattern, $relativePath)) {
                    $files[] = $file->getPathname();
                    break;
                }
            }
        }
    }
    
    return $files;
}

// Encontrar archivos de desarrollo
$allPatterns = array_merge($developmentFiles, $developmentDocs);
$foundFiles = findFilesByPattern($rootDir, $allPatterns);

echo "   Encontrados " . count($foundFiles) . " archivos de desarrollo\n\n";

// Encontrar directorios de desarrollo
echo "2. Buscando directorios de desarrollo...\n";
$foundDirs = [];
foreach ($developmentDirs as $dir) {
    $fullPath = $rootDir . DIRECTORY_SEPARATOR . $dir;
    if (is_dir($fullPath)) {
        $foundDirs[] = $fullPath;
    }
}

echo "   Encontrados " . count($foundDirs) . " directorios de desarrollo\n\n";

// Mostrar archivos que serán eliminados
if (!empty($foundFiles)) {
    echo "3. Archivos que serán eliminados:\n";
    foreach ($foundFiles as $file) {
        $relativePath = str_replace($rootDir . DIRECTORY_SEPARATOR, '', $file);
        echo "   - $relativePath\n";
    }
    echo "\n";
}

// Mostrar directorios que serán eliminados
if (!empty($foundDirs)) {
    echo "4. Directorios que serán eliminados:\n";
    foreach ($foundDirs as $dir) {
        $relativePath = str_replace($rootDir . DIRECTORY_SEPARATOR, '', $dir);
        echo "   - $relativePath/\n";
    }
    echo "\n";
}

// Confirmar eliminación
echo "¿Deseas continuar con la eliminación? (y/N): ";
$handle = fopen("php://stdin", "r");
$line = fgets($handle);
fclose($handle);

if (trim(strtolower($line)) !== 'y') {
    echo "Operación cancelada.\n";
    exit(0);
}

echo "\n5. Eliminando archivos...\n";

// Eliminar archivos
$deletedFiles = 0;
foreach ($foundFiles as $file) {
    if (unlink($file)) {
        $deletedFiles++;
        $relativePath = str_replace($rootDir . DIRECTORY_SEPARATOR, '', $file);
        echo "   ✅ Eliminado: $relativePath\n";
    } else {
        $relativePath = str_replace($rootDir . DIRECTORY_SEPARATOR, '', $file);
        echo "   ❌ Error eliminando: $relativePath\n";
    }
}

echo "\n6. Eliminando directorios...\n";

// Función para eliminar directorio recursivamente
function deleteDirectory($dir) {
    if (!is_dir($dir)) {
        return false;
    }
    
    $files = array_diff(scandir($dir), ['.', '..']);
    foreach ($files as $file) {
        $path = $dir . DIRECTORY_SEPARATOR . $file;
        if (is_dir($path)) {
            deleteDirectory($path);
        } else {
            unlink($path);
        }
    }
    
    return rmdir($dir);
}

// Eliminar directorios
$deletedDirs = 0;
foreach ($foundDirs as $dir) {
    if (deleteDirectory($dir)) {
        $deletedDirs++;
        $relativePath = str_replace($rootDir . DIRECTORY_SEPARATOR, '', $dir);
        echo "   ✅ Eliminado: $relativePath/\n";
    } else {
        $relativePath = str_replace($rootDir . DIRECTORY_SEPARATOR, '', $dir);
        echo "   ❌ Error eliminando: $relativePath/\n";
    }
}

echo "\n7. Verificando archivos de configuración...\n";

// Verificar archivos necesarios para producción
$requiredFiles = [
    '.env.example',
    'config/database.example.php',
    'README.md',
    'DEPLOYMENT.md',
    '.gitignore',
    '.htaccess'
];

$missingFiles = [];
foreach ($requiredFiles as $file) {
    if (!file_exists($rootDir . DIRECTORY_SEPARATOR . $file)) {
        $missingFiles[] = $file;
    }
}

if (empty($missingFiles)) {
    echo "   ✅ Todos los archivos de configuración están presentes\n";
} else {
    echo "   ⚠️  Faltan archivos de configuración:\n";
    foreach ($missingFiles as $file) {
        echo "      - $file\n";
    }
}

echo "\n========================================\n";
echo "LIMPIEZA COMPLETADA\n";
echo "========================================\n\n";

echo "Resumen:\n";
echo "- Archivos eliminados: $deletedFiles\n";
echo "- Directorios eliminados: $deletedDirs\n";
echo "- Archivos de configuración: " . (empty($missingFiles) ? "✅ Completos" : "⚠️ Incompletos") . "\n\n";

echo "Próximos pasos:\n";
echo "1. Revisar que .gitignore esté configurado correctamente\n";
echo "2. Verificar que README.md tenga la información correcta\n";
echo "3. Configurar variables de entorno en .env\n";
echo "4. Subir a GitHub y desplegar en Namecheap\n\n";

echo "¡Sistema listo para producción! 🚀\n";
?>