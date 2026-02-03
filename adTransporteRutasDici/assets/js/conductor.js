// Variables globales
let map = null;
let markers = [];
let routeData = null;
let locationCoords = null;
let routeLines = []; // Para las líneas de la ruta

// Cargar coordenadas de ubicaciones
async function loadLocationCoords() {
    try {
        const response = await fetch('locations.json');
        const locationsArray = await response.json();
        
        // Convertir array a objeto para búsqueda más fácil
        locationCoords = {};
        locationsArray.forEach(loc => {
            locationCoords[loc.name] = { lat: loc.lat, lng: loc.lng };
        });
        
        console.log('✅ Coordenadas cargadas:', Object.keys(locationCoords).length, 'ubicaciones');
    } catch (error) {
        console.error('Error cargando coordenadas:', error);
        locationCoords = {};
    }
}

// Buscar coordenadas por nombre (búsqueda flexible)
function findCoordinates(locationName) {
    // Primero intentar búsqueda exacta
    if (locationCoords[locationName]) {
        return locationCoords[locationName];
    }
    
    // Búsqueda flexible: buscar si el nombre está contenido en alguna clave
    const normalizedSearch = locationName.toLowerCase().trim();
    
    for (const [key, coords] of Object.entries(locationCoords)) {
        const normalizedKey = key.toLowerCase();
        
        // Si el nombre buscado está contenido en la clave
        if (normalizedKey.includes(normalizedSearch)) {
            console.log(`✅ Coincidencia encontrada: "${locationName}" → "${key}"`);
            return coords;
        }
        
        // O si la clave está contenida en el nombre buscado
        if (normalizedSearch.includes(normalizedKey)) {
            console.log(`✅ Coincidencia encontrada: "${locationName}" → "${key}"`);
            return coords;
        }
    }
    
    return null;
}

// Inicializar mapa
function initMap() {
    // Centro de Venezuela
    const center = [8.0, -66.0];
    
    map = L.map('map').setView(center, 6);
    
    // Agregar capa de mapa
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18
    }).addTo(map);
    
    console.log('✅ Mapa inicializado');
}

// Limpiar líneas de ruta anteriores
function clearRouteLines() {
    routeLines.forEach(line => map.removeLayer(line));
    routeLines = [];
}

// Dibujar líneas de ruta usando OSRM
async function drawRouteLines(locations) {
    clearRouteLines();
    
    // Obtener coordenadas de ubicaciones que tienen coordenadas válidas
    const validLocations = locations
        .map(loc => ({
            ...loc,
            coords: findCoordinates(loc.name)
        }))
        .filter(loc => loc.coords);
    
    if (validLocations.length < 2) {
        console.warn('⚠️ No hay suficientes ubicaciones con coordenadas para dibujar ruta');
        return;
    }
    
    // Si la ruta incluye base, agregar Galpón Arabito al inicio
    let routeLocations = [...validLocations];
    if (routeData.includesBase) {
        const baseCoords = findCoordinates('Galpon Arabito');
        if (baseCoords) {
            console.log('✅ Agregando Centro de Distribución (Galpón Arabito) al inicio de la ruta');
            routeLocations.unshift({
                name: 'Galpón Arabito',
                coords: baseCoords,
                isBase: true
            });
        }
    }
    
    // Construir coordenadas para OSRM (formato: lng,lat;lng,lat;...)
    const osrmCoords = routeLocations.map(loc => `${loc.coords.lng},${loc.coords.lat}`).join(';');
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${osrmCoords}?overview=full&geometries=geojson`;
    
    console.log('🌐 Obteniendo ruta desde OSRM...');
    
    try {
        const response = await fetch(osrmUrl);
        const data = await response.json();
        
        if (data.code === 'Ok' && data.routes && data.routes[0]) {
            const route = data.routes[0];
            
            // Obtener geometría de la ruta (coordenadas reales por carretera)
            const geometry = route.geometry.coordinates;
            
            // Convertir coordenadas de [lng, lat] a [lat, lng] para Leaflet
            const routeCoords = geometry.map(coord => [coord[1], coord[0]]);
            
            // Dibujar línea de la ruta real por carretera
            const routeLine = L.polyline(routeCoords, {
                color: '#667eea',
                weight: 5,
                opacity: 0.8,
                smoothFactor: 1
            }).addTo(map);
            
            routeLines.push(routeLine);
            
            // Distancia OSRM en km
            const osrmDistance = route.distance / 1000;
            
            console.log('✅ Ruta OSRM dibujada. Distancia:', osrmDistance.toFixed(2), 'km');
            
            // Agregar marcadores de inicio y fin
            const startCoord = [routeLocations[0].coords.lat, routeLocations[0].coords.lng];
            const endCoord = [routeLocations[routeLocations.length - 1].coords.lat, routeLocations[routeLocations.length - 1].coords.lng];
            
            // Marcador de inicio (puede ser base o primera ubicación)
            const startLabel = routeLocations[0].isBase ? 'BASE' : 'INICIO';
            const startColor = routeLocations[0].isBase ? '#2196f3' : '#4caf50';
            
            L.marker(startCoord, {
                icon: L.divIcon({
                    className: 'route-marker',
                    html: `<div style="background: ${startColor}; color: white; padding: 5px 10px; border-radius: 15px; font-weight: bold; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">${startLabel}</div>`,
                    iconSize: [60, 30],
                    iconAnchor: [30, 15]
                })
            }).addTo(map);
            
            // Marcador de fin
            L.marker(endCoord, {
                icon: L.divIcon({
                    className: 'route-marker',
                    html: '<div style="background: #f44336; color: white; padding: 5px 10px; border-radius: 15px; font-weight: bold; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">FIN</div>',
                    iconSize: [60, 30],
                    iconAnchor: [30, 15]
                })
            }).addTo(map);
            
            // Si incluye base, agregar marcador especial para el centro de distribución
            if (routeData.includesBase && routeLocations[0].isBase) {
                L.marker(startCoord, {
                    icon: L.divIcon({
                        className: 'distribution-marker',
                        html: '<div style="background: #2196f3; color: white; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"><i class="fas fa-warehouse"></i></div>',
                        iconSize: [40, 40],
                        iconAnchor: [20, 20]
                    })
                }).addTo(map).bindPopup('<b>Centro de Distribución</b><br>Galpón Arabito<br><small>Punto de partida</small>');
            }
            
            return osrmDistance;
            
        } else {
            console.warn('⚠️ OSRM no pudo calcular la ruta, usando líneas rectas');
            return drawStraightLines(routeLocations);
        }
        
    } catch (error) {
        console.error('❌ Error al obtener ruta OSRM:', error);
        console.warn('⚠️ Usando líneas rectas como respaldo');
        return drawStraightLines(routeLocations);
    }
}

// Función de respaldo: dibujar líneas rectas
function drawStraightLines(validLocations) {
    const routeCoords = validLocations.map(loc => [loc.coords.lat, loc.coords.lng]);
    
    // Dibujar línea recta
    const routeLine = L.polyline(routeCoords, {
        color: '#ff9800',
        weight: 4,
        opacity: 0.7,
        dashArray: '10, 10',
        smoothFactor: 1
    }).addTo(map);
    
    routeLines.push(routeLine);
    
    // Calcular distancia lineal
    let totalDistance = 0;
    for (let i = 0; i < routeCoords.length - 1; i++) {
        const from = L.latLng(routeCoords[i]);
        const to = L.latLng(routeCoords[i + 1]);
        totalDistance += from.distanceTo(to) / 1000;
    }
    
    console.log('✅ Líneas rectas dibujadas. Distancia:', totalDistance.toFixed(2), 'km');
    
    // Agregar marcadores de inicio y fin
    if (routeCoords.length > 0) {
        L.marker(routeCoords[0], {
            icon: L.divIcon({
                className: 'route-marker',
                html: '<div style="background: #4caf50; color: white; padding: 5px 10px; border-radius: 15px; font-weight: bold; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">INICIO</div>',
                iconSize: [60, 30],
                iconAnchor: [30, 15]
            })
        }).addTo(map);
        
        L.marker(routeCoords[routeCoords.length - 1], {
            icon: L.divIcon({
                className: 'route-marker',
                html: '<div style="background: #f44336; color: white; padding: 5px 10px; border-radius: 15px; font-weight: bold; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">FIN</div>',
                iconSize: [60, 30],
                iconAnchor: [30, 15]
            })
        }).addTo(map);
    }
    
    return totalDistance;
}

// Agregar marcadores al mapa
function addMarkersToMap(locations) {
    console.log('📍 Agregando marcadores para', locations.length, 'ubicaciones');
    console.log('Ubicaciones:', locations);
    console.log('Coordenadas disponibles:', Object.keys(locationCoords).length);
    
    // Limpiar marcadores anteriores
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];
    
    const bounds = [];
    
    locations.forEach(location => {
        const coords = findCoordinates(location.name);
        
        if (!coords) {
            console.warn(`⚠️ No se encontraron coordenadas para: ${location.name}`);
            console.log('Coordenadas disponibles:', Object.keys(locationCoords));
            return;
        }
        
        console.log(`✅ Agregando marcador para ${location.name}:`, coords);
        
        // Color del marcador según estado
        const iconColor = location.status === 'delivered' ? 'green' : 'orange';
        
        // Crear icono personalizado
        const icon = L.divIcon({
            className: 'custom-marker',
            html: `
                <div style="
                    background: ${iconColor};
                    width: 30px;
                    height: 30px;
                    border-radius: 50%;
                    border: 3px solid white;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-weight: bold;
                    font-size: 16px;
                ">
                    ${location.status === 'delivered' ? '✓' : location.total}
                </div>
            `,
            iconSize: [30, 30],
            iconAnchor: [15, 15]
        });
        
        // Crear marcador
        const marker = L.marker([coords.lat, coords.lng], { icon })
            .addTo(map)
            .bindPopup(`
                <div style="text-align: center;">
                    <strong>${location.name}</strong><br>
                    <span style="color: ${iconColor};">
                        ${location.status === 'delivered' ? '✅ Entregado' : '📦 Pendiente'}
                    </span><br>
                    <small>${location.delivered}/${location.total} facturas</small>
                </div>
            `);
        
        markers.push(marker);
        bounds.push([coords.lat, coords.lng]);
    });
    
    // Ajustar vista del mapa para mostrar todos los marcadores
    if (bounds.length > 0) {
        console.log('📏 Ajustando vista del mapa para', bounds.length, 'puntos');
        map.fitBounds(bounds, { padding: [50, 50] });
    } else {
        console.error('❌ No se pudieron agregar marcadores - no hay coordenadas válidas');
    }
    
    console.log('✅ Marcadores agregados:', markers.length);
}

// Cargar ruta del conductor
async function loadConductorRoute() {
    try {
        const response = await fetch('api/get_conductor_route.php');
        const result = await response.json();
        
        if (!result.success) {
            showError(result.message);
            return;
        }
        
        if (!result.has_route) {
            showNoRoute();
            return;
        }
        
        routeData = result.route;
        renderRoute();
        
    } catch (error) {
        console.error('Error:', error);
        showError('Error al cargar la ruta');
    }
}

// Mostrar mensaje de sin ruta
function showNoRoute() {
    document.getElementById('loadingSection').style.display = 'none';
    document.getElementById('noRouteSection').style.display = 'block';
}

// Mostrar error
function showError(message) {
    document.getElementById('loadingSection').innerHTML = `
        <div style="text-align: center; padding: 40px;">
            <i class="fas fa-exclamation-triangle" style="font-size: 48px; color: #f44336;"></i>
            <h3 style="margin-top: 20px; color: #333;">${message}</h3>
            <button onclick="location.reload()" class="btn btn-primary" style="margin-top: 20px;">
                <i class="fas fa-redo"></i> Reintentar
            </button>
        </div>
    `;
}

// Renderizar ruta
async function renderRoute() {
    document.getElementById('loadingSection').style.display = 'none';
    document.getElementById('routeSection').style.display = 'block';
    
    // Renderizar progreso
    renderProgress();
    
    // Esperar un momento para que el DOM se actualice
    setTimeout(async () => {
        // Forzar que el mapa se redibuje correctamente
        if (map) {
            map.invalidateSize();
        }
        
        // Dibujar líneas de ruta (ahora con OSRM) - retorna distancia calculada
        const calculatedDistance = await drawRouteLines(routeData.locations);
        
        // Agregar marcadores al mapa
        addMarkersToMap(routeData.locations);
        
        // Mostrar información de distancias
        const routeInfoDiv = document.getElementById('routeInfo');
        if (routeInfoDiv) {
            routeInfoDiv.style.display = 'block';
            
            // Usar distancia de BD si existe, sino usar la calculada
            const linearDistanceKm = routeData.linear_distance !== null && routeData.linear_distance !== undefined 
                ? routeData.linear_distance 
                : calculatedDistance;
            const osrmDistanceKm = routeData.osrm_distance;
            
            console.log('📏 Distancias:', {
                bd_linear: routeData.linear_distance,
                bd_osrm: routeData.osrm_distance,
                calculada: calculatedDistance
            });
            
            document.getElementById('linearDistance').textContent = 
                linearDistanceKm !== null && linearDistanceKm !== undefined 
                    ? `${parseFloat(linearDistanceKm).toFixed(2)} km` 
                    : 'No disponible';
            
            document.getElementById('osrmDistance').textContent = 
                osrmDistanceKm !== null && osrmDistanceKm !== undefined 
                    ? `${parseFloat(osrmDistanceKm).toFixed(2)} km` 
                    : 'No disponible';
        }
    }, 100);
    
    // Renderizar lista de entregas
    renderDeliveries();
}

// Renderizar barra de progreso
function renderProgress() {
    const stats = routeData.stats;
    
    document.getElementById('progressBar').style.width = stats.progress + '%';
    document.getElementById('progressBar').textContent = stats.progress + '%';
    
    document.getElementById('deliveredCount').textContent = stats.deliveredInvoices;
    document.getElementById('totalCount').textContent = stats.totalInvoices;
    document.getElementById('locationsCount').textContent = 
        `${stats.deliveredLocations}/${stats.totalLocations}`;
}

// Renderizar lista de entregas
function renderDeliveries() {
    const container = document.getElementById('deliveriesList');
    container.innerHTML = '';
    
    // Ordenar: pendientes primero
    const sortedLocations = [...routeData.locations].sort((a, b) => {
        if (a.status === 'pending' && b.status === 'delivered') return -1;
        if (a.status === 'delivered' && b.status === 'pending') return 1;
        return 0;
    });
    
    sortedLocations.forEach((location, index) => {
        const card = document.createElement('div');
        card.className = `delivery-card ${location.status}`;
        
        // Escapar el nombre para usarlo en data attribute
        const locationNameEscaped = location.name.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        
        const invoicesList = location.invoices.map(invoice => `
            <div class="invoice-item ${invoice.status}">
                <div>
                    <span class="invoice-number">#${invoice.invoiceNumber || invoice.number || 'N/A'}</span>
                    <span style="color: #666; margin-left: 10px;">${invoice.clientName || 'Cliente'}</span>
                </div>
                <i class="fas fa-${invoice.status === 'delivered' ? 'check-circle' : 'clock'} invoice-status-icon ${invoice.status}"></i>
            </div>
        `).join('');
        
        card.innerHTML = `
            <div class="delivery-header">
                <div class="delivery-location">
                    <i class="fas fa-map-marker-alt"></i>
                    ${location.name}
                </div>
                <span class="delivery-status ${location.status}">
                    ${location.status === 'delivered' ? '✅ Entregado' : '📦 Pendiente'}
                </span>
            </div>
            <div class="delivery-invoices">
                ${invoicesList}
            </div>
            <div style="font-size: 13px; color: #666; margin-top: 8px;">
                <i class="fas fa-box"></i> ${location.delivered}/${location.total} facturas entregadas
            </div>
            ${location.status === 'pending' ? `
                <div class="delivery-actions">
                    <button class="btn btn-primary" data-location-name="${locationNameEscaped}">
                        <i class="fas fa-check"></i> Confirmar Entrega
                    </button>
                    <button class="btn btn-secondary" data-location-name="${locationNameEscaped}">
                        <i class="fas fa-map"></i> Ver en Mapa
                    </button>
                </div>
            ` : ''}
        `;
        
        // Agregar event listeners a los botones
        if (location.status === 'pending') {
            const confirmBtn = card.querySelector('.btn-primary');
            const mapBtn = card.querySelector('.btn-secondary');
            
            if (confirmBtn) {
                confirmBtn.addEventListener('click', function() {
                    const locationName = this.getAttribute('data-location-name')
                        .replace(/&quot;/g, '"')
                        .replace(/&#39;/g, "'");
                    confirmDelivery(locationName);
                });
            }
            
            if (mapBtn) {
                mapBtn.addEventListener('click', function() {
                    const locationName = this.getAttribute('data-location-name')
                        .replace(/&quot;/g, '"')
                        .replace(/&#39;/g, "'");
                    viewOnMap(locationName);
                });
            }
        }
        
        container.appendChild(card);
    });
}

// Ver ubicación en el mapa
function viewOnMap(locationName) {
    const coords = findCoordinates(locationName);
    if (coords) {
        map.setView([coords.lat, coords.lng], 13);
        
        // Abrir popup del marcador
        markers.forEach(marker => {
            const popup = marker.getPopup();
            if (popup && popup.getContent().includes(locationName)) {
                marker.openPopup();
            }
        });
        
        // Scroll al mapa
        document.getElementById('mapSection').scrollIntoView({ behavior: 'smooth' });
    }
}

// Confirmar entrega
function confirmDelivery(locationName) {
    const location = routeData.locations.find(loc => loc.name === locationName);
    
    if (!location) {
        alert('Ubicación no encontrada');
        return;
    }
    
    // Guardar locationName en variable global para evitar problemas con comillas
    window.currentDeliveryLocation = locationName;
    
    // Construir contenido del modal
    const content = `
        <div class="delivery-location-name">
            <i class="fas fa-map-marker-alt"></i>
            ${locationName}
        </div>
        
        <div class="delivery-summary">
            <div class="delivery-summary-item">
                <span>Total de facturas:</span>
                <strong>${location.total}</strong>
            </div>
            <div class="delivery-summary-item">
                <span>Pendientes:</span>
                <strong>${location.total - location.delivered}</strong>
            </div>
        </div>
        
        <p style="color: #666; margin-bottom: 15px;">
            Selecciona las facturas que fueron entregadas:
        </p>
        
        <div class="invoice-checkbox-list" id="invoiceCheckboxList">
            ${location.invoices.map(invoice => `
                <div class="invoice-checkbox-item" data-invoice-id="${invoice.id}" onclick="toggleInvoiceCheckbox(${invoice.id})">
                    <input 
                        type="checkbox" 
                        id="invoice_${invoice.id}" 
                        value="${invoice.id}"
                        ${invoice.status === 'delivered' ? 'checked disabled' : ''}
                        onclick="event.stopPropagation()"
                    >
                    <label for="invoice_${invoice.id}">
                        <div>
                            <strong>#${invoice.invoiceNumber || invoice.number || 'N/A'}</strong>
                            ${invoice.clientName ? `<br><small>${invoice.clientName}</small>` : ''}
                        </div>
                        <div>
                            ${invoice.status === 'delivered' 
                                ? '<span style="color: #4caf50;"><i class="fas fa-check-circle"></i> Entregado</span>' 
                                : '<span style="color: #ff9800;"><i class="fas fa-clock"></i> Pendiente</span>'}
                        </div>
                    </label>
                </div>
            `).join('')}
        </div>
        
        <div class="kilometraje-section">
            <div style="background: #e3f2fd; padding: 12px; border-radius: 8px; margin-bottom: 15px; border-left: 4px solid #2196f3;">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 5px;">
                    <i class="fas fa-info-circle" style="color: #2196f3; font-size: 18px;"></i>
                    <strong style="color: #1976d2;">Kilometraje Actual del Vehículo</strong>
                </div>
                <div style="font-size: 24px; font-weight: 700; color: #1565c0; margin-left: 28px;">
                    ${routeData.vehicle.kilometraje_carretera ? parseFloat(routeData.vehicle.kilometraje_carretera).toFixed(2) : '0.00'} km
                </div>
                <small style="color: #666; margin-left: 28px; display: block; margin-top: 5px;">
                    Este es el kilometraje de referencia del vehículo ${routeData.vehicle.placa}
                </small>
            </div>
            
            <label for="deliveryKilometraje">
                <i class="fas fa-tachometer-alt"></i> Ingresa el Kilometraje del Odómetro *
            </label>
            <input 
                type="number" 
                id="deliveryKilometraje" 
                placeholder="Ej: ${routeData.vehicle.kilometraje_carretera ? (parseFloat(routeData.vehicle.kilometraje_carretera) + 10).toFixed(2) : '50250'}"
                step="0.01"
                min="${routeData.vehicle.kilometraje_carretera || 0}"
                required
            >
            <small style="color: #666; display: block; margin-top: 5px;">
                <i class="fas fa-exclamation-triangle" style="color: #ff9800;"></i>
                El kilometraje debe ser mayor o igual a ${routeData.vehicle.kilometraje_carretera ? parseFloat(routeData.vehicle.kilometraje_carretera).toFixed(2) : '0.00'} km
            </small>
        </div>
        
        <div class="comments-section">
            <label for="deliveryComments">
                <i class="fas fa-comment"></i> Comentarios u observaciones (opcional)
            </label>
            <textarea 
                id="deliveryComments" 
                placeholder="Ej: Cliente no estaba, se dejó con el vecino..."
            ></textarea>
        </div>
        
        <div class="modal-actions">
            <button class="btn-cancel" onclick="closeConfirmDeliveryModal()">
                <i class="fas fa-times"></i> Cancelar
            </button>
            <button class="btn-confirm" id="confirmDeliveryBtn" onclick="submitDeliveryConfirmation()">
                <i class="fas fa-check"></i> Confirmar Entrega
            </button>
        </div>
    `;
    
    document.getElementById('confirmDeliveryContent').innerHTML = content;
    document.getElementById('confirmDeliveryModal').style.display = 'flex';
    
    // Actualizar estado de checkboxes
    updateConfirmButtonState();
}

// Toggle checkbox de factura
function toggleInvoiceCheckbox(invoiceId) {
    const checkbox = document.getElementById(`invoice_${invoiceId}`);
    if (checkbox && !checkbox.disabled) {
        checkbox.checked = !checkbox.checked;
        updateCheckboxItemStyle(invoiceId);
        updateConfirmButtonState();
    }
}

// Actualizar estilo visual del item
function updateCheckboxItemStyle(invoiceId) {
    const item = document.querySelector(`[data-invoice-id="${invoiceId}"]`);
    const checkbox = document.getElementById(`invoice_${invoiceId}`);
    
    if (item && checkbox) {
        if (checkbox.checked) {
            item.classList.add('checked');
        } else {
            item.classList.remove('checked');
        }
    }
}

// Actualizar estado del botón de confirmar
function updateConfirmButtonState() {
    const checkboxes = document.querySelectorAll('.invoice-checkbox-list input[type="checkbox"]:not(:disabled)');
    const checkedCount = Array.from(checkboxes).filter(cb => cb.checked).length;
    const confirmBtn = document.getElementById('confirmDeliveryBtn');
    
    if (confirmBtn) {
        confirmBtn.disabled = checkedCount === 0;
    }
}

// Enviar confirmación de entrega
async function submitDeliveryConfirmation() {
    const locationName = window.currentDeliveryLocation;
    
    if (!locationName) {
        alert('Error: No se pudo identificar la ubicación');
        return;
    }
    
    const checkboxes = document.querySelectorAll('.invoice-checkbox-list input[type="checkbox"]:checked:not(:disabled)');
    const invoiceIds = Array.from(checkboxes).map(cb => parseInt(cb.value));
    
    if (invoiceIds.length === 0) {
        alert('Debes seleccionar al menos una factura');
        return;
    }
    
    // Capturar y validar kilometraje
    const kilometrajeInput = document.getElementById('deliveryKilometraje');
    const kilometraje = parseFloat(kilometrajeInput.value);
    const kilometrajeReferencia = routeData.vehicle.kilometraje_carretera ? parseFloat(routeData.vehicle.kilometraje_carretera) : 0;
    
    if (!kilometraje || kilometraje <= 0) {
        alert('Debes ingresar un kilometraje válido mayor a 0');
        kilometrajeInput.focus();
        return;
    }
    
    // Validar que el kilometraje ingresado sea mayor o igual al de referencia
    if (kilometraje < kilometrajeReferencia) {
        alert(`El kilometraje ingresado (${kilometraje.toFixed(2)} km) no puede ser menor al kilometraje actual del vehículo (${kilometrajeReferencia.toFixed(2)} km).\n\nPor favor verifica el odómetro del vehículo.`);
        kilometrajeInput.focus();
        return;
    }
    
    const comments = document.getElementById('deliveryComments').value.trim();
    const confirmBtn = document.getElementById('confirmDeliveryBtn');
    
    // Deshabilitar botón y mostrar loading
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = '<span class="loading-spinner"></span> Confirmando...';
    
    try {
        const response = await fetch('api/confirm_delivery.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                routeId: routeData.id,
                invoiceIds: invoiceIds,
                locationName: locationName,
                comments: comments,
                kilometraje: kilometraje
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Actualizar datos locales
            routeData.invoices = result.updatedInvoices;
            
            // Actualizar kilometraje de referencia del vehículo para próximas entregas
            // El kilometraje ingresado se convierte en el nuevo kilometraje de referencia
            if (routeData.vehicle) {
                routeData.vehicle.kilometraje_carretera = kilometraje;
            }
            
            // Recalcular ubicaciones
            const locations = {};
            result.updatedInvoices.forEach(invoice => {
                const loc = invoice.location;
                if (!locations[loc]) {
                    locations[loc] = {
                        name: loc,
                        invoices: [],
                        total: 0,
                        delivered: 0,
                        status: 'pending'
                    };
                }
                
                locations[loc].invoices.push(invoice);
                locations[loc].total++;
                
                if (invoice.status === 'delivered') {
                    locations[loc].delivered++;
                }
                
                if (locations[loc].delivered === locations[loc].total) {
                    locations[loc].status = 'delivered';
                }
            });
            
            routeData.locations = Object.values(locations);
            routeData.stats = result.stats;
            
            // Cerrar modal
            closeConfirmDeliveryModal();
            
            // Mostrar mensaje de éxito
            showSuccessMessage(result.message);
            
            // Actualizar UI
            renderProgress();
            renderDeliveries();
            
            // Actualizar marcadores en el mapa
            addMarkersToMap(routeData.locations);
            
            // Si la ruta está completa, mostrar mensaje especial
            if (result.routeCompleted) {
                setTimeout(() => {
                    showRouteCompletedMessage();
                }, 1000);
            }
            
        } else {
            alert('Error: ' + result.message);
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fas fa-check"></i> Confirmar Entrega';
        }
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error al confirmar la entrega. Por favor intenta de nuevo.');
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = '<i class="fas fa-check"></i> Confirmar Entrega';
    }
}

// Cerrar modal
function closeConfirmDeliveryModal() {
    document.getElementById('confirmDeliveryModal').style.display = 'none';
}

// Mostrar mensaje de éxito
function showSuccessMessage(message) {
    const messageDiv = document.createElement('div');
    messageDiv.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background: #4caf50;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 10001;
        animation: slideInRight 0.3s ease;
    `;
    messageDiv.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`;
    document.body.appendChild(messageDiv);
    
    setTimeout(() => {
        messageDiv.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => messageDiv.remove(), 300);
    }, 3000);
}

// Mostrar mensaje de ruta completada
function showRouteCompletedMessage() {
    const messageDiv = document.createElement('div');
    messageDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 40px;
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.3);
        z-index: 10002;
        text-align: center;
        max-width: 400px;
    `;
    messageDiv.innerHTML = `
        <div style="font-size: 64px; color: #4caf50; margin-bottom: 20px;">
            <i class="fas fa-check-circle"></i>
        </div>
        <h2 style="color: #333; margin-bottom: 10px;">¡Ruta Completada!</h2>
        <p style="color: #666; margin-bottom: 20px;">
            Has completado todas las entregas de esta ruta exitosamente.
        </p>
        <button onclick="this.parentElement.remove()" style="
            background: #667eea;
            color: white;
            border: none;
            padding: 12px 30px;
            border-radius: 8px;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
        ">
            <i class="fas fa-thumbs-up"></i> Entendido
        </button>
    `;
    
    // Agregar overlay
    const overlay = document.createElement('div');
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        z-index: 10001;
    `;
    overlay.onclick = () => {
        overlay.remove();
        messageDiv.remove();
    };
    
    document.body.appendChild(overlay);
    document.body.appendChild(messageDiv);
}

// Agregar animaciones CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Cerrar sesión
async function logout() {
    if (confirm('¿Estás seguro que deseas cerrar sesión?')) {
        try {
            await fetch('api/conductor_logout.php');
            localStorage.removeItem('conductor_logged_in');
            localStorage.removeItem('conductor_data');
            window.location.href = 'conductor_login.html';
        } catch (error) {
            console.error('Error:', error);
            window.location.href = 'conductor_login.html';
        }
    }
}

// Inicializar al cargar la página
window.addEventListener('DOMContentLoaded', async () => {
    try {
        // Verificar sesión
        const response = await fetch('api/conductor_check_session.php');
        const result = await response.json();
        
        if (!result.logged_in) {
            window.location.href = 'conductor_login.html';
            return;
        }
        
        // Mostrar nombre del conductor
        document.getElementById('conductorName').textContent = result.conductor.nombre;
        
        // Cargar coordenadas
        await loadLocationCoords();
        
        // Inicializar mapa
        initMap();
        
        // Cargar ruta del conductor
        await loadConductorRoute();
        
    } catch (error) {
        console.error('Error:', error);
        showError('Error al inicializar la aplicación');
    }
});
