// ==========================================
// FIX: Reemplazar función renderActiveRoutes
// ==========================================
// Copia esta función y reemplaza AMBAS ocurrencias de renderActiveRoutes() en assets/js/app.js
// (líneas ~179 y ~3421)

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

        // Calculate progress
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
