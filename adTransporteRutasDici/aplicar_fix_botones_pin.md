# 🔧 Solución: Agregar Botones de PIN en Rutas Activas

## Problema

Los botones "Obtener PIN" no aparecen en las tarjetas de rutas activas porque la función `renderActiveRoutes()` está duplicada en el archivo `assets/js/app.js` y no se pudo modificar automáticamente.

## Solución Manual (5 minutos)

### Opción 1: Editar Manualmente (Recomendado)

1. **Abrir el archivo**: `assets/js/app.js`

2. **Buscar la función** `renderActiveRoutes()` (hay 2 ocurrencias: línea ~179 y línea ~3421)

3. **Reemplazar AMBAS funciones** con el código del archivo `fix_render_active_routes.js`

4. **Guardar el archivo**

5. **Recargar la página** (Ctrl + F5)

6. **Verificar**: Ahora deberías ver los botones "Obtener PIN" y "Ver Mapa" en cada tarjeta de ruta activa

---

### Opción 2: Usar Buscar y Reemplazar

1. **Abrir**: `assets/js/app.js` en tu editor de código

2. **Buscar** (Ctrl + F):
   ```javascript
   card.onclick = () => openRouteMap(route.id);
   ```

3. **Reemplazar** con:
   ```javascript
   // Eliminado: card.onclick = () => openRouteMap(route.id);
   ```

4. **Buscar**:
   ```javascript
   <div class="route-card-header">
   ```

5. **Reemplazar** con:
   ```javascript
   <div class="route-card-header" onclick="openRouteMap(${route.id})" style="cursor: pointer;">
   ```

6. **Buscar**:
   ```javascript
   <div class="route-card-body">
   ```

7. **Reemplazar** con:
   ```javascript
   <div class="route-card-body" onclick="openRouteMap(${route.id})" style="cursor: pointer;">
   ```

8. **Buscar**:
   ```javascript
               </div>
           </div>
       `;
       grid.appendChild(card);
   ```

9. **Reemplazar** con:
   ```javascript
               </div>
           </div>
           <div class="route-card-actions">
               <button class="btn btn-pin" onclick="event.stopPropagation(); generateRoutePin(${route.id})">
                   <i class="fas fa-key"></i> Obtener PIN
               </button>
               <button class="btn btn-info" onclick="event.stopPropagation(); openRouteMap(${route.id})">
                   <i class="fas fa-map"></i> Ver Mapa
               </button>
           </div>
       `;
       grid.appendChild(card);
   ```

10. **Hacer esto para AMBAS ocurrencias** de la función (líneas ~179 y ~3421)

11. **Guardar** y **recargar** la página

---

### Opción 3: Solución Rápida con Consola del Navegador

Si no quieres editar el archivo, puedes probar temporalmente desde la consola:

1. **Abrir tu sistema** en el navegador
2. **Ir a "Rutas Activas"**
3. **Abrir consola** (F12)
4. **Pegar y ejecutar**:

```javascript
// Redefinir función renderActiveRoutes con botones
function renderActiveRoutes() {
    const grid = document.getElementById('activeRoutesGrid');
    grid.innerHTML = '';

    const activeRoutes = rutas.filter(r => r.status === 'active');

    if (activeRoutes.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">No hay rutas activas en este momento.</p>';
        return;
    }

    activeRoutes.forEach(route => {
        const vehicle = vehiculos.find(v => v.id === route.vehicleId);
        const chofer = choferes.find(c => c.id === route.choferId);

        const totalInvoices = route.invoices.length;
        const deliveredInvoices = route.invoices.filter(i => i.status === 'delivered').length;
        const progress = Math.round((deliveredInvoices / totalInvoices) * 100);

        const card = document.createElement('div');
        card.className = 'route-card';

        card.innerHTML = `
            <div class="route-card-header" onclick="openRouteMap(${route.id})" style="cursor: pointer;">
                <h4>Ruta #${route.id.toString().slice(-4)}</h4>
                <span><i class="fas fa-chevron-right"></i></span>
            </div>
            <div class="route-card-body" onclick="openRouteMap(${route.id})" style="cursor: pointer;">
                <div class="route-stat">
                    <span>Vehículo:</span>
                    <span>${vehicle ? vehicle.placa : '???'}</span>
                </div>
                <div class="route-stat">
                    <span>Chofer:</span>
                    <span>${chofer ? chofer.nombre : '???'}</span>
                </div>
                <div class="route-stat">
                    <span>Destinos:</span>
                    <span>${deliveredInvoices}/${totalInvoices}</span>
                </div>
                <div class="route-progress-bar">
                    <div class="route-progress-fill" style="width: ${progress}%"></div>
                </div>
            </div>
            <div class="route-card-actions">
                <button class="btn btn-pin" onclick="event.stopPropagation(); generateRoutePin(${route.id})">
                    <i class="fas fa-key"></i> Obtener PIN
                </button>
                <button class="btn btn-info" onclick="event.stopPropagation(); openRouteMap(${route.id})">
                    <i class="fas fa-map"></i> Ver Mapa
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Renderizar de nuevo
renderActiveRoutes();
```

5. **Ahora deberías ver los botones**

⚠️ **Nota**: Esta solución es temporal. Al recargar la página, tendrás que ejecutar el código de nuevo. Para una solución permanente, usa la Opción 1 o 2.

---

## Verificación

Después de aplicar cualquiera de las opciones:

1. **Ir a "Rutas Activas"**
2. **Deberías ver** en cada tarjeta de ruta:
   - Botón **"🔑 Obtener PIN"** (morado)
   - Botón **"🗺️ Ver Mapa"** (azul)

3. **Hacer clic en "Obtener PIN"**:
   - Debe abrir un modal con el PIN de la ruta
   - Debe mostrar información de la ruta
   - Debe tener botones para copiar PIN y enlace

---

## Alternativa: Generar PIN desde Consola

Si los botones no aparecen, puedes generar el PIN manualmente:

1. **Crear una ruta activa**
2. **Anotar el ID de la ruta** (ej: 25)
3. **Abrir consola** (F12)
4. **Ejecutar**:
   ```javascript
   generateRoutePin(25)  // Reemplazar 25 con el ID de tu ruta
   ```
5. **Se abrirá el modal** con el PIN

---

## Resumen

**Problema**: Botones no aparecen porque función está duplicada
**Solución**: Editar manualmente `assets/js/app.js` (Opción 1 o 2)
**Alternativa**: Usar consola del navegador (Opción 3 - temporal)
**Tiempo**: 5 minutos

Una vez aplicado el fix, el sistema funcionará completamente y podrás:
- ✅ Ver botones "Obtener PIN" en rutas activas
- ✅ Generar PINs para compartir con conductores
- ✅ Usar el sistema de entregas remotas

---

**Archivo de referencia**: `fix_render_active_routes.js` (contiene el código correcto)
