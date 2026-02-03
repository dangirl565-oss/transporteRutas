# Reportes PDF - Sistema de Distribución de Rutas

## 📄 Funcionalidad de Reportes PDF

El sistema ahora incluye la capacidad de generar reportes PDF detallados para cada ruta completada en el historial.

## 🎯 Características del Reporte

### Información Incluida
- **Información de la Ruta**: ID, estado, fechas de inicio y fin
- **Datos del Vehículo**: Placa, marca, modelo
- **Información del Chofer**: Nombre completo, cédula
- **Resumen Financiero**: Montos totales, entregados y pendientes
- **Estadísticas**: Total de facturas, entregadas, pendientes, porcentaje completado
- **Detalle de Facturas**: Número, ubicación, monto, estado, fecha de entrega
- **Eventos de la Ruta**: Cronología de eventos (descansos, averías, entregas, etc.)

### Diseño del Reporte
- **Diseño Profesional**: Header con branding del sistema
- **Información Organizada**: Secciones claramente definidas
- **Tablas Detalladas**: Datos estructurados y fáciles de leer
- **Estadísticas Visuales**: Tarjetas con métricas importantes
- **Responsive**: Se adapta para impresión en diferentes tamaños

## 🚀 Cómo Usar

### Acceder al Historial de Rutas
1. En el menú principal, hacer clic en **"Historial de Rutas"**
2. Se mostrarán todas las rutas completadas

### Generar Reporte PDF
1. En cada tarjeta de ruta completada, buscar el **botón rojo con icono PDF** 📄
2. Hacer clic en el botón PDF
3. Se abrirá una nueva ventana con el reporte
4. El navegador mostrará automáticamente el diálogo de impresión
5. Seleccionar **"Guardar como PDF"** para descargar el archivo

### Opciones de Impresión
- **Guardar como PDF**: Para archivo digital
- **Imprimir**: Para copia física
- **Configurar página**: Ajustar márgenes y orientación

## 🎨 Características Visuales

### Botón PDF
- **Color**: Rojo distintivo para fácil identificación
- **Icono**: FontAwesome PDF icon
- **Posición**: Esquina superior derecha de cada tarjeta
- **Hover Effect**: Animación al pasar el mouse
- **Responsive**: Se adapta a dispositivos móviles

### Reporte PDF
- **Header Profesional**: Logo y título del sistema
- **Información en Tarjetas**: Datos organizados visualmente
- **Tablas Estilizadas**: Bordes y colores alternados
- **Estados Coloreados**: Verde para entregado, rojo para pendiente
- **Footer Informativo**: Fecha de generación y instrucciones

## 🔧 Implementación Técnica

### Backend
- **Endpoint**: `/api/generate_route_report.php`
- **Método**: GET con parámetro `id`
- **Respuesta**: HTML optimizado para PDF
- **Datos**: Consulta completa de ruta con facturas y eventos

### Frontend
- **Función**: `generateRouteReport(routeId)`
- **API Service**: `ApiService.generateRouteReport()`
- **Integración**: Botón en cada tarjeta del historial

### Estilos CSS
- **Responsive Design**: Media queries para diferentes tamaños
- **Print Styles**: Optimizado para impresión
- **Colores**: Esquema profesional azul y gris
- **Tipografía**: Arial para mejor legibilidad

## 📱 Compatibilidad

### Navegadores Soportados
- ✅ Chrome/Chromium
- ✅ Firefox
- ✅ Safari
- ✅ Edge
- ✅ Opera

### Dispositivos
- ✅ Desktop/Laptop
- ✅ Tablet
- ✅ Móvil (con ajustes responsive)

## 🛠️ Personalización

### Modificar Estilos del Reporte
Editar el archivo `/api/generate_route_report.php` en la sección de estilos CSS:

```css
.header { 
    text-align: center; 
    border-bottom: 2px solid #4a90e2; 
    /* Personalizar colores aquí */
}
```

### Agregar Información Adicional
Modificar la función `generateHTMLReport()` para incluir más datos:

```php
// Agregar nueva sección
echo '<div class="section">
    <h2>Nueva Sección</h2>
    <!-- Contenido adicional -->
</div>';
```

### Cambiar Formato de Fechas
Modificar las líneas de formateo de fecha:

```php
$startTime = date('d/m/Y H:i', (int)($routeData['startTime'] / 1000));
// Cambiar formato aquí: 'Y-m-d H:i:s', 'M j, Y', etc.
```

## 🔍 Solución de Problemas

### El botón PDF no aparece
- Verificar que la ruta esté marcada como 'completed'
- Revisar la consola del navegador para errores JavaScript
- Confirmar que los estilos CSS se hayan cargado

### Error al generar reporte
- Verificar que el ID de la ruta exista en la base de datos
- Comprobar permisos de archivo en el servidor
- Revisar logs de PHP para errores

### Reporte se ve mal al imprimir
- Usar la opción "Más configuraciones" en el diálogo de impresión
- Seleccionar "Guardar como PDF" en lugar de imprimir directamente
- Verificar que los estilos CSS de impresión estén activos

## 📈 Futuras Mejoras

### Posibles Extensiones
- [ ] Integración con TCPDF para PDFs nativos
- [ ] Gráficos y charts en los reportes
- [ ] Exportación a Excel
- [ ] Reportes consolidados de múltiples rutas
- [ ] Plantillas personalizables
- [ ] Firma digital del chofer
- [ ] Códigos QR para verificación

### Optimizaciones
- [ ] Cache de reportes generados
- [ ] Compresión de imágenes
- [ ] Lazy loading de datos
- [ ] Batch processing para múltiples reportes

## 📞 Soporte

Para problemas con la generación de reportes PDF:
1. Verificar que JavaScript esté habilitado
2. Comprobar la conexión a internet
3. Revisar permisos del navegador para ventanas emergentes
4. Contactar al administrador del sistema si persisten los problemas

---

**Funcionalidad implementada exitosamente** ✅
*Cada ruta en el historial ahora tiene su botón PDF para generar reportes detallados*