// Function to find location coordinates with flexible matching
function findLocationCoords(locationName) {
    // First try exact match
    if (locationCoords[locationName]) {
        return locationCoords[locationName];
    }
    
    // Try case-insensitive exact match
    const exactMatch = Object.keys(locationCoords).find(key => 
        key.toLowerCase() === locationName.toLowerCase()
    );
    if (exactMatch) {
        return locationCoords[exactMatch];
    }
    
    // Try partial matching for complex names
    const partialMatch = Object.keys(locationCoords).find(key => {
        const keyLower = key.toLowerCase();
        const locationLower = locationName.toLowerCase();
        
        // Check if location name contains key words from the coordinate key
        const keyWords = keyLower.split(/[\s\n\r]+/).filter(word => word.length > 3);
        const locationWords = locationLower.split(/[\s\n\r]+/).filter(word => word.length > 3);
        
        // If location name contains most key words, it's a match
        const matchingWords = keyWords.filter(keyWord => 
            locationWords.some(locWord => 
                locWord.includes(keyWord) || keyWord.includes(locWord)
            )
        );
        
        return matchingWords.length >= Math.min(2, keyWords.length);
    });
    
    if (partialMatch) {
        console.log(`✓ Found partial match for "${locationName}": "${partialMatch}"`);
        return locationCoords[partialMatch];
    }
    
    // Try matching by city name (last resort)
    const cityMatch = Object.keys(locationCoords).find(key => {
        const keyLower = key.toLowerCase();
        const locationLower = locationName.toLowerCase();
        
        // Common city names to check
        const cities = ['tocuyito', 'maracay', 'guacara', 'carora', 'elorza', 'bruzual', 'mantecal', 
                       'achaguas', 'san fernando', 'calabozo', 'valle la pascua', 'zaraza', 'anaco'];
        
        return cities.some(city => 
            keyLower.includes(city) && locationLower.includes(city)
        );
    });
    
    if (cityMatch) {
        console.log(`✓ Found city match for "${locationName}": "${cityMatch}"`);
        return locationCoords[cityMatch];
    }
    
    console.warn(`⚠️ No coordinates found for location: "${locationName}"`);
    console.log('Available locations:', Object.keys(locationCoords).slice(0, 10), '...');
    return null;
}

// Variables globales
let choferes = [];
let vehiculos = [];
let rutas = [];
let kmzPoints = [];
let availableTransfers = []; // New: Transfer invoices
let currentEditingChofer = null;
let currentEditingVehiculo = null;
let currentDisablingChofer = null;
let currentDisablingVehiculo = null;

// New: Temporary storage for route creation
let tempInvoices = [];
let currentRouteVehicle = null;

// New: Map Coords approx for Venezuela locations (Simple display)
// ==========================================
// MAP & VISUALIZATION HELPERS (LEAFLET VERSION)
// ==========================================

// Real Coordinates for Venezuela Cities (Approx Lat, Lng)
const locationCoords = {
    "Elorza": { lat: 7.0620, lng: -69.4980 },
    "Bruzual": { lat: 7.9150, lng: -69.3250 },
    "Mantecal": { lat: 7.5560, lng: -69.1360 },
    "El Saman": { lat: 7.9333, lng: -68.7167 },
    "Achaguas": { lat: 7.4600, lng: -68.2260 },
    "San Fernando 1": { lat: 7.8878, lng: -67.4724 },
    "San Fernando 2": { lat: 7.8900, lng: -67.4700 },
    "San Fernando 3": { lat: 7.9000, lng: -67.4650 },
    "Camaguan": { lat: 8.1220, lng: -67.6020 },
    "Calabozo": { lat: 8.9240, lng: -67.4290 },
    "San Juan de los Morros 1": { lat: 9.9115, lng: -67.3538 },
    "San Juan de los Morros 2": { lat: 9.9200, lng: -67.3600 },
    "San sebastia": { lat: 9.9458, lng: -67.1772 }, // San Sebastian de los Reyes
    "Altagracia": { lat: 9.8601, lng: -66.3813 }, // Altagracia de Orituco
    "El sombrero": { lat: 9.3800, lng: -67.0550 },
    "Valle la Pascua 1": { lat: 9.2155, lng: -66.0097 },
    "Valle la Pascua 2": { lat: 9.2200, lng: -66.0100 },
    "Zaraza": { lat: 9.3500, lng: -65.3245 },
    "Pariaguan": { lat: 8.8475, lng: -64.7061 },
    "Anaco": { lat: 9.4300, lng: -64.4700 },
    "Aragua Barcelona": { lat: 9.4500, lng: -64.8300 },
    "Cantaura": { lat: 9.3000, lng: -64.3500 },
    "Punta de mata": { lat: 9.6833, lng: -63.6000 },
    "Maracay": { lat: 10.2469, lng: -67.5958 },
    "Guacara": { lat: 10.2289, lng: -67.8767 },
    "Tocuyito": { lat: 10.1246, lng: -68.0496 },
    "Tinaquillo": { lat: 9.9167, lng: -68.3000 },
    "San carlos": { lat: 9.6612, lng: -68.5827 },
    "Turen": { lat: 9.3333, lng: -69.0500 },
    "Carora": { lat: 10.1753, lng: -70.0828 }
};

let map = null;
let currentRouteLayerGroup = null;
let historyDetailMap = null; // Map instance for history detail modal

function initLeafletMap() {
    if (map) return; // Already initialized

    // Center on Venezuela
    map = L.map('venezuelaMap').setView([8.0, -66.0], 6);

    // 1. Satellite Layer (Esri World Imagery)
    const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri',
        maxNativeZoom: 17,
        maxZoom: 19
    });

    // 2. Labels for Satellite
    const labelsLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Labels &copy; Esri',
        maxZoom: 19
    });

    // Group Satellite + Labels
    const satelliteGroup = L.layerGroup([satelliteLayer, labelsLayer]);

    // 3. Street/2D Map (Esri World Street Map) - for "Mapa 2D" view
    const streetLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 19
    });

    // Default to Satellite
    satelliteGroup.addTo(map);

    // Layer Control
    const baseMaps = {
        "Vista Satelital": satelliteGroup,
        "Mapa 2D (Calles)": streetLayer
    };

    L.control.layers(baseMaps).addTo(map);

    currentRouteLayerGroup = L.layerGroup().addTo(map);

    // Map Click for Events
    map.on('click', function (e) {
        if (!isPickingLocation) return;

        // Use LatLng for events now
        const coords = { lat: e.latlng.lat, lng: e.latlng.lng };
        openEventModal(coords);

        isPickingLocation = false;
        document.getElementById('venezuelaMap').classList.remove('picking-location');
        showMessage('Ubicación seleccionada. Complete los detalles.', 'info');
    });
}

// --- Active Routes Dashboard ---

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
        card.onclick = () => openRouteMap(route.id);

        card.innerHTML = `
            <div class="route-card-header">
                <h4>Ruta #${route.id.toString().slice(-4)}</h4>
                <span><i class="fas fa-chevron-right"></i></span>
            </div>
            <div class="route-card-body">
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
        `;
        grid.appendChild(card);
    });
}

// --- Map Logic & Gameplay ---

let currentRouteId = null;

async function openRouteMap(routeId) {
    currentRouteId = routeId;
    document.getElementById('activeRoutesScreen').style.display = 'none';
    document.getElementById('routeMapScreen').style.display = 'block';

    // Recargar ruta desde la base de datos para obtener datos actualizados
    try {
        const response = await ApiService.getRuta(routeId);
        console.log('📥 Respuesta del API para ruta', routeId, ':', response);
        console.log('📥 Invoices en respuesta:', response ? response.invoices : 'no response');
        
        if (response) {
            // Actualizar ruta en el array local - USAR LOS DATOS TAL COMO VIENEN DEL API
            const index = rutas.findIndex(r => r.id === routeId);
            if (index !== -1) {
                rutas[index] = {
                    ...response,
                    id: parseInt(response.id),
                    vehicleId: parseInt(response.vehicleId),
                    choferId: parseInt(response.choferId),
                    invoices: Array.isArray(response.invoices) ? response.invoices : []
                };
                console.log('✅ Ruta recargada desde BD:', rutas[index]);
                console.log('✅ Invoices después de actualizar:', rutas[index].invoices);
            }
        }
    } catch (error) {
        console.error('Error reloading route:', error);
    }

    const route = rutas.find(r => r.id === routeId);
    if (!route) {
        console.error('❌ No se encontró la ruta:', routeId);
        return;
    }
    
    console.log('📍 Ruta a renderizar:', route);
    console.log('📍 Invoices a renderizar:', route.invoices);

    const vehicle = vehiculos.find(v => v.id === route.vehicleId);
    document.getElementById('mapRouteTitle').textContent = `Ruta: ${vehicle ? vehicle.placa : 'Unknown'}`;

    // Ensure KMZ is loaded before rendering
    if (kmzPoints.length === 0) {
        console.log('KMZ not loaded yet, loading now...');
        try {
            await loadKMZVisuals(map);
        } catch (e) {
            console.error('Failed to load KMZ before rendering route:', e);
        }
    }

    renderMapRoute(route);
}

// Delivery Modal
let currentDeliveryLocation = null;

function openDeliveryModal(locationName, pendingInvoices) {
    currentDeliveryLocation = locationName;
    const modal = document.getElementById('deliveryModal');
    document.getElementById('deliveryLocationName').textContent = locationName;

    const invoiceList = document.getElementById('deliveryInvoiceList');
    invoiceList.innerHTML = '';

    // Add "Select All" button if there are multiple invoices
    if (pendingInvoices.length > 1) {
        const selectAllContainer = document.createElement('div');
        selectAllContainer.className = 'select-all-container';
        selectAllContainer.innerHTML = `
            <button type="button" class="btn-select-all" onclick="toggleSelectAllInvoices()">
                Seleccionar todas
            </button>
        `;
        invoiceList.appendChild(selectAllContainer);
    }

    pendingInvoices.forEach(inv => {
        const item = document.createElement('div');
        item.className = 'invoice-checkbox-item';
        item.innerHTML = `
            <input type="checkbox" id="invoice_${inv.id}" value="${inv.id}" name="selectedInvoices">
            <label for="invoice_${inv.id}" class="invoice-checkbox-label">
                <span class="invoice-number">${inv.invoiceNumber || inv.number || 'N/A'}</span>
                <span class="invoice-amount">$${inv.amount.toFixed(2)}</span>
            </label>
        `;
        invoiceList.appendChild(item);
    });

    modal.classList.add('show');
}

function closeDeliveryModal() {
    document.getElementById('deliveryModal').classList.remove('show');
    currentDeliveryLocation = null;
}

// Función para seleccionar/deseleccionar todas las facturas
function toggleSelectAllInvoices() {
    const checkboxes = document.querySelectorAll('input[name="selectedInvoices"]');
    const selectAllBtn = document.querySelector('.btn-select-all');
    
    const allChecked = Array.from(checkboxes).every(cb => cb.checked);
    
    checkboxes.forEach(cb => {
        cb.checked = !allChecked;
    });
    
    selectAllBtn.textContent = allChecked ? 'Seleccionar todas' : 'Deseleccionar todas';
}

async function handleDeliverySubmit(e) {
    e.preventDefault();

    // Get all selected invoice IDs
    const selectedCheckboxes = document.querySelectorAll('input[name="selectedInvoices"]:checked');
    const selectedInvoiceIds = Array.from(selectedCheckboxes).map(cb => parseInt(cb.value));
    
    if (selectedInvoiceIds.length === 0) {
        showMessage('Debe seleccionar al menos una factura', 'warning');
        return;
    }

    try {
        const deliveryTime = Date.now();
        
        // Process each selected invoice
        for (const invoiceId of selectedInvoiceIds) {
            await ApiService.deliverInvoice(currentRouteId, invoiceId, deliveryTime);
        }

        // Update local data for all selected invoices
        const routeIndex = rutas.findIndex(r => r.id === currentRouteId);
        if (routeIndex !== -1) {
            selectedInvoiceIds.forEach(invoiceId => {
                const invoiceIndex = rutas[routeIndex].invoices.findIndex(i => i.id === invoiceId);
                if (invoiceIndex !== -1) {
                    rutas[routeIndex].invoices[invoiceIndex].status = 'delivered';
                    rutas[routeIndex].invoices[invoiceIndex].deliveryTime = deliveryTime;
                }
            });
        }

        // Refresh Map
        if (routeIndex !== -1) {
            renderMapRoute(rutas[routeIndex]);
        }

        closeDeliveryModal();
        
        const message = selectedInvoiceIds.length === 1 
            ? 'Factura entregada exitosamente' 
            : `${selectedInvoiceIds.length} facturas entregadas exitosamente`;
        showMessage(message, 'success');
        
    } catch (error) {
        console.error('Error delivering invoices:', error);
        showMessage('Error al entregar las facturas', 'error');
    }
}

async function concludeRoute() {
    if (!confirm('¿Está seguro de finalizar esta ruta? El tiempo total será registrado.')) return;

    try {
        const endTime = Date.now();
        
        // Get current route data for delay analysis and distance calculation
        const currentRoute = rutas.find(r => r.id === currentRouteId);
        if (currentRoute) {
            // Check for delays before completing
            const delayInfo = checkForDelays({
                ...currentRoute,
                endTime: endTime
            }, currentRoute.choferId);
            
            if (delayInfo.hasSignificantDelay) {
                // Show delay notification
                showDelayNotification(
                    `Ruta #${currentRouteId.toString().slice(-4)}: ${delayInfo.message}`,
                    currentRouteId
                );
            }
            
            // Calculate distances for the route
            const distances = calculateRouteDistances(currentRoute);
            
            // Update via API with distances
            await ApiService.completeRoute(currentRouteId, endTime, distances);
        } else {
            // Fallback if route not found locally
            await ApiService.completeRoute(currentRouteId, endTime);
        }

        // Update local data
        const routeIndex = rutas.findIndex(r => r.id === currentRouteId);
        if (routeIndex !== -1) {
            rutas[routeIndex].status = 'completed';
            rutas[routeIndex].endTime = endTime;
            
            // Update distances in local data if calculated
            if (currentRoute) {
                const distances = calculateRouteDistances(currentRoute);
                rutas[routeIndex].linearDistance = distances.linear;
                rutas[routeIndex].osrmDistance = distances.osrm;
            }
        }

        showMessage('¡Ruta completada! Gran trabajo.', 'success');
        backToActiveRoutes();
    } catch (error) {
        console.error('Error completing route:', error);
        showMessage('Error al completar la ruta', 'error');
    }
}

// Function to calculate route distances
function calculateRouteDistances(route) {
    if (!route.invoices || route.invoices.length === 0) {
        return { linear: 0, osrm: 0 };
    }

    // Base location (Galpon Arabito)
    const baseLocation = { lat: 10.1731814, lng: -67.9771828 };
    
    let totalLinearDistance = 0;
    let prevLocation = baseLocation;
    
    // Get unique locations from invoices
    const uniqueLocations = [];
    const seenLocations = [];
    
    route.invoices.forEach(invoice => {
        const location = invoice.location;
        if (location && !seenLocations.includes(location) && locationCoords[location]) {
            seenLocations.push(location);
            uniqueLocations.push(locationCoords[location]);
        }
    });
    
    // Calculate linear distance between consecutive locations
    uniqueLocations.forEach(location => {
        if (prevLocation) {
            const distance = calculateHaversineDistance(
                prevLocation.lat, 
                prevLocation.lng, 
                location.lat, 
                location.lng
            );
            totalLinearDistance += distance;
            prevLocation = location;
        }
    });
    
    // Estimate OSRM distance as 1.3x linear distance (typical road vs straight-line ratio)
    const estimatedOsrmDistance = totalLinearDistance * 1.3;
    
    return {
        linear: Math.round(totalLinearDistance * 100) / 100, // Round to 2 decimal places
        osrm: Math.round(estimatedOsrmDistance * 100) / 100
    };
}

// Haversine distance calculation function
function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of the earth in km
    const dLat = degToRad(lat2 - lat1);
    const dLon = degToRad(lon2 - lon1);
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) + 
              Math.cos(degToRad(lat1)) * Math.cos(degToRad(lat2)) * 
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const d = R * c; // Distance in km
    return d;
}

function degToRad(deg) {
    return deg * (Math.PI/180);
}

// Function to calculate route speed based on distance and time
function calculateRouteSpeed(route, distance) {
    // Default values
    const defaultResult = {
        speed: 0,
        displayText: "N/A",
        percentage: 0,
        barColor: "linear-gradient(90deg, #6b7280, #9ca3af)",
        cssClass: ""
    };

    // Get effective times (manual if available, otherwise original)
    const effectiveStartTime = route.manualStartTime || route.startTime;
    const effectiveEndTime = route.manualEndTime || route.endTime;

    // Check if we have the required data
    if (!effectiveStartTime || !effectiveEndTime || !distance || distance <= 0) {
        return defaultResult;
    }

    // Calculate time in hours
    const timeDiffMs = effectiveEndTime - effectiveStartTime;
    const timeHours = timeDiffMs / (1000 * 60 * 60); // Convert milliseconds to hours

    // Avoid division by zero
    if (timeHours <= 0) {
        return defaultResult;
    }

    // Calculate speed in km/h
    const speedKmh = distance / timeHours;

    // Determine display format, color, and CSS class based on speed
    let displayText, percentage, barColor, cssClass;

    if (speedKmh < 1) {
        // Very slow speeds - show in m/h or detailed format
        displayText = `${(speedKmh * 1000).toFixed(0)} m/h`;
        percentage = Math.min((speedKmh / 10) * 100, 100); // Scale for very low speeds
        barColor = "linear-gradient(90deg, #ef4444, #f87171)"; // Red for very slow
        cssClass = "slow";
    } else if (speedKmh < 30) {
        // Very slow speeds
        displayText = `${speedKmh.toFixed(1)} km/h`;
        percentage = Math.min((speedKmh / 80) * 100, 100);
        barColor = "linear-gradient(90deg, #ef4444, #f87171)"; // Red for slow
        cssClass = "slow";
    } else if (speedKmh < 50) {
        // Moderate speeds
        displayText = `${speedKmh.toFixed(1)} km/h`;
        percentage = Math.min((speedKmh / 80) * 100, 100);
        barColor = "linear-gradient(90deg, #f59e0b, #fbbf24)"; // Orange for moderate
        cssClass = "moderate";
    } else if (speedKmh < 80) {
        // Normal speeds
        displayText = `${speedKmh.toFixed(1)} km/h`;
        percentage = Math.min((speedKmh / 100) * 100, 100);
        barColor = "linear-gradient(90deg, #10b981, #34d399)"; // Green for normal
        cssClass = "normal";
    } else if (speedKmh < 120) {
        // Fast speeds
        displayText = `${speedKmh.toFixed(1)} km/h`;
        percentage = Math.min((speedKmh / 140) * 100, 100);
        barColor = "linear-gradient(90deg, #3b82f6, #60a5fa)"; // Blue for fast
        cssClass = "fast";
    } else {
        // Very fast speeds
        displayText = `${speedKmh.toFixed(0)} km/h`;
        percentage = 100;
        barColor = "linear-gradient(90deg, #8b5cf6, #a78bfa)"; // Purple for very fast
        cssClass = "very-fast";
    }

    // Log calculation details for debugging
    const timeSource = route.manualStartTime ? 'manual' : 'original';
    console.log(`Speed calculation for route ${route.id} (${timeSource} times):`, {
        distance: distance.toFixed(2) + ' km',
        timeHours: timeHours.toFixed(2) + ' h',
        averageSpeed: speedKmh.toFixed(1) + ' km/h',
        speedPercentage: percentage.toFixed(1) + '%',
        cssClass: cssClass,
        timeSource: timeSource
    });

    return {
        speed: speedKmh,
        displayText: displayText,
        percentage: Math.max(5, percentage), // Minimum 5% for visibility
        barColor: barColor,
        cssClass: cssClass
    };
}

function renderMapRoute(route) {
    console.log('🎯 renderMapRoute called with route:', route);
    console.log('🎯 Route invoices:', route.invoices);
    console.log('🎯 Invoices is array?', Array.isArray(route.invoices));
    console.log('🎯 Invoices length:', route.invoices ? route.invoices.length : 'undefined');
    
    // Ensure map is on
    initLeafletMap();

    // Leaflet fix: invalidate size in case container was hidden
    setTimeout(() => {
        if (map) map.invalidateSize();
    }, 100);



    // Use the KMZ Layer over Venezuela
    loadKMZVisuals(map);

    // 1. Update stats
    const pendingInvoices = route.invoices.filter(i => i.status === 'pending');
    const totalPendingAmount = pendingInvoices.reduce((sum, inv) => sum + inv.amount, 0);

    // document.getElementById('mapTotalInvoices').textContent = `Facturas: ${pendingInvoices.length}`;
    // document.getElementById('mapTotalAmount').textContent = `Monto: $${totalPendingAmount.toFixed(2)}`;

    renderTempInvoices();
    // 2. Render Sidebar Locations & Progress
    const locationsList = document.getElementById('routeLocationsList');
    if (locationsList) locationsList.innerHTML = '';

    const totalInv = route.invoices.length;
    const deliveredInv = route.invoices.filter(i => i.status === 'delivered').length;
    const progressPercent = totalInv === 0 ? 0 : Math.round((deliveredInv / totalInv) * 100);

    if (document.getElementById('gameProgressPercent'))
        document.getElementById('gameProgressPercent').textContent = `${progressPercent}% Completado`;

    const progressBar = document.getElementById('gameProgressBar');
    if (progressBar) {
        progressBar.style.width = `${progressPercent}%`;
        if (progressPercent < 30) progressBar.style.background = 'linear-gradient(90deg, #ef4444, #f87171)';
        else if (progressPercent < 70) progressBar.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
        else progressBar.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    }

    // 3. Draw on Map
    currentRouteLayerGroup.clearLayers();

    // --- NODE COLLECTION LOGIC ---
    let historyNodes = [];
    let futureNodes = [];

    // Process Invoices
    route.invoices.forEach(inv => {
        const loc = findLocationCoords(inv.location);
        
        // Debug logging for TOCUYITO locations
        if (inv.location.toLowerCase().includes('tocuyito')) {
            console.log(`🔍 Processing TOCUYITO invoice:`, {
                location: inv.location,
                foundCoords: loc,
                availableKeys: Object.keys(locationCoords).filter(k => k.toLowerCase().includes('tocuyito'))
            });
        }

        // Render Sidebar Item
        const li = document.createElement('li');
        li.className = `route-location-item ${inv.status === 'delivered' ? 'completed' : ''}`;
        li.innerHTML = `
            <div>
                <strong>${inv.location}</strong>
                <br>
                <small>${inv.invoiceNumber || inv.number || 'N/A'} - $${inv.amount !== undefined ? inv.amount : 0}</small>
            </div>
            <div class="check-icon">
                <i class="fas ${inv.status === 'delivered' ? 'fa-check-circle' : 'fa-circle'}"></i>
            </div>
        `;
        if (locationsList) { locationsList.appendChild(li); }

        if (loc) {
            // Add Node
            const node = {
                lat: loc.lat,
                lng: loc.lng,
                type: 'invoice',
                data: inv,
                time: inv.deliveryTime || inv.deliveredAt || 0 // 0 if pending
            };

            if (inv.status === 'delivered') {
                historyNodes.push(node);
            } else {
                futureNodes.push(node);
            }

            // Draw Marker
            const markerColor = inv.status === 'delivered' ? 'green' : 'red';
            const marker = L.circleMarker([loc.lat, loc.lng], {
                color: markerColor,
                fillColor: markerColor,
                fillOpacity: 0.8,
                radius: 8
            }).addTo(currentRouteLayerGroup);

            marker.bindPopup(`<b>${inv.location}</b><br>Factura: ${inv.invoiceNumber || inv.number || 'N/A'}<br>Estado: ${inv.status}`);
            marker.on('click', () => {
                // Get all pending invoices for this location
                const locationInvoices = route.invoices.filter(i => 
                    i.location === inv.location && i.status === 'pending'
                );
                if (locationInvoices.length > 0) {
                    openDeliveryModal(inv.location, locationInvoices);
                } else {
                    showMessage('Todas las facturas de esta ubicación ya fueron entregadas', 'info');
                }
            });
        }
    });

    // Process Events
    if (route.events) {
        route.events.forEach(evt => {
            if (evt.coords && evt.coords.lat) {
                // Add Node
                const node = {
                    lat: evt.coords.lat,
                    lng: evt.coords.lng,
                    type: 'event',
                    data: evt,
                    time: evt.timestamp || Date.now() // Ensure it has a time
                };
                historyNodes.push(node);

                // Draw Marker
                const icon = L.divIcon({
                    className: 'custom-div-icon',
                    html: `<div style="background-color:orange; width:12px; height:12px; border-radius:50%; border:2px solid white; box-shadow: 0 0 4px black;"></div>`,
                    iconSize: [16, 16],
                    iconAnchor: [8, 8]
                });

                L.marker([evt.coords.lat, evt.coords.lng], { icon: icon })
                    .addTo(currentRouteLayerGroup)
                    .bindPopup(`<b>${evt.type}</b><br>${evt.description || ''}<br><small>${new Date(evt.timestamp).toLocaleTimeString()}</small>`);
            }
        });
    }

    // Sort History by Time
    historyNodes.sort((a, b) => a.time - b.time);

    // Combine Nodes for Path
    // Path = Start -> [History Nodes Sorted] -> [Future Nodes Ordered]
    // If we have a static start point, we might want to include it. 
    // For now assuming first history or future node implies start.

    const allNodes = [...historyNodes, ...futureNodes];
    const polylinePoints = allNodes.map(n => [n.lat, n.lng]);

    // Draw Polyline
    if (polylinePoints.length > 1) {
        // We can draw two lines: Completed (Solid) and Pending (Dashed)

        // 1. Full Path (Background/Future style)
        L.polyline(polylinePoints, {
            color: 'blue',
            weight: 3,
            opacity: 0.5,
            dashArray: '10, 10'
        }).addTo(currentRouteLayerGroup);

        // 2. Driven Path (History style)
        if (historyNodes.length > 1) {
            const historyPoints = historyNodes.map(n => [n.lat, n.lng]);
            // Connect last history to first future? 
            // It makes sense to show where we are currently (last history) -> next target.
            // But let's just highlight the "driven" path solid.
            L.polyline(historyPoints, {
                color: '#10b981', // Green
                weight: 4,
                opacity: 1
            }).addTo(currentRouteLayerGroup);

            // Connect current pos (last history) to next target (first future)
            if (futureNodes.length > 0) {
                const connector = [
                    [historyNodes[historyNodes.length - 1].lat, historyNodes[historyNodes.length - 1].lng],
                    [futureNodes[0].lat, futureNodes[0].lng]
                ];
                L.polyline(connector, {
                    color: 'blue', // or orange for "active segment"
                    weight: 3,
                    opacity: 0.8,
                    dashArray: '5, 10'
                }).addTo(currentRouteLayerGroup);
            }
        }
    }

    // Fit Bounds initially to points
    if (polylinePoints.length > 0) {
        map.fitBounds(L.latLngBounds(polylinePoints).pad(0.1));
    }

    // --- VISUALIZE OSRM ROUTE (Roads) ---
    // We construct the full coordinate string: Base -> Inv1 -> Inv2 ...
    // And fetch the geometry to draw over.
    drawOSRMRouteOnMap(route);

    const btnConclude = document.getElementById('btnConcludeRoute');
    btnConclude.disabled = route.invoices.some(i => i.status === 'pending');
}

async function loadKMZVisuals(map) {
    return new Promise(async (resolve, reject) => {
        try {
            console.log("Loading KMZ Visuals...");
            
            // Limpiar kmzPoints para evitar duplicados
            kmzPoints = [];
            
            // First, try to load locations from locations.json
            try {
                const jsonResponse = await fetch('api/get_kmz_points.php');
                const jsonData = await jsonResponse.json();
                
                if (jsonData.success && jsonData.points) {
                    console.log("Loading locations from locations.json...");
                    jsonData.points.forEach(point => {
                        if (point.name && point.lat && point.lng) {
                            const cleanName = point.name.trim();
                            // Update global locationCoords
                            locationCoords[cleanName] = { lat: point.lat, lng: point.lng };
                            
                            // Check if this is the Distribution Center "Galpon Arabito"
                            if (cleanName.toLowerCase().includes("galpon arabito") || 
                                cleanName.toLowerCase().includes("centro de distribucion") ||
                                cleanName.toLowerCase().includes("arabito") ||
                                cleanName.toLowerCase().includes("distribucion") ||
                                cleanName.toLowerCase().includes("base") ||
                                cleanName.toLowerCase().includes("almacen")) {
                                console.log("Distribution Center Detected:", cleanName, point);
                                // Ensure strict naming access
                                locationCoords['Galpon Arabito'] = { lat: point.lat, lng: point.lng };
                            }
                            
                            // Also push to kmzPoints list for dropdowns
                            kmzPoints.push({ name: cleanName, lat: point.lat, lng: point.lng });
                        }
                    });
                    
                    console.log(`✓ Loaded ${jsonData.points.length} locations from locations.json`);
                    console.log('All loaded locations:', Object.keys(locationCoords));
                    
                    // Debug: Show TOCUYITO related locations
                    const tocuyitoLocations = Object.keys(locationCoords).filter(key => 
                        key.toLowerCase().includes('tocuyito') || key.toLowerCase().includes('titanio')
                    );
                    console.log('🏪 TITANIO/TOCUYITO locations found:', tocuyitoLocations);
                    
                    // Check if TITANIO TOCUYITO was loaded
                    const tocuyitoKeys = Object.keys(locationCoords).filter(key => 
                        key.toLowerCase().includes('tocuyito') || key.toLowerCase().includes('titanio tocuyito')
                    );
                    if (tocuyitoKeys.length > 0) {
                        console.log('✓ TITANIO TOCUYITO locations found:', tocuyitoKeys);
                    }
                    
                    resolve();
                    return;
                }
            } catch (jsonError) {
                console.warn("Could not load from locations.json, falling back to KMZ:", jsonError);
            }
            
            // Fallback to KMZ loading
            fetch('api/get_kml_content.php')
                .then(response => {
                    if (!response.ok) throw new Error('Network response was not ok');
                    return response.text();
                })
                .then(kmlText => {
                    if (kmlText && typeof omnivore !== 'undefined') {
                        const runLayer = omnivore.kml.parse(kmlText);

                        runLayer.on('ready', function () {
                            console.log("KMZ Parsed. Extracting points...");
                            // Extract points to global store
                            this.eachLayer(function (layer) {
                                if (layer instanceof L.Marker && layer.feature && layer.feature.properties) {
                                    const name = layer.feature.properties.name;
                                    const latLng = layer.getLatLng();

                                    // Add to global coords if name exists
                                    if (name) {
                                        const cleanName = name.trim();
                                        // Update global locationCoords
                                        locationCoords[cleanName] = { lat: latLng.lat, lng: latLng.lng };

                                        // Check if this is the Distribution Center "Galpon Arabito"
                                        if (cleanName.toLowerCase().includes("galpon arabito") || 
                                            cleanName.toLowerCase().includes("centro de distribucion") ||
                                            cleanName.toLowerCase().includes("arabito") ||
                                            cleanName.toLowerCase().includes("distribucion") ||
                                            cleanName.toLowerCase().includes("base") ||
                                            cleanName.toLowerCase().includes("almacen")) {
                                            console.log("Distribution Center Detected:", cleanName, latLng);
                                            // Ensure strict naming access
                                            locationCoords['Galpon Arabito'] = { lat: latLng.lat, lng: latLng.lng };
                                        }

                                        // Also push to kmzPoints list for dropdowns
                                        kmzPoints.push({ name: cleanName, lat: latLng.lat, lng: latLng.lng });
                                    }
                                }
                            });

                            console.log(`✓ Extracted ${kmzPoints.length} points from KMZ.`);
                            console.log('All extracted points:', kmzPoints.map(p => p.name));

                            // Check if Galpon Arabito was detected
                            if (locationCoords['Galpon Arabito']) {
                                console.log('✓ Distribution Center loaded:', locationCoords['Galpon Arabito']);
                            } else {
                                console.warn('⚠️ Distribution Center (Galpon Arabito) not found in KMZ');
                                console.log('Available location names:', Object.keys(locationCoords));
                                
                                // Try to auto-detect distribution center from available points
                                const distributionKeys = Object.keys(locationCoords).filter(key => 
                                    key.toLowerCase().includes('arabito') || 
                                    key.toLowerCase().includes('distribucion') ||
                                    key.toLowerCase().includes('galpon') ||
                                    key.toLowerCase().includes('base') ||
                                    key.toLowerCase().includes('almacen')
                                );
                                
                                if (distributionKeys.length > 0) {
                                    const foundKey = distributionKeys[0];
                                    console.log(`✓ Auto-detected distribution center: ${foundKey}`);
                                    locationCoords['Galpon Arabito'] = locationCoords[foundKey];
                                }
                            }

                            // Refresh map route if a route is currently being shown
                            // This ensures that if the map rendered before KMZ loaded, it re-renders with new coords
                            if (currentRouteId) {
                                const route = rutas.find(r => r.id === currentRouteId);
                                if (route) renderMapRoute(route);
                            }

                            // Update distribution center status if modal is open
                            updateDistributionCenterStatus();

                            resolve(); // Resolve promise when KMZ is fully loaded
                        });

                        // Add the FULL KMZ layer to the map so the user can see their "exact map" (zones, lines, etc.)
                        runLayer.addTo(map);
                    } else {
                        console.warn("Omnivore missing or empty KML");
                        resolve(); // Resolve even if no KMZ to prevent hanging
                    }
                })
                .catch(e => {
                    console.error("Failed to load KMZ visual layer", e);
                    reject(e);
                });
        } catch (e) {
            console.error("Failed to load KMZ visual layer", e);
            reject(e);
        }
    });
}

// Fullscreen Toggle (Updated for Leaflet)
function toggleMapFullscreen() {
    const mapContainer = document.getElementById('venezuelaMap');
    const icon = document.getElementById('iconFullscreen');

    mapContainer.classList.toggle('fullscreen');

    if (mapContainer.classList.contains('fullscreen')) {
        icon.className = 'fas fa-compress';
        mapContainer.querySelector('.btn-fullscreen').title = 'Salir de Pantalla Completa';
    } else {
        icon.className = 'fas fa-expand';
        mapContainer.querySelector('.btn-fullscreen').title = 'Pantalla Completa';
    }

    // Leaflet needs to know container size changed
    if (map) {
        setTimeout(() => { map.invalidateSize(); }, 300);
    }
}

// Global Exports
window.switchModule = switchModule;
window.backToMenu = backToMenu;
window.openRouteAssignment = openRouteAssignment;
window.openActiveRoutes = openActiveRoutes;
window.openRouteHistory = openRouteHistory;
window.backToActiveRoutes = backToActiveRoutes;
window.openCreateRouteModal = openCreateRouteModal;
window.closeCreateRouteModal = closeCreateRouteModal;
window.addInvoiceTemp = addInvoiceTemp;
window.removeTempInvoice = removeTempInvoice;
window.handleCreateRouteSubmit = handleCreateRouteSubmit;
window.openRouteMap = openRouteMap;
window.concludeRoute = concludeRoute;
window.openDeliveryModal = openDeliveryModal;
window.closeDeliveryModal = closeDeliveryModal;
window.handleDeliverySubmit = handleDeliverySubmit;
window.toggleSelectAllInvoices = toggleSelectAllInvoices;
window.toggleMapFullscreen = toggleMapFullscreen;

// Debug function to test speed calculation
window.testSpeedCalculation = function() {
    console.log("=== TESTING SPEED CALCULATION ===");
    
    // Test case 1: Normal delivery route
    const testRoute1 = {
        id: 'test1',
        startTime: Date.now() - (2 * 60 * 60 * 1000), // 2 hours ago
        endTime: Date.now(),
        invoices: [
            { location: 'Maracay' },
            { location: 'Valencia' },
            { location: 'Caracas' }
        ]
    };
    
    const testDistance1 = 150; // 150 km
    const result1 = calculateRouteSpeed(testRoute1, testDistance1);
    console.log("Test 1 (150km in 2h):", result1);
    
    // Test case 2: Very slow delivery
    const testRoute2 = {
        id: 'test2',
        startTime: Date.now() - (8 * 60 * 60 * 1000), // 8 hours ago
        endTime: Date.now(),
        invoices: [{ location: 'Local delivery' }]
    };
    
    const testDistance2 = 50; // 50 km
    const result2 = calculateRouteSpeed(testRoute2, testDistance2);
    console.log("Test 2 (50km in 8h):", result2);
    
    // Test case 3: Fast highway delivery
    const testRoute3 = {
        id: 'test3',
        startTime: Date.now() - (1.5 * 60 * 60 * 1000), // 1.5 hours ago
        endTime: Date.now(),
        invoices: [
            { location: 'Caracas' },
            { location: 'Maracay' }
        ]
    };
    
    const testDistance3 = 120; // 120 km
    const result3 = calculateRouteSpeed(testRoute3, testDistance3);
    console.log("Test 3 (120km in 1.5h):", result3);
    
    console.log("=== END SPEED CALCULATION TESTS ===");
    
    return { result1, result2, result3 };
};

// Debug functions for distribution center
window.setDistributionCenter = function(locationName) {
    if (locationCoords[locationName]) {
        locationCoords['Galpon Arabito'] = locationCoords[locationName];
        console.log(`✓ Distribution center set to ${locationName}:`, locationCoords['Galpon Arabito']);
        showMessage(`Centro de distribución establecido: ${locationName}`, 'success');
    } else {
        console.error(`Location ${locationName} not found`);
        showMessage(`Ubicación no encontrada: ${locationName}`, 'error');
    }
};

window.listAvailableLocations = function() {
    console.log('Available locations:', Object.keys(locationCoords));
    return Object.keys(locationCoords);
};

window.getCurrentDistributionCenter = function() {
    const base = getBaseLocation();
    console.log('Current distribution center:', base);
    return base;
};

// Función para generar reporte PDF
window.generateRouteReport = function(routeId) {
    try {
        ApiService.generateRouteReport(routeId);
        showMessage('Generando reporte PDF...', 'info');
    } catch (error) {
        console.error('Error generating report:', error);
        showMessage('Error al generar el reporte', 'error');
    }
};

// Inicialización de la aplicación
document.addEventListener('DOMContentLoaded', function () {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    // Load data asynchronously and update UI when ready
    loadData().then(() => {
        updateDashboard();
    });
    initializeBubble();
}

function initializeBubble() {
    // Set initial active state for dashboard
    const activeItem = document.querySelector('.menu-item.active');
    if (activeItem) {
        activeItem.classList.add('hovered');
    }
}

function setupEventListeners() {
    // Navigation toggle
    const toggle = document.getElementById('toggle');
    const navigation = document.getElementById('navigation');
    const main = document.getElementById('main');

    toggle.addEventListener('click', function () {
        navigation.classList.toggle('active');
        main.classList.toggle('active');
    });

    // Navigation menu items
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
        item.addEventListener('click', function (e) {
            e.preventDefault();
            const module = this.getAttribute('data-module');
            if (module) {
                switchModule(module);
            }
        });

        // Add hover effect
        item.addEventListener('mouseover', function () {
            menuItems.forEach(i => i.classList.remove('hovered'));
            this.classList.add('hovered');
        });
    });

    // Theme toggle
    const themeToggle = document.getElementById('themeToggle');
    themeToggle.addEventListener('click', toggleTheme);

    // Forms
    document.getElementById('choferForm').addEventListener('submit', handleChoferSubmit);
    document.getElementById('vehiculoForm').addEventListener('submit', handleVehiculoSubmit);
    document.getElementById('disableChoferForm').addEventListener('submit', handleDisableChoferSubmit);
    document.getElementById('disableVehiculoForm').addEventListener('submit', handleDisableVehiculoSubmit);

    // Search filters
    document.getElementById('choferSearchFilter').addEventListener('input', filterChoferes);
    document.getElementById('vehiculoSearchFilter').addEventListener('input', filterVehiculos);

    // Disable reason selects
    document.getElementById('choferDisableReason').addEventListener('change', toggleOtherReasonChofer);
    document.getElementById('vehiculoDisableReason').addEventListener('change', toggleOtherReasonVehiculo);

    // Forms for vehicle assignment
    document.getElementById('assignVehicleForm').addEventListener('submit', handleAssignVehicleSubmit);
    document.getElementById('vehicleSelect').addEventListener('change', showVehicleInfo);

    // New: Route Creation Form
    document.getElementById('createRouteForm').addEventListener('submit', handleCreateRouteSubmit);

    // New: Delivery Form
    document.getElementById('deliveryForm').addEventListener('submit', handleDeliverySubmit);

    // Modal close events
    window.addEventListener('click', function (e) {
        const choferModal = document.getElementById('choferModal');
        const vehiculoModal = document.getElementById('vehiculoModal');
        const disableChoferModal = document.getElementById('disableChoferModal');
        const disableVehiculoModal = document.getElementById('disableVehiculoModal');
        const assignVehicleModal = document.getElementById('assignVehicleModal');
        // New Modals
        const createRouteModal = document.getElementById('createRouteModal');
        const deliveryModal = document.getElementById('deliveryModal');

        if (e.target === choferModal) closeChoferModal();
        if (e.target === vehiculoModal) closeVehiculoModal();
        if (e.target === disableChoferModal) closeDisableChoferModal();
        if (e.target === disableVehiculoModal) closeDisableVehiculoModal();
        if (e.target === assignVehicleModal) closeAssignVehicleModal();
        if (e.target === createRouteModal) closeCreateRouteModal();
        if (e.target === deliveryModal) closeDeliveryModal();
    });

    // Load theme preference
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

// Navigation Functions
function switchModule(moduleName) {
    console.log('🔀 switchModule llamado con:', moduleName);
    
    // Update active menu item
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active', 'hovered');
    });
    const activeItem = document.querySelector(`[data-module="${moduleName}"]`);
    if (activeItem) {
        activeItem.classList.add('active', 'hovered');
    }

    // Show/hide modules
    document.querySelectorAll('.module').forEach(module => {
        module.classList.remove('active');
    });
    const targetModule = document.getElementById(moduleName);
    if (targetModule) {
        targetModule.classList.add('active');
        console.log('✅ Módulo activado:', moduleName);
    } else {
        console.error('❌ No se encontró el módulo:', moduleName);
    }

    // Load module-specific data
    if (moduleName === 'choferes') {
        loadChoferesTable();
    } else if (moduleName === 'vehiculos') {
        loadVehiculosTable();
        loadChoferesSelect();
    } else if (moduleName === 'admin-choferes') {
        loadAdminChoferesTable();
    } else if (moduleName === 'admin-vehiculos') {
        loadAdminVehiculosTable();
    } else if (moduleName === 'dashboard') {
        updateDashboard();
        loadDashboardData();
    } else if (moduleName === 'asignacion-ruta') {
        // Default to Game Menu
        backToMenu();
    } else if (moduleName === 'admin-users') {
        console.log('🔑 Cargando módulo admin-users...');
        loadAdminUsers();
    }
}

// Theme Functions
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    const icon = document.querySelector('#themeToggle i');
    icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

// Data Management Functions
async function loadData() {
    try {
        // Load Choferes from API
        const choferesData = await ApiService.getChoferes();
        choferes = Array.isArray(choferesData) ? choferesData.map(chofer => ({
            ...chofer,
            id: parseInt(chofer.id),
            status: chofer.status || 'active',
            disableReason: chofer.disableReason || null
        })) : [];

        // Load Vehiculos from API
        const vehiculosData = await ApiService.getVehiculos();
        vehiculos = Array.isArray(vehiculosData) ? vehiculosData.map(vehiculo => ({
            ...vehiculo,
            id: parseInt(vehiculo.id),
            choferId: parseInt(vehiculo.chofer_id || vehiculo.choferId || 0),
            ano: parseInt(vehiculo.ano),
            kilometraje: parseInt(vehiculo.kilometraje),
            status: vehiculo.status || 'active',
            disableReason: vehiculo.disableReason || null
        })) : [];

        // Load Rutas from API
        try {
            const rutasData = await ApiService.getRutas();
            rutas = Array.isArray(rutasData) ? rutasData.map(ruta => {
                // El API ya devuelve datos en camelCase, solo asegurar tipos correctos
                return {
                    ...ruta,
                    id: parseInt(ruta.id),
                    vehicleId: parseInt(ruta.vehicleId || 0),
                    choferId: parseInt(ruta.choferId || 0),
                    invoices: Array.isArray(ruta.invoices) ? ruta.invoices : 
                             (typeof ruta.invoices === 'string' ? JSON.parse(ruta.invoices) : [])
                };
            }) : [];
            console.log('Rutas loaded from API:', rutas.length);
            
            // Log first route for debugging
            if (rutas.length > 0) {
                console.log('Sample route:', rutas[0]);
                console.log('Sample route invoices:', rutas[0].invoices);
            }
            
            // Clear any localStorage fallback data since we're now using API
            if (localStorage.getItem('rutas')) {
                console.log('Clearing localStorage rutas data - now using database');
                localStorage.removeItem('rutas');
            }
        } catch (error) {
            console.error('Error loading rutas from API:', error);
            rutas = [];
            showMessage('Error al cargar las rutas desde la base de datos', 'error');
        }

        // Load KMZ Points
        const kmzResponse = await ApiService.getKMZPoints();
        if (kmzResponse.success && Array.isArray(kmzResponse.points)) {
            kmzPoints = kmzResponse.points;
            // Merge into locationCoords
            kmzPoints.forEach(p => {
                locationCoords[p.name] = { lat: p.lat, lng: p.lng };
            });
            console.log('KMZ Points loaded:', kmzPoints.length);
        }

        // Load Transfer Invoices
        const transfers = await ApiService.getTransferInvoices('pending');
        if (Array.isArray(transfers)) {
            availableTransfers = transfers;
            console.log('Transfers loaded:', availableTransfers.length);
        }

        // Load all transfers for management
        const allTransfers = await ApiService.getTransferInvoices();
        if (Array.isArray(allTransfers)) {
            transfersData = allTransfers;
            console.log('All Transfers loaded:', transfersData.length);
        }

        // Load Return Trips from API
        try {
            const returnTripsData = await ApiService.getReturnTrips();
            returnTrips = Array.isArray(returnTripsData) ? returnTripsData : [];
            console.log('Return trips loaded from API:', returnTrips.length);
        } catch (error) {
            console.error('Error loading return trips:', error);
            returnTrips = []; // Initialize as empty array on error
        }

        // Load Discarded Routes from API
        try {
            const discardedRoutesData = await ApiService.getDiscardedRoutes();
            discardedRoutes = Array.isArray(discardedRoutesData) ? discardedRoutesData : [];
            console.log('Discarded routes loaded from API:', discardedRoutes.length);
        } catch (error) {
            console.error('Error loading discarded routes:', error);
            discardedRoutes = []; // Initialize as empty array on error
        }

    } catch (error) {
        console.error('Error loading data:', error);
        showMessage('Error al cargar los datos', 'error');
    }
}

async function saveData() {
    // This function is deprecated - all data is now saved via API calls
    // Routes are automatically saved to database when created/updated
    console.log('saveData() called - this function is deprecated, data is saved via API');
}

// Migration function to move localStorage rutas to API
async function migrateRutasToAPI() {
    if (rutas.length === 0) return;
    
    console.log('Migrating rutas to API...');
    
    for (const ruta of rutas) {
        try {
            await ApiService.createRuta(ruta);
            console.log('Migrated ruta:', ruta.id);
        } catch (error) {
            console.error('Error migrating ruta:', ruta.id, error);
        }
    }
    
    // Clear localStorage after successful migration
    localStorage.removeItem('rutas');
    console.log('Migration completed, localStorage cleared');
}

// Manual migration function for debugging
window.migrateLocalStorageData = async function() {
    const savedRutas = localStorage.getItem('rutas');
    if (!savedRutas) {
        console.log('No rutas found in localStorage');
        return;
    }
    
    const localRutas = JSON.parse(savedRutas);
    console.log('Found', localRutas.length, 'rutas in localStorage');
    
    for (const ruta of localRutas) {
        try {
            const response = await ApiService.createRuta(ruta);
            console.log('✓ Migrated ruta:', ruta.id, '-> API ID:', response.id);
        } catch (error) {
            console.error('✗ Error migrating ruta:', ruta.id, error);
        }
    }
    
    console.log('Migration completed. You can now clear localStorage manually if desired.');
};

// Dashboard Functions
function updateDashboard() {
    const activeChoferes = choferes.filter(c => c.status === 'active').length;
    const activeVehiculos = vehiculos.filter(v => v.status === 'active').length;

    document.getElementById('totalChoferes').textContent = choferes.length;
    document.getElementById('totalVehiculos').textContent = vehiculos.length;
    document.getElementById('totalRegistros').textContent = choferes.length + vehiculos.length;
    document.getElementById('vehiculosActivos').textContent = activeVehiculos;
}

function loadDashboardData() {
    // Load recent choferes in dashboard table
    const dashboardChoferesTable = document.getElementById('dashboardChoferesTable');
    dashboardChoferesTable.innerHTML = '';

    const recentChoferes = choferes.slice(-5); // Last 5 choferes
    recentChoferes.forEach(chofer => {
        const statusClass = chofer.status === 'active' ? 'status' : 'status-badge inactive';
        const statusText = chofer.status === 'active' ? 'Activo' : 'Inactivo';

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${chofer.nombre}</td>
            <td>${chofer.apellido}</td>
            <td>${chofer.cedula}</td>
            <td><span class="${statusClass}">${statusText}</span></td>
        `;
        dashboardChoferesTable.appendChild(row);
    });

    // Load recent vehiculos in dashboard
    const dashboardVehiculosTable = document.getElementById('dashboardVehiculosTable');
    dashboardVehiculosTable.innerHTML = '';

    const recentVehiculos = vehiculos.slice(-3); // Last 3 vehiculos
    recentVehiculos.forEach(vehiculo => {
        const chofer = choferes.find(c => c.id === vehiculo.choferId);
        const unassignedChofer = choferes.find(c => c.cedula === 'UNASSIGNED');
        const isUnassigned = !chofer || (unassignedChofer && vehiculo.choferId === unassignedChofer.id);
        const choferName = isUnassigned ? 'Sin asignar' : `${chofer.nombre} ${chofer.apellido}`;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <div class="vehicle-icon">
                    <i class="fas fa-car"></i>
                </div>
            </td>
            <td>
                <h4>${vehiculo.placa}<br><span>${choferName}</span></h4>
            </td>
        `;
        dashboardVehiculosTable.appendChild(row);
    });
}

// Chofer Functions
function loadChoferesTable() {
    const tbody = document.getElementById('choferesTableBody');
    tbody.innerHTML = '';

    choferes.forEach(chofer => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${chofer.id}</td>
            <td>${chofer.nombre}</td>
            <td>${chofer.apellido}</td>
            <td>${chofer.cedula}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-sm btn-success" onclick="editChofer(${chofer.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteChofer(${chofer.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function openChoferModal(chofer = null) {
    const modal = document.getElementById('choferModal');
    const title = document.getElementById('choferModalTitle');
    const form = document.getElementById('choferForm');

    if (chofer) {
        title.textContent = 'Editar Chofer';
        document.getElementById('choferId').value = chofer.id;
        document.getElementById('choferNombre').value = chofer.nombre;
        document.getElementById('choferApellido').value = chofer.apellido;
        document.getElementById('choferCedula').value = chofer.cedula;
        currentEditingChofer = chofer;
    } else {
        title.textContent = 'Nuevo Chofer';
        form.reset();
        document.getElementById('choferId').value = '';
        currentEditingChofer = null;
    }

    modal.classList.add('show');
}

function closeChoferModal() {
    const modal = document.getElementById('choferModal');
    modal.classList.remove('show');
    currentEditingChofer = null;
}

async function handleChoferSubmit(e) {
    e.preventDefault();

    const formData = {
        nombre: document.getElementById('choferNombre').value.trim(),
        apellido: document.getElementById('choferApellido').value.trim(),
        cedula: document.getElementById('choferCedula').value.trim()
    };

    // Validation
    if (!formData.nombre || !formData.apellido || !formData.cedula) {
        showMessage('Todos los campos son obligatorios', 'error');
        return;
    }

    // Check if cedula already exists (except for current editing)
    const existingChofer = choferes.find(c => c.cedula === formData.cedula);
    if (existingChofer && (!currentEditingChofer || existingChofer.id !== currentEditingChofer.id)) {
        showMessage('Ya existe un chofer con esta cédula', 'error');
        return;
    }

    try {
        if (currentEditingChofer) {
            // Update existing chofer via API
            await ApiService.updateChofer(currentEditingChofer.id, formData);
            showMessage('Chofer actualizado exitosamente', 'success');
        } else {
            // Create new chofer via API
            await ApiService.createChofer(formData);
            showMessage('Chofer creado exitosamente', 'success');
        }

        // Reload data from API
        await loadData();
        loadChoferesTable();
        updateDashboard();
        closeChoferModal();
    } catch (error) {
        showMessage('Error al guardar el chofer', 'error');
        console.error(error);
    }
}

function editChofer(id) {
    const chofer = choferes.find(c => c.id === id);
    if (chofer) {
        openChoferModal(chofer);
    }
}

async function deleteChofer(id) {
    if (confirm('¿Está seguro de que desea eliminar este chofer?')) {
        // Check if chofer is assigned to any vehicle
        const assignedVehicle = vehiculos.find(v => v.choferId === id);
        if (assignedVehicle) {
            showMessage('No se puede eliminar el chofer porque está asignado a un vehículo', 'error');
            return;
        }

        try {
            await ApiService.deleteChofer(id);
            await loadData();
            loadChoferesTable();
            updateDashboard();
            showMessage('Chofer eliminado exitosamente', 'success');
        } catch (error) {
            showMessage('Error al eliminar el chofer', 'error');
            console.error(error);
        }
    }
}

// Vehiculo Functions
function loadVehiculosTable() {
    const tbody = document.getElementById('vehiculosTableBody');
    tbody.innerHTML = '';

    vehiculos.forEach(vehiculo => {
        const chofer = choferes.find(c => c.id === vehiculo.choferId);
        const unassignedChofer = choferes.find(c => c.cedula === 'UNASSIGNED');
        const isUnassigned = !chofer || (unassignedChofer && vehiculo.choferId === unassignedChofer.id);
        const choferName = isUnassigned ? 'Sin asignar' : `${chofer.nombre} ${chofer.apellido}`;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${vehiculo.id}</td>
            <td>${vehiculo.placa}</td>
            <td>${vehiculo.marca}</td>
            <td>${vehiculo.modelo}</td>
            <td>${vehiculo.ano}</td>
            <td>${vehiculo.color}</td>
            <td>${vehiculo.tipo}</td>
            <td>${vehiculo.kilometraje.toLocaleString()} km</td>
            <td>${choferName}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-sm btn-success" onclick="editVehiculo(${vehiculo.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteVehiculo(${vehiculo.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function loadChoferesSelect() {
    const select = document.getElementById('vehiculoChofer');
    select.innerHTML = '<option value="">Seleccionar chofer</option>';

    // Only show active choferes who don't have a vehicle assigned (except when editing)
    // Also filter out the unassigned chofer as it's a system chofer
    choferes.filter(c => c.status === 'active' && c.cedula !== 'UNASSIGNED').forEach(chofer => {
        const hasVehicle = vehiculos.some(v => v.choferId === chofer.id && v.id !== currentEditingVehiculo?.id);

        const option = document.createElement('option');
        option.value = chofer.id;
        option.textContent = `${chofer.nombre} ${chofer.apellido}${hasVehicle ? ' (Ya tiene vehículo)' : ''}`;
        option.disabled = hasVehicle;
        select.appendChild(option);
    });
}

function openVehiculoModal(vehiculo = null) {
    const modal = document.getElementById('vehiculoModal');
    const title = document.getElementById('vehiculoModalTitle');
    const form = document.getElementById('vehiculoForm');

    loadChoferesSelect();

    if (vehiculo) {
        title.textContent = 'Editar Vehículo';
        document.getElementById('vehiculoId').value = vehiculo.id;
        document.getElementById('vehiculoPlaca').value = vehiculo.placa;
        document.getElementById('vehiculoMarca').value = vehiculo.marca;
        document.getElementById('vehiculoModelo').value = vehiculo.modelo;
        document.getElementById('vehiculoAno').value = vehiculo.ano;
        document.getElementById('vehiculoColor').value = vehiculo.color;
        document.getElementById('vehiculoTipo').value = vehiculo.tipo;
        document.getElementById('vehiculoKilometraje').value = vehiculo.kilometraje;
        document.getElementById('vehiculoKilometrajeActual').value = vehiculo.kilometraje_carretera || vehiculo.kilometraje;
        document.getElementById('vehiculoChofer').value = vehiculo.choferId;
        
        // Hacer el kilometraje inicial solo lectura al editar
        document.getElementById('vehiculoKilometraje').readOnly = true;
        document.getElementById('vehiculoKilometraje').style.background = 'var(--surface-color)';
        document.getElementById('vehiculoKilometraje').style.cursor = 'not-allowed';
        
        currentEditingVehiculo = vehiculo;
    } else {
        title.textContent = 'Nuevo Vehículo';
        form.reset();
        document.getElementById('vehiculoId').value = '';
        document.getElementById('vehiculoKilometrajeActual').value = '';
        
        // Permitir editar kilometraje inicial en vehículos nuevos
        document.getElementById('vehiculoKilometraje').readOnly = false;
        document.getElementById('vehiculoKilometraje').style.background = '';
        document.getElementById('vehiculoKilometraje').style.cursor = '';
        
        currentEditingVehiculo = null;
    }

    modal.classList.add('show');
}

function closeVehiculoModal() {
    const modal = document.getElementById('vehiculoModal');
    modal.classList.remove('show');
    currentEditingVehiculo = null;
}

async function handleVehiculoSubmit(e) {
    e.preventDefault();

    const kilometrajeInicial = parseInt(document.getElementById('vehiculoKilometraje').value);
    const kilometrajeActualInput = document.getElementById('vehiculoKilometrajeActual').value;
    
    // Si es nuevo vehículo y no se especifica KM actual, usar el inicial
    // Si es edición y no se especifica, mantener el existente
    let kilometrajeActual = kilometrajeActualInput ? parseFloat(kilometrajeActualInput) : null;
    
    const formData = {
        placa: document.getElementById('vehiculoPlaca').value.trim().toUpperCase(),
        marca: document.getElementById('vehiculoMarca').value.trim(),
        modelo: document.getElementById('vehiculoModelo').value.trim(),
        ano: parseInt(document.getElementById('vehiculoAno').value),
        color: document.getElementById('vehiculoColor').value.trim(),
        tipo: document.getElementById('vehiculoTipo').value,
        kilometraje: kilometrajeInicial,
        chofer_id: parseInt(document.getElementById('vehiculoChofer').value)
    };
    
    // Agregar kilometraje_carretera solo si se especificó
    if (kilometrajeActual !== null) {
        formData.kilometraje_carretera = kilometrajeActual;
    } else if (!currentEditingVehiculo) {
        // Para vehículos nuevos, usar el kilometraje inicial como actual
        formData.kilometraje_carretera = kilometrajeInicial;
    }

    // Validation
    if (!formData.placa || !formData.marca || !formData.modelo || !formData.ano ||
        !formData.color || !formData.tipo || isNaN(formData.kilometraje) || !formData.chofer_id) {
        showMessage('Todos los campos son obligatorios', 'error');
        return;
    }
    
    // Validar que KM actual >= KM inicial
    if (kilometrajeActual !== null && kilometrajeActual < kilometrajeInicial) {
        showMessage('El kilometraje actual no puede ser menor al kilometraje inicial', 'error');
        return;
    }

    // Check if placa already exists (except for current editing)
    const existingVehiculo = vehiculos.find(v => v.placa === formData.placa);
    if (existingVehiculo && (!currentEditingVehiculo || existingVehiculo.id !== currentEditingVehiculo.id)) {
        showMessage('Ya existe un vehículo con esta placa', 'error');
        return;
    }

    // Check if chofer is already assigned to another vehicle (except for current editing)
    const assignedVehiculo = vehiculos.find(v => v.choferId === formData.chofer_id);
    if (assignedVehiculo && (!currentEditingVehiculo || assignedVehiculo.id !== currentEditingVehiculo.id)) {
        showMessage('Este chofer ya está asignado a otro vehículo', 'error');
        return;
    }

    try {
        if (currentEditingVehiculo) {
            // Update existing vehiculo via API
            await ApiService.updateVehiculo(currentEditingVehiculo.id, formData);
            showMessage('Vehículo actualizado exitosamente', 'success');
        } else {
            // Create new vehiculo via API
            await ApiService.createVehiculo(formData);
            showMessage('Vehículo creado exitosamente', 'success');
        }

        // Reload data from API
        await loadData();
        loadVehiculosTable();
        updateDashboard();
        closeVehiculoModal();
    } catch (error) {
        showMessage('Error al guardar el vehículo', 'error');
        console.error(error);
    }
}

function editVehiculo(id) {
    const vehiculo = vehiculos.find(v => v.id === id);
    if (vehiculo) {
        openVehiculoModal(vehiculo);
    }
}

async function deleteVehiculo(id) {
    if (confirm('¿Está seguro de que desea eliminar este vehículo?')) {
        try {
            await ApiService.deleteVehiculo(id);
            await loadData();
            loadVehiculosTable();
            updateDashboard();
            showMessage('Vehículo eliminado exitosamente', 'success');
        } catch (error) {
            showMessage('Error al eliminar el vehículo', 'error');
            console.error(error);
        }
    }
}

// Utility Functions
function showMessage(message, type) {
    // Remove existing messages
    const existingMessages = document.querySelectorAll('.message');
    existingMessages.forEach(msg => msg.remove());

    // Create new message
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;

    // Insert at the top of the active module
    const activeModule = document.querySelector('.module.active');
    activeModule.insertBefore(messageDiv, activeModule.firstChild);

    // Auto remove after 5 seconds
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

// Export functions to global scope for onclick handlers
window.openChoferModal = openChoferModal;
window.closeChoferModal = closeChoferModal;
window.editChofer = editChofer;
window.deleteChofer = deleteChofer;
window.openVehiculoModal = openVehiculoModal;
window.closeVehiculoModal = closeVehiculoModal;
window.editVehiculo = editVehiculo;
window.deleteVehiculo = deleteVehiculo;
// Admin Choferes Functions
function loadAdminChoferesTable() {
    const tbody = document.getElementById('adminChoferesTableBody');
    tbody.innerHTML = '';

    // Filter out the unassigned chofer from the admin table
    const realChoferes = choferes.filter(c => c.cedula !== 'UNASSIGNED');

    realChoferes.forEach(chofer => {
        // Find assigned vehicle
        const assignedVehicle = vehiculos.find(v => v.choferId === chofer.id);
        const vehicleInfo = assignedVehicle
            ? `<span class="vehicle-badge">
                 <i class="fas fa-car"></i>
                 ${assignedVehicle.placa} - ${assignedVehicle.marca} ${assignedVehicle.modelo}
               </span>`
            : '<span class="no-vehicle">Sin vehículo asignado</span>';

        const statusBadge = chofer.status === 'active'
            ? '<span class="status-badge active">Activo</span>'
            : '<span class="status-badge inactive">Inactivo</span>';

        const reasonText = chofer.disableReason
            ? `<span class="reason-text" title="${chofer.disableReason}">${chofer.disableReason}</span>`
            : '-';

        const actionButton = chofer.status === 'active'
            ? `<button class="btn btn-toggle btn-disable" onclick="openDisableChoferModal(${chofer.id})">
                 <i class="fas fa-ban"></i> Deshabilitar
               </button>`
            : `<button class="btn btn-toggle btn-enable" onclick="enableChofer(${chofer.id})">
                 <i class="fas fa-check"></i> Habilitar
               </button>`;

        const vehicleButton = assignedVehicle
            ? `<button class="btn btn-sm btn-unassign" onclick="unassignVehicle(${chofer.id})">
                 <i class="fas fa-unlink"></i> Desasignar
               </button>`
            : `<button class="btn btn-sm btn-assign" onclick="openAssignVehicleModal(${chofer.id})">
                 <i class="fas fa-link"></i> Asignar
               </button>`;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${chofer.id}</td>
            <td>${chofer.nombre}</td>
            <td>${chofer.apellido}</td>
            <td>${chofer.cedula}</td>
            <td>${vehicleInfo}</td>
            <td>${statusBadge}</td>
            <td>${reasonText}</td>
            <td>
                <div class="action-buttons">
                    ${vehicleButton}
                    ${actionButton}
                    <button class="btn btn-sm btn-success" onclick="editChofer(${chofer.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function filterChoferes() {
    const searchTerm = document.getElementById('choferSearchFilter').value.toLowerCase();
    const tbody = document.getElementById('adminChoferesTableBody');
    const rows = tbody.getElementsByTagName('tr');

    Array.from(rows).forEach(row => {
        const nombre = row.cells[1].textContent.toLowerCase();
        const apellido = row.cells[2].textContent.toLowerCase();
        const cedula = row.cells[3].textContent.toLowerCase();

        const matches = nombre.includes(searchTerm) ||
            apellido.includes(searchTerm) ||
            cedula.includes(searchTerm);

        row.style.display = matches ? '' : 'none';
    });
}

function clearChoferFilters() {
    document.getElementById('choferSearchFilter').value = '';
    filterChoferes();
}

function openDisableChoferModal(choferId) {
    const chofer = choferes.find(c => c.id === choferId);
    if (!chofer) return;

    currentDisablingChofer = chofer;
    document.getElementById('disableChoferId').value = choferId;
    document.getElementById('disableChoferModalTitle').textContent = `Deshabilitar Chofer: ${chofer.nombre} ${chofer.apellido}`;
    document.getElementById('choferDisableReason').value = '';
    document.getElementById('choferOtherReason').value = '';
    document.getElementById('otherReasonGroup').style.display = 'none';

    document.getElementById('disableChoferModal').classList.add('show');
}

function closeDisableChoferModal() {
    document.getElementById('disableChoferModal').classList.remove('show');
    currentDisablingChofer = null;
}

function toggleOtherReasonChofer() {
    const select = document.getElementById('choferDisableReason');
    const otherGroup = document.getElementById('otherReasonGroup');

    if (select.value === 'Otro') {
        otherGroup.style.display = 'block';
        document.getElementById('choferOtherReason').required = true;
    } else {
        otherGroup.style.display = 'none';
        document.getElementById('choferOtherReason').required = false;
    }
}

function handleDisableChoferSubmit(e) {
    e.preventDefault();

    if (!currentDisablingChofer) return;

    const reason = document.getElementById('choferDisableReason').value;
    const otherReason = document.getElementById('choferOtherReason').value;

    const finalReason = reason === 'Otro' ? otherReason : reason;

    if (!finalReason.trim()) {
        showMessage('Debe especificar un motivo para la deshabilitación', 'error');
        return;
    }

    // Update chofer status
    const index = choferes.findIndex(c => c.id === currentDisablingChofer.id);
    choferes[index].status = 'inactive';
    choferes[index].disableReason = finalReason;

    saveData();
    loadAdminChoferesTable();
    updateDashboard();
    closeDisableChoferModal();

    showMessage(`Chofer ${currentDisablingChofer.nombre} ${currentDisablingChofer.apellido} deshabilitado exitosamente`, 'success');
}

function enableChofer(choferId) {
    const chofer = choferes.find(c => c.id === choferId);
    if (!chofer) return;

    if (confirm(`¿Está seguro de que desea habilitar al chofer ${chofer.nombre} ${chofer.apellido}?`)) {
        const index = choferes.findIndex(c => c.id === choferId);
        choferes[index].status = 'active';
        choferes[index].disableReason = null;

        saveData();
        loadAdminChoferesTable();
        updateDashboard();

        showMessage(`Chofer ${chofer.nombre} ${chofer.apellido} habilitado exitosamente`, 'success');
    }
}

// Admin Vehiculos Functions
function loadAdminVehiculosTable() {
    const tbody = document.getElementById('adminVehiculosTableBody');
    tbody.innerHTML = '';

    vehiculos.forEach(vehiculo => {
        const chofer = choferes.find(c => c.id === vehiculo.choferId);
        const unassignedChofer = choferes.find(c => c.cedula === 'UNASSIGNED');
        const isUnassigned = !chofer || (unassignedChofer && vehiculo.choferId === unassignedChofer.id);
        const choferName = isUnassigned ? 'Sin asignar' : `${chofer.nombre} ${chofer.apellido}`;

        const statusBadge = vehiculo.status === 'active'
            ? '<span class="status-badge active">Activo</span>'
            : '<span class="status-badge inactive">Inactivo</span>';

        const reasonText = vehiculo.disableReason
            ? `<span class="reason-text" title="${vehiculo.disableReason}">${vehiculo.disableReason}</span>`
            : '-';

        const actionButton = vehiculo.status === 'active'
            ? `<button class="btn btn-toggle btn-disable" onclick="openDisableVehiculoModal(${vehiculo.id})">
                 <i class="fas fa-ban"></i> Deshabilitar
               </button>`
            : `<button class="btn btn-toggle btn-enable" onclick="enableVehiculo(${vehiculo.id})">
                 <i class="fas fa-check"></i> Habilitar
               </button>`;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${vehiculo.id}</td>
            <td>${vehiculo.placa}</td>
            <td>${vehiculo.marca}</td>
            <td>${vehiculo.modelo}</td>
            <td>${vehiculo.ano}</td>
            <td>${choferName}</td>
            <td>${statusBadge}</td>
            <td>${reasonText}</td>
            <td>
                <div class="action-buttons">
                    ${actionButton}
                    <button class="btn btn-sm btn-success" onclick="editVehiculo(${vehiculo.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function filterVehiculos() {
    const searchTerm = document.getElementById('vehiculoSearchFilter').value.toLowerCase();
    const tbody = document.getElementById('adminVehiculosTableBody');
    const rows = tbody.getElementsByTagName('tr');

    Array.from(rows).forEach(row => {
        const placa = row.cells[1].textContent.toLowerCase();
        const modelo = row.cells[3].textContent.toLowerCase();

        const matches = placa.includes(searchTerm) || modelo.includes(searchTerm);

        row.style.display = matches ? '' : 'none';
    });
}

function clearVehiculoFilters() {
    document.getElementById('vehiculoSearchFilter').value = '';
    filterVehiculos();
}

function openDisableVehiculoModal(vehiculoId) {
    const vehiculo = vehiculos.find(v => v.id === vehiculoId);
    if (!vehiculo) return;

    currentDisablingVehiculo = vehiculo;
    document.getElementById('disableVehiculoId').value = vehiculoId;
    document.getElementById('disableVehiculoModalTitle').textContent = `Deshabilitar Vehículo: ${vehiculo.placa}`;
    document.getElementById('vehiculoDisableReason').value = '';
    document.getElementById('vehiculoOtherReason').value = '';
    document.getElementById('otherVehiculoReasonGroup').style.display = 'none';

    document.getElementById('disableVehiculoModal').classList.add('show');
}

function closeDisableVehiculoModal() {
    document.getElementById('disableVehiculoModal').classList.remove('show');
    currentDisablingVehiculo = null;
}

function toggleOtherReasonVehiculo() {
    const select = document.getElementById('vehiculoDisableReason');
    const otherGroup = document.getElementById('otherVehiculoReasonGroup');

    if (select.value === 'Otro') {
        otherGroup.style.display = 'block';
        document.getElementById('vehiculoOtherReason').required = true;
    } else {
        otherGroup.style.display = 'none';
        document.getElementById('vehiculoOtherReason').required = false;
    }
}

function handleDisableVehiculoSubmit(e) {
    e.preventDefault();

    if (!currentDisablingVehiculo) return;

    const reason = document.getElementById('vehiculoDisableReason').value;
    const otherReason = document.getElementById('vehiculoOtherReason').value;

    const finalReason = reason === 'Otro' ? otherReason : reason;

    if (!finalReason.trim()) {
        showMessage('Debe especificar un motivo para la deshabilitación', 'error');
        return;
    }

    // Update vehiculo status
    const index = vehiculos.findIndex(v => v.id === currentDisablingVehiculo.id);
    vehiculos[index].status = 'inactive';
    vehiculos[index].disableReason = finalReason;

    saveData();
    loadAdminVehiculosTable();
    updateDashboard();
    closeDisableVehiculoModal();

    showMessage(`Vehículo ${currentDisablingVehiculo.placa} deshabilitado exitosamente`, 'success');
}

function enableVehiculo(vehiculoId) {
    const vehiculo = vehiculos.find(v => v.id === vehiculoId);
    if (!vehiculo) return;

    if (confirm(`¿Está seguro de que desea habilitar el vehículo ${vehiculo.placa}?`)) {
        const index = vehiculos.findIndex(v => v.id === vehiculoId);
        vehiculos[index].status = 'active';
        vehiculos[index].disableReason = null;

        saveData();
        loadAdminVehiculosTable();
        updateDashboard();

        showMessage(`Vehículo ${vehiculo.placa} habilitado exitosamente`, 'success');
    }
}

// Vehicle Assignment Functions
function openAssignVehicleModal(choferId) {
    const chofer = choferes.find(c => c.id === choferId);
    if (!chofer) return;

    // Check if chofer already has a vehicle assigned
    const assignedVehicle = vehiculos.find(v => v.choferId === choferId);
    if (assignedVehicle) {
        showMessage('Este chofer ya tiene un vehículo asignado', 'error');
        return;
    }

    document.getElementById('assignChoferId').value = choferId;
    document.getElementById('choferInfo').value = `${chofer.nombre} ${chofer.apellido} - ${chofer.cedula}`;
    document.getElementById('assignVehicleModalTitle').textContent = `Asignar Vehículo a ${chofer.nombre} ${chofer.apellido}`;

    loadAvailableVehicles();
    document.getElementById('vehicleInfo').style.display = 'none';
    document.getElementById('vehicleSelect').value = '';

    document.getElementById('assignVehicleModal').classList.add('show');
}

function closeAssignVehicleModal() {
    document.getElementById('assignVehicleModal').classList.remove('show');
}

function loadAvailableVehicles() {
    const select = document.getElementById('vehicleSelect');
    select.innerHTML = '<option value="">Seleccionar vehículo disponible</option>';

    // Get vehicles that are not assigned to any chofer (choferId = 0 or no valid chofer) and are active
    const availableVehicles = vehiculos.filter(v =>
        (v.choferId === 0 || !choferes.some(c => c.id === v.choferId)) && v.status === 'active'
    );

    if (availableVehicles.length === 0) {
        select.innerHTML = '<option value="">No hay vehículos disponibles</option>';
        return;
    }

    availableVehicles.forEach(vehiculo => {
        const option = document.createElement('option');
        option.value = vehiculo.id;
        option.textContent = `${vehiculo.placa} - ${vehiculo.marca} ${vehiculo.modelo} (${vehiculo.ano})`;
        select.appendChild(option);
    });
}

function showVehicleInfo() {
    const vehicleId = document.getElementById('vehicleSelect').value;
    const vehicleInfo = document.getElementById('vehicleInfo');

    if (!vehicleId) {
        vehicleInfo.style.display = 'none';
        return;
    }

    const vehiculo = vehiculos.find(v => v.id == vehicleId);
    if (!vehiculo) return;

    document.getElementById('vehicleMarca').textContent = vehiculo.marca;
    document.getElementById('vehicleModelo').textContent = vehiculo.modelo;
    document.getElementById('vehicleAno').textContent = vehiculo.ano;
    document.getElementById('vehicleColor').textContent = vehiculo.color;
    document.getElementById('vehicleTipo').textContent = vehiculo.tipo;
    document.getElementById('vehicleKilometraje').textContent = vehiculo.kilometraje.toLocaleString();

    vehicleInfo.style.display = 'block';
}

function handleAssignVehicleSubmit(e) {
    e.preventDefault();

    const choferId = parseInt(document.getElementById('assignChoferId').value);
    const vehicleId = parseInt(document.getElementById('vehicleSelect').value);

    if (!choferId || !vehicleId) {
        showMessage('Debe seleccionar un vehículo', 'error');
        return;
    }

    const chofer = choferes.find(c => c.id === choferId);
    const vehiculo = vehiculos.find(v => v.id === vehicleId);

    if (!chofer || !vehiculo) {
        showMessage('Error: Chofer o vehículo no encontrado', 'error');
        return;
    }

    // Check if chofer is active
    if (chofer.status !== 'active') {
        showMessage('No se puede asignar un vehículo a un chofer inactivo', 'error');
        return;
    }

    // Check if vehicle is active
    if (vehiculo.status !== 'active') {
        showMessage('No se puede asignar un vehículo inactivo', 'error');
        return;
    }

    // Assign vehicle to chofer
    const vehicleIndex = vehiculos.findIndex(v => v.id === vehicleId);
    vehiculos[vehicleIndex].choferId = choferId;

    saveData();
    loadAdminChoferesTable();
    loadVehiculosTable(); // Update vehicles table if visible
    loadAdminVehiculosTable(); // Update admin vehicles table if visible
    updateDashboard();
    closeAssignVehicleModal();

    showMessage(`Vehículo ${vehiculo.placa} asignado exitosamente a ${chofer.nombre} ${chofer.apellido}`, 'success');
}

async function unassignVehicle(choferId) {
    const chofer = choferes.find(c => c.id === choferId);
    const assignedVehicle = vehiculos.find(v => v.choferId === choferId);

    if (!chofer || !assignedVehicle) {
        showMessage('Error: No se encontró la asignación', 'error');
        return;
    }

    if (confirm(`¿Está seguro de que desea desasignar el vehículo ${assignedVehicle.placa} del chofer ${chofer.nombre} ${chofer.apellido}?`)) {
        try {
            // Use the API to unassign the chofer from the vehicle
            await ApiService.unassignChoferFromVehiculo(assignedVehicle.id);
            
            // Reload all data from API to ensure consistency
            await loadData();
            
            // Refresh the UI
            loadAdminChoferesTable();
            loadVehiculosTable();
            loadAdminVehiculosTable();
            updateDashboard();

            showMessage(`Vehículo ${assignedVehicle.placa} desasignado exitosamente`, 'success');
        } catch (error) {
            console.error('Error unassigning vehicle:', error);
            showMessage('Error al desasignar el vehículo: ' + error.message, 'error');
        }
    }
}


// --- Route History ---

function openRouteHistory() {
    // Switch to history view
    document.getElementById('gameMenu').style.display = 'none';
    document.getElementById('routeHistoryScreen').style.display = 'block';

    const grid = document.getElementById('historyRoutesGrid');
    if (!grid) return;

    // Show loading message
    grid.innerHTML = '<p class="loading-message">Cargando historial de rutas...</p>';

    // Load fresh data from API to ensure we have the latest completed routes
    loadRouteHistoryFromAPI();
}

async function loadRouteHistoryFromAPI() {
    try {
        // Reload routes from API to get the latest data
        const rutasData = await ApiService.getRutas();
        if (Array.isArray(rutasData)) {
            rutas = rutasData;
            console.log('Routes reloaded from API for history:', rutas.length);
        }

        const grid = document.getElementById('historyRoutesGrid');
        grid.innerHTML = '';

        const completedRoutes = rutas.filter(r => r.status === 'completed');

        if (completedRoutes.length === 0) {
            grid.innerHTML = '<p class="no-data">No hay rutas completadas en el historial.</p>';
            return;
        }

        completedRoutes.forEach(route => {
            const vehicle = vehiculos.find(v => v.id === route.vehicleId);
            const chofer = choferes.find(c => c.id === route.choferId);
            const date = new Date(route.startTime).toLocaleDateString();

            const card = document.createElement('div');
            // Re-using route-card style but maybe adding a class for completed look
            card.className = 'route-card completed';
            card.onclick = () => openRouteHistoryDetail(route);

            card.innerHTML = `
                <div class="route-card-header" style="background: linear-gradient(to right, #0f172a, #1e293b);">
                    <h4>Ruta #${route.id.toString().slice(-4)}</h4>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <button class="btn-pdf" onclick="event.stopPropagation(); generateRouteReport(${route.id})" title="Generar Reporte PDF">
                            <i class="fas fa-file-pdf"></i>
                        </button>
                        <span style="color: #34d399"><i class="fas fa-check-circle"></i> Completada</span>
                    </div>
                </div>
                <div class="route-card-body">
                    <div class="route-stat">
                        <span>Fecha:</span>
                        <span>${date}</span>
                    </div>
                    <div class="route-stat">
                        <span>Vehículo:</span>
                        <span>${vehicle ? vehicle.placa : '???'}</span>
                    </div>
                    <div class="route-stat">
                        <span>Chofer:</span>
                        <span>${chofer ? chofer.nombre : '???'}</span>
                    </div>
                    <div class="route-stat" style="grid-column: 1 / -1; margin-top: 5px; font-size: 0.8em; color: var(--text-secondary);">
                         <span><i class="fas fa-ruler-horizontal"></i> Lineal: <span id="dist-linear-${route.id}">...</span></span>
                         <span style="margin-left: 10px;"><i class="fas fa-road"></i> OSRM: <span id="dist-osrm-${route.id}">...</span></span>
                    </div>
                </div>
            `;
            grid.appendChild(card);
            // Calculate distances for this route history
            setTimeout(() => calculateOSRMDistance(route.invoices, route.id), 150);
        });
    } catch (error) {
        console.error('Error loading route history:', error);
        const grid = document.getElementById('historyRoutesGrid');
        grid.innerHTML = '<p class="error-message">Error al cargar el historial de rutas. Por favor, intente nuevamente.</p>';
        showMessage('Error al cargar el historial de rutas', 'error');
    }
}

function openRouteHistoryDetail(route) {
    try {
        console.log("Opening history detail for route:", route);
        
        // Set current editing route for time editing functionality
        currentEditingRoute = route;
        
        const modal = document.getElementById('routeHistoryDetailModal');
        const vehicle = vehiculos.find(v => v.id === route.vehicleId);
        const chofer = choferes.find(c => c.id === route.choferId);

        // 1. Populate Header - Show vehicle with model/type
        const vehicleModel = vehicle ? `${vehicle.marca} ${vehicle.modelo}`.toUpperCase() : 'DESCONOCIDO';
        const vehiclePlaca = vehicle ? vehicle.placa : 'DESCONOCIDO';
        document.getElementById('titanioVehicleTitle').textContent = `VEHÍCULO: "${vehiclePlaca}" ${vehicleModel}`;

        // 2. Driver Info - Show full name with nickname style
        const driverNickname = chofer ? chofer.nombre.toUpperCase() : 'DESCONOCIDO';
        const driverLastName = chofer ? chofer.apellido.toUpperCase() : '';
        document.getElementById('titanioDriverName').textContent = `CONDUCTOR: "${driverNickname}" ${driverLastName}`;

        // 3. Manifest (Invoices)
        const itemsList = document.getElementById('titanioManifestList');
        itemsList.innerHTML = '';
        const uniqueLocs = new Set();
        route.invoices.forEach((inv, index) => {
            uniqueLocs.add(inv.location);
            const li = document.createElement('li');
            li.innerHTML = `
                <span>ARTÍCULO ${String(index + 1).padStart(2, '0')} - ${inv.location.toUpperCase()}</span>
                <span class="status">ENTREGADO</span>
            `;
            itemsList.appendChild(li);
        });

        document.getElementById('titanioInvoiceNo').textContent = `FACTURA NO: GE-${String(route.id).slice(-6).padStart(6, '0')}`;

        // 4. Stats
        document.getElementById('titanioRouteCount').textContent = uniqueLocs.size;
        const summaryList = document.getElementById('titanioRouteListSummary');
        summaryList.innerHTML = '';
        Array.from(uniqueLocs).forEach((loc, i) => {
            const li = document.createElement('li');
            li.textContent = `${i + 1}. ${loc.toUpperCase()}`;
            li.style.color = '#93c5fd';
            summaryList.appendChild(li);
        });

        // Time - Use manual times if available, otherwise use original times
        const modalEffectiveStartTime = route.manualStartTime || route.startTime;
        const modalEffectiveEndTime = route.manualEndTime || route.endTime;
        
        if (modalEffectiveEndTime && modalEffectiveStartTime) {
            const diff = modalEffectiveEndTime - modalEffectiveStartTime;
            const hours = Math.floor(diff / 3600000);
            const minutes = Math.floor((diff % 3600000) / 60000);
            const seconds = Math.floor((diff % 60000) / 1000);
            document.getElementById('titanioDeliveryTime').textContent =
                `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
                
            // Add indicator if manual times are being used
            const timeElement = document.getElementById('titanioDeliveryTime');
            if (route.manualStartTime || route.manualEndTime) {
                timeElement.title = `Tiempo editado manualmente${route.timeEditedBy ? ' por: ' + route.timeEditedBy : ''}`;
                timeElement.style.textDecoration = 'underline';
                timeElement.style.textDecorationStyle = 'dotted';
                
                // Add time details below the main time display
                const timeDetailsElement = document.getElementById('titanioTimeDetails');
                if (timeDetailsElement) {
                    let timeDetails = '<div style="font-size: 10px; color: #93c5fd; margin-top: 5px;">';
                    
                    if (route.startTime && route.manualStartTime && route.startTime !== route.manualStartTime) {
                        const originalStart = new Date(route.startTime).toLocaleString('es-ES', {
                            day: '2-digit', month: '2-digit', year: 'numeric', 
                            hour: '2-digit', minute: '2-digit'
                        });
                        const editedStart = new Date(route.manualStartTime).toLocaleString('es-ES', {
                            day: '2-digit', month: '2-digit', year: 'numeric', 
                            hour: '2-digit', minute: '2-digit'
                        });
                        timeDetails += `<div>Inicio: ${originalStart} → <span style="color: #fbbf24;">${editedStart}</span></div>`;
                    }
                    
                    if (route.endTime && route.manualEndTime && route.endTime !== route.manualEndTime) {
                        const originalEnd = new Date(route.endTime).toLocaleString('es-ES', {
                            day: '2-digit', month: '2-digit', year: 'numeric', 
                            hour: '2-digit', minute: '2-digit'
                        });
                        const editedEnd = new Date(route.manualEndTime).toLocaleString('es-ES', {
                            day: '2-digit', month: '2-digit', year: 'numeric', 
                            hour: '2-digit', minute: '2-digit'
                        });
                        timeDetails += `<div>Fin: ${originalEnd} → <span style="color: #fbbf24;">${editedEnd}</span></div>`;
                    }
                    
                    if (route.timeEditedBy) {
                        timeDetails += `<div style="color: #9ca3af;">Editado por: ${route.timeEditedBy}</div>`;
                    }
                    
                    timeDetails += '</div>';
                    timeDetailsElement.innerHTML = timeDetails;
                }
            } else {
                timeElement.title = 'Tiempo original de la ruta';
                timeElement.style.textDecoration = 'none';
                
                // Clear time details if showing original times
                const timeDetailsElement = document.getElementById('titanioTimeDetails');
                if (timeDetailsElement) {
                    timeDetailsElement.innerHTML = '';
                }
            }
        } else {
            document.getElementById('titanioDeliveryTime').textContent = "--:--:--";
            
            // Clear time details
            const timeDetailsElement = document.getElementById('titanioTimeDetails');
            if (timeDetailsElement) {
                timeDetailsElement.innerHTML = '';
            }
        }

        // Distance - Calculate if not stored or if stored value is 0
        let distance = 0;
        
        // Prefer OSRM distance for speed calculation (more realistic for roads)
        if (route.osrmDistance && route.osrmDistance > 0) {
            distance = route.osrmDistance;
        } else if (route.linearDistance && route.linearDistance > 0) {
            // Use linear distance * 1.3 as approximation for road distance
            distance = route.linearDistance * 1.3;
        } else if (route.totalDistance && route.totalDistance > 0) {
            distance = route.totalDistance;
        } else {
            // Calculate distance dynamically from route locations
            const linearDistance = calculateRouteDistance(route.invoices);
            // Estimate road distance as 1.3x linear distance
            distance = linearDistance * 1.3;
        }
        
        document.getElementById('titanioTotalDistance').textContent = `${distance.toFixed(2)} KM`;

        // 4.1. Calculate and display speed
        const speedData = calculateRouteSpeed(route, distance);
        
        // Update speed display
        const speedValueElement = document.getElementById('titanioSpeedValue');
        speedValueElement.textContent = speedData.displayText;
        
        // Remove existing speed classes
        speedValueElement.className = speedValueElement.className.replace(/\b(slow|moderate|normal|fast|very-fast)\b/g, '').trim();
        
        // Add new speed class if available
        if (speedData.cssClass) {
            speedValueElement.classList.add(speedData.cssClass);
        }
        
        // Update speed bar
        document.getElementById('titanioSpeedBar').style.width = `${speedData.percentage}%`;
        document.getElementById('titanioSpeedBar').style.background = speedData.barColor;
        
        // Update tooltip with detailed calculation info
        const speedStatRow = document.getElementById('speedStatRow');
        const tooltipEffectiveStartTime = route.manualStartTime || route.startTime;
        const tooltipEffectiveEndTime = route.manualEndTime || route.endTime;
        
        if (tooltipEffectiveStartTime && tooltipEffectiveEndTime && distance > 0) {
            const timeHours = (tooltipEffectiveEndTime - tooltipEffectiveStartTime) / (1000 * 60 * 60);
            const timeSource = route.manualStartTime ? ' (editado manualmente)' : '';
            const tooltipText = `Velocidad promedio: ${speedData.displayText}\n` +
                              `Distancia total: ${distance.toFixed(2)} km\n` +
                              `Tiempo total: ${timeHours.toFixed(2)} horas${timeSource}\n` +
                              `Cálculo: ${distance.toFixed(2)} km ÷ ${timeHours.toFixed(2)} h = ${speedData.speed.toFixed(1)} km/h`;
            speedStatRow.title = tooltipText;
        } else {
            speedStatRow.title = "Velocidad no disponible - faltan datos de tiempo o distancia";
        }

        // 4.5. Initialize Interactive Real Map with Leaflet
        const mapElement = document.getElementById('titanioRealMap');

        // Destroy previous map instance if it exists
        if (historyDetailMap) {
            historyDetailMap.remove();
            historyDetailMap = null;
        }

        mapElement.innerHTML = ''; // Clear previous map

        // Create Leaflet map centered on Venezuela
        historyDetailMap = L.map('titanioRealMap').setView([8.0, -66.0], 6);

        // Add tile layer (CartoDB Voyager - generally cleaner and reliable)
        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            subdomains: 'abcd',
            maxZoom: 19
        }).addTo(historyDetailMap);

        // Create layer group for route elements
        const historyRouteLayerGroup = L.layerGroup().addTo(historyDetailMap);

        // Get unique locations and add markers
        const mapLocations = [];
        const seenMapLocs = new Set();

        route.invoices.forEach(inv => {
            if (!seenMapLocs.has(inv.location) && locationCoords[inv.location]) {
                seenMapLocs.add(inv.location);
                mapLocations.push({
                    name: inv.location,
                    coords: locationCoords[inv.location]
                });
            }
        });

        if (mapLocations.length > 0) {
            const bounds = [];
            const markers = [];

            // Add distribution center marker first
            const base = getBaseLocation();
            if (base) {
                const distributionIcon = L.divIcon({
                    className: 'distribution-center-icon',
                    html: `<div style="background-color:#10b981; width:20px; height:20px; border-radius:50%; border:3px solid white; box-shadow: 0 0 8px rgba(16,185,129,0.6);"></div>`,
                    iconSize: [26, 26],
                    iconAnchor: [13, 13]
                });

                L.marker([base.lat, base.lng], { icon: distributionIcon })
                    .addTo(historyRouteLayerGroup)
                    .bindPopup(`<b>Centro de Distribución</b><br>Galpón Arabito<br><small>Punto de partida</small>`);
                
                bounds.push([base.lat, base.lng]);
            }

            // Add markers for each location
            mapLocations.forEach((loc, index) => {
                const marker = L.marker([loc.coords.lat, loc.coords.lng], {
                    icon: L.divIcon({
                        className: 'custom-marker',
                        html: `<div style="background: #00d9ff; color: #0a0e27; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 2px solid #0a0e27; box-shadow: 0 0 10px #00d9ff;">${index + 1}</div>`,
                        iconSize: [30, 30]
                    })
                }).addTo(historyRouteLayerGroup);

                marker.bindPopup(`<b>${loc.name}</b><br>Parada #${index + 1}`);
                markers.push(marker);
                bounds.push([loc.coords.lat, loc.coords.lng]);
            });

            // Draw linear polyline (yellow/orange for reference)
            if (base && mapLocations.length > 0) {
                const linearPoints = [
                    [base.lat, base.lng],
                    ...mapLocations.map(loc => [loc.coords.lat, loc.coords.lng])
                ];
                
                L.polyline(linearPoints, {
                    color: '#f59e0b',
                    weight: 3,
                    opacity: 0.6,
                    dashArray: '10, 10',
                    smoothFactor: 1
                }).addTo(historyRouteLayerGroup);
            }

            // Draw OSRM route (road route in blue)
            drawOSRMRouteOnHistoryMap(route, historyRouteLayerGroup);

            // Add route legend
            const legend = L.control({ position: 'bottomleft' });
            legend.onAdd = function(map) {
                const div = L.DomUtil.create('div', 'route-legend');
                div.innerHTML = `
                    <div class="route-legend-item">
                        <div class="route-legend-line distribution"></div>
                        <span>Centro de Distribución</span>
                    </div>
                    <div class="route-legend-item">
                        <div class="route-legend-line linear"></div>
                        <span>Distancia Lineal</span>
                    </div>
                    <div class="route-legend-item">
                        <div class="route-legend-line osrm"></div>
                        <span>Ruta por Carretera (OSRM)</span>
                    </div>
                `;
                return div;
            };
            legend.addTo(historyDetailMap);

            // Fit map to show all markers
            if (bounds.length > 0) {
                historyDetailMap.fitBounds(bounds, { padding: [50, 50] });
            }
        }

        // 5. Generate Schematic Map with REAL route locations
        const mapContainer = document.getElementById('titanioSchematicMap');
        mapContainer.innerHTML = '';

        // Get unique locations from invoices and their coordinates
        const routeLocations = [];
        const seenLocations = new Set();

        route.invoices.forEach(inv => {
            if (!seenLocations.has(inv.location) && locationCoords[inv.location]) {
                seenLocations.add(inv.location);
                routeLocations.push({
                    name: inv.location,
                    coords: locationCoords[inv.location]
                });
            }
        });

        if (routeLocations.length === 0) {
            // Fallback if no valid locations
            mapContainer.innerHTML = '<p style="color: var(--cyber-text); text-align: center; padding: 50px;">No hay ubicaciones válidas para mostrar</p>';
        } else {
            // Convert lat/lng to percentage positions for the schematic view
            // Venezuela bounds approximately: lat 0-12, lng -73 to -60
            const latMin = 0, latMax = 12;
            const lngMin = -73, lngMax = -60;

            const points = routeLocations.map(loc => {
                // Normalize coordinates to 0-100 range
                const x = ((loc.coords.lng - lngMin) / (lngMax - lngMin)) * 80 + 10; // 10-90% range
                const y = 90 - ((loc.coords.lat - latMin) / (latMax - latMin)) * 70; // Invert Y, 20-90% range
                return { x, y, name: loc.name };
            });

            // Create SVG for path lines
            const svgNS = "http://www.w3.org/2000/svg";
            const svg = document.createElementNS(svgNS, "svg");
            svg.style.position = 'absolute';
            svg.style.width = '100%';
            svg.style.height = '100%';
            svg.style.left = '0';
            svg.style.top = '0';
            svg.setAttribute('viewBox', '0 0 100 100');
            svg.setAttribute('preserveAspectRatio', 'none');

            // Draw path connecting all points
            if (points.length > 1) {
                let pathD = `M ${points[0].x} ${points[0].y}`;
                for (let i = 1; i < points.length; i++) {
                    const prev = points[i - 1];
                    const curr = points[i];
                    // Create right-angle path for tech/schematic look
                    const midX = (prev.x + curr.x) / 2;
                    pathD += ` L ${midX} ${prev.y} L ${midX} ${curr.y} L ${curr.x} ${curr.y}`;
                }

                const path = document.createElementNS(svgNS, "path");
                path.setAttribute("d", pathD);
                path.setAttribute("stroke", "#f59e0b");
                path.setAttribute("stroke-width", "0.5");
                path.setAttribute("fill", "none");
                path.setAttribute("filter", "drop-shadow(0 0 2px #f59e0b)");
                svg.appendChild(path);
            }

            mapContainer.appendChild(svg);

            // Add nodes for each location
            points.forEach((p, index) => {
                const node = document.createElement('div');
                node.className = 'schematic-node';
                node.style.left = `${p.x}%`;
                node.style.top = `${p.y}%`;
                node.title = p.name; // Tooltip with location name

                // Add number label
                const label = document.createElement('div');
                label.style.position = 'absolute';
                label.style.top = '15px';
                label.style.left = '50%';
                label.style.transform = 'translateX(-50%)';
                label.style.color = 'var(--cyber-accent)';
                label.style.fontSize = '0.7rem';
                label.style.fontWeight = '700';
                label.style.whiteSpace = 'nowrap';
                label.textContent = `${index + 1}`;
                node.appendChild(label);

                mapContainer.appendChild(node);
            });
        }

        console.log("Showing modal...");
        modal.classList.add('show');

        // Fix map tile loading issue - invalidate size after modal is visible
        setTimeout(() => {
            if (historyDetailMap) {
                historyDetailMap.invalidateSize();
            }
        }, 100);
    } catch (e) {
        console.error("Error in openRouteHistoryDetail:", e);
        alert("Error al abrir detalles: " + e.message);
    }
}

function closeHistoryDetailModal() {
    document.getElementById('routeHistoryDetailModal').classList.remove('show');
}

window.closeHistoryDetailModal = closeHistoryDetailModal;

window.openDisableVehiculoModal = openDisableVehiculoModal;
window.closeDisableVehiculoModal = closeDisableVehiculoModal;
window.enableVehiculo = enableVehiculo;
window.clearVehiculoFilters = clearVehiculoFilters;
window.openAssignVehicleModal = openAssignVehicleModal;
window.closeAssignVehicleModal = closeAssignVehicleModal;
window.unassignVehicle = unassignVehicle;
// ==========================================
// ASIGNACIÓN RUTA MODULE LOGIC
// ==========================================


function hideAllScreens() {
    const screens = [
        'gameMenu',
        'routeAssignmentScreen',
        'activeRoutesScreen',
        'routeMapScreen',
        'routeHistoryScreen',
        'transferManagementScreen',
        'driverPerformanceScreen'
    ];
    screens.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
}

function backToMenu() {
    hideAllScreens();
    document.getElementById('gameMenu').style.display = 'grid';
}

function openRouteAssignment() {
    hideAllScreens();
    document.getElementById('routeAssignmentScreen').style.display = 'block';

    // Load eligible vehicles
    const grid = document.getElementById('availableVehiclesGrid');
    grid.innerHTML = '';

    // Filter: Active Vehicle AND Has Driver AND Driver Active AND Vehicle Not in Active Route
    const eligibleVehicles = vehiculos.filter(v => {
        if (v.status !== 'active' || !v.choferId) return false;

        const chofer = choferes.find(c => c.id === v.choferId);
        if (!chofer || chofer.status !== 'active') return false;

        // Check if already in an active route
        const activeRoute = rutas.find(r => r.vehicleId === v.id && r.status === 'active');
        if (activeRoute) return false;

        return true;
    });

    if (eligibleVehicles.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; font-size: 1.2rem; color: var(--text-secondary);">No hay vehículos disponibles para asignar.</p>';
        return;
    }

    eligibleVehicles.forEach(v => {
        const chofer = choferes.find(c => c.id === v.choferId);
        const card = document.createElement('div');
        card.className = 'vehicle-card-select';
        card.onclick = () => openCreateRouteModal(v, chofer);

        card.innerHTML = `
            <i class="fas fa-truck-moving"></i>
            <h4>${v.placa}</h4>
            <p>${v.marca} ${v.modelo}</p>
            <p style="color: var(--blue); font-weight: 500;">${chofer.nombre} ${chofer.apellido}</p>
        `;
        grid.appendChild(card);
    });
}

function openActiveRoutes() {
    hideAllScreens();
    document.getElementById('activeRoutesScreen').style.display = 'block';
    document.getElementById('routeMapScreen').style.display = 'none'; // Ensure map is closed

    renderActiveRoutes();
}

function backToActiveRoutes() {
    document.getElementById('routeMapScreen').style.display = 'none';
    document.getElementById('activeRoutesScreen').style.display = 'block';
    renderActiveRoutes(); // Refresh data
}



// --- Route Creation Logic ---

function openCreateRouteModal(vehicle, chofer) {
    currentRouteVehicle = vehicle;
    tempInvoices = []; // Reset invoices

    document.getElementById('routeVehicleId').value = vehicle.id;
    document.getElementById('routeVehicleTitle').textContent = `Vehículo: ${vehicle.placa} (${chofer.nombre} ${chofer.apellido})`;
    // Set default datetime to now
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('routeDepartureTime').value = now.toISOString().slice(0, 16);

    renderTempInvoices();
    populateLocationSelect();
    updateDistributionCenterStatus(); // Update distribution center status
    document.getElementById('createRouteModal').classList.add('show');
}

function updateDistributionCenterStatus() {
    const statusSpan = document.getElementById('distributionCenterName');
    if (!statusSpan) return;

    const base = getBaseLocation();
    
    // Check if we're using the real Galpon Arabito or a fallback
    if (locationCoords['Galpon Arabito']) {
        // Find the original name from KMZ if possible
        const originalName = Object.keys(locationCoords).find(key => 
            locationCoords[key].lat === base.lat && 
            locationCoords[key].lng === base.lng &&
            key !== 'Galpon Arabito'
        );
        
        if (originalName && originalName !== 'Galpon Arabito') {
            statusSpan.innerHTML = `<span style="color: var(--green);">${originalName}</span>`;
        } else {
            statusSpan.innerHTML = `<span style="color: var(--green);">Galpón Arabito</span>`;
        }
    } else {
        statusSpan.innerHTML = `<span style="color: var(--orange);">San Fernando (Fallback)</span>`;
    }
}

function populateLocationSelect() {
    const select = document.getElementById('invoiceLocation');

    // Add listener for base checkbox if not exists
    const chk = document.getElementById('includeBaseInRoute');
    if (chk) {
        chk.onchange = () => updateRouteDistance();
    }

    // If KMZ is primary, populate from kmzPoints
    if (kmzPoints.length > 0) {
        select.innerHTML = '<option value="">-- Seleccionar --</option>';
        
        // Eliminar duplicados usando Set
        const uniquePoints = [];
        const seenNames = new Set();
        
        kmzPoints.forEach(p => {
            if (!seenNames.has(p.name)) {
                seenNames.add(p.name);
                uniquePoints.push(p);
            }
        });
        
        // Ordenar alfabéticamente
        const sorted = uniquePoints.sort((a, b) => a.name.localeCompare(b.name));
        
        sorted.forEach(p => {
            const option = document.createElement('option');
            option.value = p.name;
            option.textContent = p.name;
            select.appendChild(option);
        });
        
        console.log(`✓ Populated location select with ${sorted.length} unique locations`);
    }
}

function closeCreateRouteModal() {
    document.getElementById('createRouteModal').classList.remove('show');
    currentRouteVehicle = null;
    tempInvoices = [];
}

function addInvoiceTemp() {
    const location = document.getElementById('invoiceLocation').value;
    const number = document.getElementById('invoiceNumber').value.trim();
    const amount = parseFloat(document.getElementById('invoiceAmount').value);

    if (!location || !number || isNaN(amount) || amount <= 0) {
        showMessage('Complete todos los campos de la factura correctamente', 'error');
        return;
    }

    // Check duplicates
    if (tempInvoices.some(inv => inv.number === number)) {
        showMessage('Número de factura ya añadido', 'error');
        return;
    }

    tempInvoices.push({
        id: Date.now(), // Temp ID
        location,
        number,
        amount,
        status: 'pending' // pending, delivered
    });

    // Clear inputs
    document.getElementById('invoiceNumber').value = '';
    document.getElementById('invoiceAmount').value = '';
    document.getElementById('invoiceLocation').focus();

    renderTempInvoices();
}

function removeTempInvoice(id) {
    tempInvoices = tempInvoices.filter(inv => inv.id !== id);
    renderTempInvoices();
}

function renderTempInvoices() {
    const tbody = document.getElementById('tempInvoicesTableBody');
    tbody.innerHTML = '';

    let total = 0;

    tempInvoices.forEach(inv => {
        total += inv.amount;
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${inv.location}</td>
            <td>${inv.invoiceNumber || inv.number || 'N/A'}</td>
            <td>$${inv.amount.toFixed(2)}</td>
            <td>
                <button type="button" class="btn btn-sm btn-danger" onclick="removeTempInvoice(${inv.id})">
                    <i class="fas fa-times"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });

    document.getElementById('tempTotalAmount').textContent = `$${total.toFixed(2)}`;
    updateRouteDistance();
}

function getBaseLocation() {
    // Check if Galpon Arabito is loaded from KMZ
    if (locationCoords['Galpon Arabito']) {
        console.log('✓ Using Galpon Arabito as base:', locationCoords['Galpon Arabito']);
        return locationCoords['Galpon Arabito'];
    }

    // If not found in KMZ, try to find any distribution center-like location
    const distributionKeys = Object.keys(locationCoords).filter(key => 
        key.toLowerCase().includes('arabito') || 
        key.toLowerCase().includes('distribucion') ||
        key.toLowerCase().includes('galpon') ||
        key.toLowerCase().includes('base') ||
        key.toLowerCase().includes('almacen')
    );

    if (distributionKeys.length > 0) {
        const foundKey = distributionKeys[0];
        console.log(`✓ Using ${foundKey} as distribution center:`, locationCoords[foundKey]);
        // Also set it as the standard key for future use
        locationCoords['Galpon Arabito'] = locationCoords[foundKey];
        return locationCoords[foundKey];
    }

    console.warn('⚠️ Galpon Arabito not found in locationCoords, using San Fernando fallback');
    console.log('Available locations:', Object.keys(locationCoords));
    return { lat: 7.8878, lng: -67.4724 }; // San Fernando Default
}

function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
}

function updateRouteDistance() {
    let totalDist = 0;
    let distText = "0 km";

    if (tempInvoices.length > 0) {
        // Start from Base?
        let prevLoc = null;
        const chk = document.getElementById('includeBaseInRoute');
        if (chk && chk.checked) {
            prevLoc = getBaseLocation();
        } else if (tempInvoices.length > 0) {
            // If checking from first point, initializing prevLoc to first point
            prevLoc = locationCoords[tempInvoices[0].location];
        }

        // Loop starting from 2nd item if no base, or 1st item if base
        let startIndex = (chk && chk.checked) ? 0 : 1;

        if (chk && chk.checked) {
            tempInvoices.forEach(inv => {
                const currCoords = locationCoords[inv.location];
                if (currCoords && prevLoc) {
                    totalDist += calculateHaversineDistance(prevLoc.lat, prevLoc.lng, currCoords.lat, currCoords.lng);
                    prevLoc = currCoords;
                }
            });
        } else {
            // If no base, sum distance between points
            for (let i = 1; i < tempInvoices.length; i++) {
                const currCoords = locationCoords[tempInvoices[i].location];
                if (currCoords && prevLoc) {
                    totalDist += calculateHaversineDistance(prevLoc.lat, prevLoc.lng, currCoords.lat, currCoords.lng);
                    prevLoc = currCoords;
                }
            }
        }

        distText = `${totalDist.toFixed(2)} km`;
    }

    // Update UI for Linear Distance
    const totalSpan = document.getElementById('tempTotalDistance');
    if (totalSpan) {
        totalSpan.innerHTML = `Lineal: <b>${distText}</b> <span id="osrmDistance" style="margin-left:15px; color: var(--blue);"><i class="fas fa-satellite-dish"></i> OSRM...</span>`;
    }

    // Trigger OSRM Calculation
    calculateOSRMDistance(tempInvoices);
}

// OSRM Routing Function
async function calculateOSRMDistance(invoices, routeId = null) {
    const osrmSpan = routeId ? document.getElementById(`dist-osrm-${routeId}`) : document.getElementById('osrmDistance');
    const linearSpan = routeId ? document.getElementById(`dist-linear-${routeId}`) : null;

    if (invoices.length === 0) {
        if (osrmSpan) osrmSpan.innerHTML = "";
        return;
    }

    try {
        let base = getBaseLocation();
        let useBase = true;

        // Check checkbox if we are creating a route (routeId null)
        if (!routeId) {
            const chk = document.getElementById('includeBaseInRoute');
            if (chk && !chk.checked) useBase = false;
        } else {
            // For existing routes, check the saved configuration
            const route = rutas.find(r => r.id === routeId);
            if (route && route.hasOwnProperty('includesBase')) {
                useBase = route.includesBase;
                console.log(`Route ${routeId} includesBase:`, useBase);
            } else {
                // Legacy route without includesBase property - default to true for better UX
                useBase = true;
                console.log(`Route ${routeId} legacy route, defaulting includesBase to true`);
            }
        }

        let coordsUrl = "";
        let linearTotal = 0;
        let prevLoc = null;

        if (useBase) {
            coordsUrl = `${base.lng},${base.lat}`;
            prevLoc = base;
        }

        invoices.forEach((inv, i) => {
            let loc = locationCoords[inv.location];
            if (loc) {
                if (coordsUrl === "") {
                    coordsUrl = `${loc.lng},${loc.lat}`; // First point if no base
                    prevLoc = loc;
                } else {
                    coordsUrl += `;${loc.lng},${loc.lat}`;
                    // Calculate linear
                    if (linearSpan && prevLoc) {
                        linearTotal += calculateHaversineDistance(prevLoc.lat, prevLoc.lng, loc.lat, loc.lng);
                        prevLoc = loc;
                    }
                }
            }
        });

        // If only 1 point and no base, distance is 0
        if (!useBase && invoices.length < 2) {
            if (linearSpan) linearSpan.innerText = `0.00 km`;
            if (osrmSpan) osrmSpan.innerHTML = `<b>0.00 km</b>`;
            else if (!routeId) document.getElementById('osrmDistance').innerHTML = ` | Carretera (OSRM): <b>0.00 km</b>`;
            return;
        }

        if (linearSpan) linearSpan.innerText = `${linearTotal.toFixed(2)} km`;

        // Fetch from OSRM Public Demo Server
        const url = `https://router.project-osrm.org/route/v1/driving/${coordsUrl}?overview=false`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
            const meters = data.routes[0].distance;
            const km = (meters / 1000).toFixed(2);
            if (osrmSpan) osrmSpan.innerHTML = `<b>${km} km</b>`; // Simplify for card
            else if (!routeId) document.getElementById('osrmDistance').innerHTML = ` | Carretera (OSRM): <b>${km} km</b>`;
        } else {
            if (osrmSpan) osrmSpan.innerHTML = `<i>No disp.</i>`;
        }

    } catch (error) {
        console.error("OSRM Error:", error);
        if (osrmSpan) osrmSpan.innerHTML = `<i>Error</i>`;
    }
}

// Draw OSRM Route on History Map
async function drawOSRMRouteOnHistoryMap(route, layerGroup) {
    if (!layerGroup) return;

    // Construct coordinates
    let coords = [];

    // Always include base distribution center for history routes
    const base = getBaseLocation();
    console.log('Drawing OSRM route on history map. Base:', base, 'Route ID:', route.id);

    if (base) {
        coords.push(`${base.lng},${base.lat}`);
    }

    // Get unique locations from route invoices
    const seenLocations = new Set();
    route.invoices.forEach(inv => {
        if (!seenLocations.has(inv.location)) {
            seenLocations.add(inv.location);
            const loc = locationCoords[inv.location];
            if (loc) {
                coords.push(`${loc.lng},${loc.lat}`);
            }
        }
    });

    if (coords.length < 2) {
        console.log('Not enough coordinates for OSRM route:', coords.length);
        return;
    }

    const coordsUrl = coords.join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coordsUrl}?overview=full&geometries=geojson`;

    try {
        console.log('Fetching OSRM route from:', url);
        const response = await fetch(url);
        const data = await response.json();

        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
            const routeGeoJSON = data.routes[0].geometry;
            const routeDistance = data.routes[0].distance / 1000; // Convert to km

            console.log('OSRM route loaded successfully. Distance:', routeDistance, 'km');

            // Draw Blue Path (Road Route)
            const osrmRoute = L.geoJSON(routeGeoJSON, {
                style: {
                    color: '#3b82f6', // Bright Blue for OSRM route
                    weight: 4,
                    opacity: 0.8,
                    lineJoin: 'round'
                }
            }).addTo(layerGroup);

            // Add popup to show route info
            osrmRoute.bindPopup(`
                <b>Ruta por Carretera (OSRM)</b><br>
                Distancia: ${routeDistance.toFixed(2)} km<br>
                <small>Ruta optimizada por carreteras</small>
            `);

            console.log('OSRM route drawn successfully on history map');
        } else {
            console.warn('OSRM API returned no valid routes:', data);
        }
    } catch (e) {
        console.error("Error drawing OSRM route on history map:", e);
        // Don't show error to user, just log it
    }
}

// Draw OSRM Route on Map
async function drawOSRMRouteOnMap(route) {
    if (!currentRouteLayerGroup) return;

    // Construct coordinates
    let coords = [];

    // Check if route includes base distribution center
    // Use route.includesBase if available, otherwise default to true for better UX
    const shouldIncludeBase = route.hasOwnProperty('includesBase') ? route.includesBase : true;

    console.log('Drawing OSRM route. Include base:', shouldIncludeBase, 'Route ID:', route.id);

    if (shouldIncludeBase) {
        const base = getBaseLocation();
        console.log('Adding base to OSRM route:', base);
        coords.push(`${base.lng},${base.lat}`);
        
        // Add a special marker for the distribution center
        const distributionIcon = L.divIcon({
            className: 'distribution-center-icon',
            html: `<div style="background-color:#10b981; width:16px; height:16px; border-radius:50%; border:3px solid white; box-shadow: 0 0 8px rgba(16,185,129,0.6);"></div>`,
            iconSize: [22, 22],
            iconAnchor: [11, 11]
        });

        L.marker([base.lat, base.lng], { icon: distributionIcon })
            .addTo(currentRouteLayerGroup)
            .bindPopup(`<b>Centro de Distribución</b><br>Galpón Arabito<br><small>Punto de partida</small>`);
    }

    route.invoices.forEach(inv => {
        const loc = locationCoords[inv.location];
        if (loc) {
            coords.push(`${loc.lng},${loc.lat}`);
        }
    });

    if (coords.length < 2) return;

    const coordsUrl = coords.join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coordsUrl}?overview=full&geometries=geojson`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
            const routeGeoJSON = data.routes[0].geometry;

            // Draw Blue Path (Road)
            L.geoJSON(routeGeoJSON, {
                style: {
                    color: '#3b82f6', // Bright Blue
                    weight: 5,
                    opacity: 0.7,
                    lineJoin: 'round'
                }
            }).addTo(currentRouteLayerGroup);
        }
    } catch (e) {
        console.error("Error drawing OSRM route:", e);
    }
}



function checkTransferProximity() {
    const grid = document.getElementById('transferGridModal');
    const section = document.getElementById('transferSectionModal');
    grid.innerHTML = '';

    // If no temp invoices (route is empty) or no available transfers, hide
    if (tempInvoices.length === 0 || availableTransfers.length === 0) {
        section.style.display = 'none';
        return;
    }

    const matches = [];
    const THRESHOLD_KM = 300; // threshold

    // Check distance between any temp invoice and transfer invoice
    availableTransfers.forEach(transfer => {
        // Skip if already added
        if (tempInvoices.some(inv => inv.dbId === transfer.id)) return;

        // Use 'destination' (legacy check 'location' if old data)
        const destName = transfer.destination || transfer.location;
        const tLoc = locationCoords[destName];
        if (!tLoc) return; // Location not mapped

        let minDist = Infinity;

        tempInvoices.forEach(inv => {
            const iLoc = locationCoords[inv.location];
            if (iLoc) {
                const d = calculateHaversineDistance(iLoc.lat, iLoc.lng, tLoc.lat, tLoc.lng);
                if (d < minDist) minDist = d;
            }
        });

        if (minDist < THRESHOLD_KM) {
            matches.push({ ...transfer, dist: minDist, location: destName });
        }
    });

    matches.sort((a, b) => a.dist - b.dist);

    if (matches.length > 0) {
        section.style.display = 'block';
        matches.forEach(m => {
            const el = document.createElement('div');
            el.className = 'transfer-card-item';
            el.style.border = '1px solid #d97706';
            el.style.padding = '10px';
            el.style.borderRadius = '5px';
            el.style.backgroundColor = '#fff7ed';

            el.innerHTML = `
                <div style="font-weight: bold; color: #b45309;">${m.location}</div>
                <div style="font-size: 0.9em;">$${parseFloat(m.amount).toFixed(2)}</div>
                <div style="font-size: 0.8em; color: #666;">Dist: ${m.dist.toFixed(1)} km</div>
                <button type="button" class="btn btn-sm btn-warning" onclick="addTransferToRoute(${m.id})" style="width: 100%; margin-top: 5px;">
                    <i class="fas fa-plus"></i> Añadir
                </button>
            `;
            grid.appendChild(el);
        });
    } else {
        section.style.display = 'none';
    }
}



window.addTransferToRoute = function (id) {
    const transfer = availableTransfers.find(t => t.id == id); // Loose equality for string/int
    if (!transfer) return;

    // Add to tempInvoices
    tempInvoices.push({
        id: Date.now(),
        location: transfer.location,
        number: `TRF-${transfer.id}`,
        amount: parseFloat(transfer.amount),
        status: 'pending',
        isTransfer: true,
        dbId: transfer.id,
        description: transfer.description
    });

    renderTempInvoices();
    showMessage('Transferencia añadida a la ruta', 'success');
};

async function handleCreateRouteSubmit(e) {
    e.preventDefault();

    if (tempInvoices.length === 0) {
        showMessage('Debe agregar al menos una factura a la ruta', 'error');
        return;
    }

    const departureTime = document.getElementById('routeDepartureTime').value;

    // Get checkbox value for base inclusion
    const chk = document.getElementById('includeBaseInRoute');
    const includesBase = chk ? chk.checked : true; // Default to true if checkbox not found

    const newRoute = {
        vehicleId: currentRouteVehicle.id,
        choferId: currentRouteVehicle.choferId,
        departureTime,
        status: 'active',
        invoices: tempInvoices.map(inv => ({
            id: inv.id,
            invoiceId: inv.dbId || inv.id,
            number: inv.number,
            location: inv.location,
            amount: inv.amount,
            status: 'pending'
        })),
        startTime: Date.now(),
        endTime: null,
        totalDistance: calculateRouteDistance(tempInvoices),
        includesBase: includesBase,
        events: []
    };

    try {
        // Create route via API
        const response = await ApiService.createRuta(newRoute);
        console.log('Route created via API:', response);
        
        // Add to local array with the returned ID
        const createdRoute = {
            ...newRoute,
            id: response.id || Date.now()
        };
        rutas.push(createdRoute);

        // Process Transfers
        for (const inv of newRoute.invoices) {
            if (inv.invoiceId && tempInvoices.find(t => t.dbId === inv.invoiceId)) {
                try {
                    await ApiService.updateTransferInvoice(inv.invoiceId, 'picked', createdRoute.id);
                } catch (err) {
                    console.error('Failed to update transfer status', err);
                }
            }
        }

        closeCreateRouteModal();
        showMessage('Ruta creada exitosamente y guardada en la base de datos', 'success');
        updateDashboard(); // Refresh counts

        // Redirect to Active Routes
        openActiveRoutes();
    } catch (error) {
        console.error('Error creating route:', error);
        showMessage('Error al crear la ruta en la base de datos', 'error');
    }
}

// --- Active Routes Dashboard ---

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
        card.onclick = () => openRouteMap(route.id);

        card.innerHTML = `
            <div class="route-card-header">
                <h4>Ruta #${route.id.toString().slice(-4)}</h4>
                <span><i class="fas fa-chevron-right"></i></span>
            </div>
            <div class="route-card-body">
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
        `;
        grid.appendChild(card);
    });
}

// --- Map Logic & Gameplay ---

// Legacy map functions removed (duplicates)

// ==========================================
// MAP & VISUALIZATION HELPERS
// ==========================================



// ==========================================
// EVENT & TIMELINE LOGIC
// ==========================================

let isPickingLocation = false;

// Event Selection for Leaflet
function startEventSelection() {
    isPickingLocation = true;
    document.getElementById('venezuelaMap').classList.add('picking-location');
    showMessage('Haga clic en el mapa para indicar dónde ocurrió el evento', 'info');
    // Click listener already added in initLeafletMap
}

// Remove legacy drawRouteLines and alignMapOverlays
// ...


let currentEventCoords = null;

function openEventModal(coords) {
    currentEventCoords = coords;
    document.getElementById('eventModal').classList.add('show');

    // Reset form
    document.getElementById('eventForm').reset();
    document.querySelectorAll('.event-fields').forEach(el => el.style.display = 'none');
}

function closeEventModal() {
    document.getElementById('eventModal').classList.remove('show');
    currentEventCoords = null;
}

// Event Type change listener
document.addEventListener('DOMContentLoaded', function () {
    const eventTypeSelect = document.getElementById('eventType');
    if (eventTypeSelect) {
        eventTypeSelect.addEventListener('change', function () {
            document.querySelectorAll('.event-fields').forEach(el => el.style.display = 'none');

            const val = this.value;
            if (val === 'Descanso') document.getElementById('restFields').style.display = 'block';
            if (val === 'Avería' || val === 'Imprevisto') document.getElementById('descFields').style.display = 'block';
            if (val === 'Accidente') document.getElementById('accidentFields').style.display = 'block';
        });
    }

    const eventForm = document.getElementById('eventForm');
    if (eventForm) {
        eventForm.addEventListener('submit', handleEventSubmit);
    }
});

async function handleEventSubmit(e) {
    e.preventDefault();

    const type = document.getElementById('eventType').value;
    const routeIndex = rutas.findIndex(r => r.id === currentRouteId);
    if (routeIndex === -1) return;

    const route = rutas[routeIndex];
    if (!route.events) route.events = [];

    const newEvent = {
        id: Date.now(),
        type,
        timestamp: Date.now(),
        coords: currentEventCoords
    };

    // Collect specific data
    if (type === 'Descanso') {
        newEvent.place = document.getElementById('restPlaceName').value || 'Ubicación Manual';
        newEvent.description = `Descanso en ${newEvent.place}`;
    } else if (type === 'Avería' || type === 'Imprevisto') {
        newEvent.description = document.getElementById('eventDescription').value;
    } else if (type === 'Accidente') {
        const loss = document.getElementById('accidentLoss').value;
        const action = document.querySelector('input[name="accidentAction"]:checked').value;
        newEvent.loss = loss;
        newEvent.action = action;
        newEvent.description = `Accidente. Pérdida estimada: $${loss}. Acción: ${action === 'reassign' ? 'CANCELAR Y REASIGNAR' : 'Continuar'}`;

        if (action === 'reassign') {
            handleAccidentReassignment(routeIndex, newEvent);
            return; // Special flow
        }
    }

    try {
        // Add event via API
        await ApiService.addRouteEvent(currentRouteId, newEvent);

        // Update local data
        route.events.push(newEvent);

        closeEventModal();
        showMessage('Evento registrado correctamente', 'success');
        renderMapRoute(route); // Refresh map to show marker
    } catch (error) {
        console.error('Error adding event:', error);
        showMessage('Error al registrar el evento', 'error');
    }
}

async function handleAccidentReassignment(routeIndex, accidentEvent) {
    const oldRoute = rutas[routeIndex];

    try {
        // 1. Add accident event to route
        await ApiService.addRouteEvent(oldRoute.id, accidentEvent);

        // 2. Mark old route as Interrupted via API
        await ApiService.updateRuta(oldRoute.id, {
            status: 'interrupted',
            endTime: Date.now()
        });

        // Update local data
        oldRoute.status = 'interrupted';
        oldRoute.endTime = Date.now();
        oldRoute.events.push(accidentEvent);

        // 3. Find pending invoices
        const pendingInvoices = oldRoute.invoices.filter(i => i.status === 'pending');

        if (pendingInvoices.length > 0) {
            alert(`Ruta #${oldRoute.id} cancelada por accidente. Las ${pendingInvoices.length} facturas pendientes deben ser reasignadas manualmente en una nueva ruta.`);
        }

        closeEventModal();
        backToActiveRoutes();
        showMessage('Ruta cancelada por accidente', 'warning');
    } catch (error) {
        console.error('Error handling accident reassignment:', error);
        showMessage('Error al procesar el accidente', 'error');
    }
}

// Timeline & Summary
function closeSummaryModal() {
    document.getElementById('summaryModal').classList.remove('show');
    // Go back to list
    backToActiveRoutes();
}

// Override concludeRoute to show summary and save to database
window.concludeRoute = async function () {
    if (!confirm('¿Está seguro de finalizar esta ruta?')) return;

    const routeIndex = rutas.findIndex(r => r.id === currentRouteId);
    if (routeIndex === -1) return;

    const route = rutas[routeIndex];
    const endTime = Date.now();

    try {
        // Calculate distances if not already calculated
        if (!route.totalDistance || route.totalDistance === 0) {
            route.totalDistance = calculateRouteDistance(route.invoices);
            console.log('Calculated route distance:', route.totalDistance);
        }

        // Calculate and store both linear and OSRM distances
        const distances = await calculateAndStoreDistances(route);

        // Update via API first with distances
        await ApiService.completeRoute(currentRouteId, endTime, distances);

        // Update local data
        route.status = 'completed';
        route.endTime = endTime;

        showSummaryModal(route);
        showMessage('¡Ruta completada exitosamente!', 'success');
    } catch (error) {
        console.error('Error completing route:', error);
        showMessage('Error al completar la ruta', 'error');
    }
};

function showSummaryModal(route) {
    const modal = document.getElementById('summaryModal');

    // Calculate total duration
    const durationMs = route.endTime - route.startTime;
    const hours = Math.floor(durationMs / (1000 * 60 * 60));
    const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));

    document.getElementById('summaryTotalTime').textContent = `${hours}h ${minutes}m`;
    document.getElementById('summaryEventCount').textContent = (route.events || []).length;

    const totalDelivered = route.invoices
        .filter(i => i.status === 'delivered')
        .reduce((sum, i) => sum + i.amount, 0);
    document.getElementById('summaryTotalAmount').textContent = `$${totalDelivered.toFixed(2)}`;

    // Build Timeline
    const timeline = document.getElementById('summaryTimeline');
    timeline.innerHTML = '';

    // 1. Start
    addTimelineItem(timeline, route.startTime, 'Inicio de Ruta', 'Salida del centro de distribución', 'primary');

    // 2. Events & Deliveries mixed? 
    // We don't track delivery timestamps in this MVP (only status). 
    // Let's show Events.
    if (route.events) {
        route.events.forEach(evt => {
            let className = 'warning';
            if (evt.type === 'Accidente') className = 'danger';
            addTimelineItem(timeline, evt.timestamp, evt.type, evt.description, className);
        });
    }

    // 3. End
    addTimelineItem(timeline, route.endTime, 'Ruta Completada', 'Todas las entregas finalizadas', 'primary');

    modal.classList.add('show');
}

function addTimelineItem(container, timestamp, title, desc, colorClass) {
    const date = new Date(timestamp);
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const item = document.createElement('div');
    item.className = `timeline-item ${colorClass}`;
    item.innerHTML = `
        <div class="timeline-time">${timeStr}</div>
        <div class="timeline-content">
            <h5>${title}</h5>
            <p>${desc}</p>
        </div>
    `;
    container.appendChild(item);
}

function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    return d;
}

function deg2rad(deg) {
    return deg * (Math.PI / 180);
}




function calculateRouteDistance(invoices) {
    if (!invoices || invoices.length === 0) return 0;
    
    let totalDistance = 0;
    let prevLocation = getBaseLocation(); // Start from distribution center
    
    // Get unique locations in order
    const uniqueLocations = [];
    const seenLocations = new Set();
    
    invoices.forEach(inv => {
        if (!seenLocations.has(inv.location) && locationCoords[inv.location]) {
            seenLocations.add(inv.location);
            uniqueLocations.push({
                name: inv.location,
                coords: locationCoords[inv.location]
            });
        }
    });
    
    // Calculate distance between consecutive locations
    uniqueLocations.forEach(loc => {
        if (prevLocation && loc.coords) {
            const dist = calculateHaversineDistance(
                prevLocation.lat, 
                prevLocation.lng, 
                loc.coords.lat, 
                loc.coords.lng
            );
            totalDistance += dist;
            prevLocation = loc.coords;
        }
    });
    
    return totalDistance;
}

function calculateTotalRouteDistance(invoices) {
    let totalDist = 0;
    let prevLoc = getBaseLocation();
    invoices.forEach(inv => {
        const currCoords = locationCoords[inv.location];
        if (currCoords && prevLoc) {
            totalDist += calculateHaversineDistance(prevLoc.lat, prevLoc.lng, currCoords.lat, currCoords.lng);
            prevLoc = currCoords;
        }
    });
    return totalDist;
}

// ==========================================
// TRANSFER MANAGEMENT UI (Appended)
// ==========================================

function openTransferManagement() {
    hideAllScreens();
    document.getElementById('transferManagementScreen').style.display = 'block';

    // Populate dropdowns with KMZ points or locations
    const originSelect = document.getElementById('transferOrigin');
    const destSelect = document.getElementById('transferDestination');

    // Helper to Populate
    // Ensure kmzPoints is populated
    const populate = (sel) => {
        sel.innerHTML = '<option value="">-- Seleccionar --</option>';
        const sorted = [...kmzPoints].sort((a, b) => a.name.localeCompare(b.name));
        sorted.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.name;
            opt.textContent = p.name;
            sel.appendChild(opt);
        });
    };

    if (originSelect.options.length <= 1) populate(originSelect);
    if (destSelect.options.length <= 1) populate(destSelect);

    loadTransferTable();
}

async function loadTransferTable() {
    const search = document.getElementById('filterTransferSearch').value;
    const date = document.getElementById('filterTransferDate').value;
    const status = document.getElementById('filterTransferStatus').value;

    const tbody = document.getElementById('transferTableBody');
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Cargando...</td></tr>';

    try {
        const transfers = await ApiService.getTransferInvoices({ search, date, status });
        tbody.innerHTML = '';

        if (!transfers || transfers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No se encontraron facturas.</td></tr>';
            return;
        }

        transfers.forEach(t => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
            <td>${new Date(t.created_at).toLocaleDateString()}</td>
            <td>${t.invoice_number}</td>
            <td>${t.origin} <i class="fas fa-arrow-right"></i> ${t.destination}</td>
            <td>$${parseFloat(t.amount).toFixed(2)}</td>
            <td><span class="badge badge-${t.status === 'pending' ? 'warning' : (t.status === 'picked' ? 'info' : 'success')}">${t.status}</span></td>
            <td>
                ${t.status === 'pending' ? `
                <button class="btn btn-sm btn-primary" onclick="openEditTransfer(${t.id}, '${t.origin}', '${t.destination}', '${t.invoice_number}', ${t.amount}, '${t.description || ''}')">
                    <i class="fas fa-edit"></i>
                </button>
                ` : '<small class="text-muted">En proceso/Entregado</small>'}
            </td>
        `;
            tbody.appendChild(tr);
        });
    } catch (e) {
        console.error(e);
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:red;">Error al cargar datos.</td></tr>';
    }
}

// Form Handling
function resetTransferForm() {
    document.getElementById('transferForm').reset();
    document.getElementById('transferId').value = '';
    document.getElementById('transferFormTitle').textContent = 'Registrar Factura';
}

window.openEditTransfer = function (id, origin, dest, num, amount, desc) {
    document.getElementById('transferId').value = id;
    document.getElementById('transferOrigin').value = origin;
    document.getElementById('transferDestination').value = dest;
    document.getElementById('transferNumber').value = num;
    document.getElementById('transferAmount').value = amount;
    document.getElementById('transferDesc').value = desc;
    document.getElementById('transferFormTitle').textContent = 'Editar Factura #' + num;
}

document.getElementById('transferForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const id = document.getElementById('transferId').value;
    const data = {
        origin: document.getElementById('transferOrigin').value,
        destination: document.getElementById('transferDestination').value,
        invoice_number: document.getElementById('transferNumber').value,
        amount: document.getElementById('transferAmount').value,
        description: document.getElementById('transferDesc').value
    };

    if (data.origin === data.destination) {
        alert("El origen y destino no pueden ser iguales.");
        return;
    }

    try {
        let res;
        if (id) {
            // Update
            res = await ApiService.updateTransferInvoice(id, data);
        } else {
            // Create
            res = await ApiService.createTransferInvoice(data);
        }

        // Also refresh global availableTransfers for Route Creation
        const transfers = await ApiService.getTransferInvoices('pending');
        if (Array.isArray(transfers)) availableTransfers = transfers;

        resetTransferForm();
        loadTransferTable();
        alert(res.message || 'Operación exitosa');

    } catch (err) {
        console.error(err);
        alert('Error al guardar.');
    }
});
// Debug functions for testing database connectivity
window.testDatabaseConnection = async function() {
    try {
        console.log('Testing database connection...');
        
        // Test choferes
        const choferes = await ApiService.getChoferes();
        console.log('✓ Choferes loaded:', choferes.length);
        
        // Test vehiculos
        const vehiculos = await ApiService.getVehiculos();
        console.log('✓ Vehiculos loaded:', vehiculos.length);
        
        // Test rutas
        const rutas = await ApiService.getRutas();
        console.log('✓ Rutas loaded:', rutas.length);
        
        console.log('Database connection test completed successfully!');
        showMessage('Conexión a la base de datos exitosa', 'success');
        
        return { choferes: choferes.length, vehiculos: vehiculos.length, rutas: rutas.length };
    } catch (error) {
        console.error('Database connection test failed:', error);
        showMessage('Error de conexión a la base de datos', 'error');
        throw error;
    }
};

window.debugRouteStorage = async function() {
    try {
        console.log('=== ROUTE STORAGE DEBUG ===');
        
        // Check local rutas array
        console.log('Local rutas array:', rutas.length);
        console.log('Active routes:', rutas.filter(r => r.status === 'active').length);
        console.log('Completed routes:', rutas.filter(r => r.status === 'completed').length);
        
        // Check database rutas
        const dbRutas = await ApiService.getRutas();
        console.log('Database rutas:', dbRutas.length);
        console.log('DB Active routes:', dbRutas.filter(r => r.status === 'active').length);
        console.log('DB Completed routes:', dbRutas.filter(r => r.status === 'completed').length);
        
        // Check localStorage
        const localStorageRutas = localStorage.getItem('rutas');
        console.log('localStorage rutas:', localStorageRutas ? JSON.parse(localStorageRutas).length : 'None');
        
        console.log('=== END DEBUG ===');
        
        return {
            local: rutas.length,
            database: dbRutas.length,
            localStorage: localStorageRutas ? JSON.parse(localStorageRutas).length : 0
        };
    } catch (error) {
        console.error('Debug failed:', error);
        throw error;
    }
};

// Function to force refresh route data from database
window.refreshRouteData = async function() {
    try {
        console.log('Refreshing route data from database...');
        const rutasData = await ApiService.getRutas();
        rutas = Array.isArray(rutasData) ? rutasData : [];
        console.log('✓ Routes refreshed from database:', rutas.length);
        showMessage('Datos de rutas actualizados desde la base de datos', 'success');
        
        // Refresh any open views
        if (document.getElementById('routeHistoryScreen').style.display === 'block') {
            loadRouteHistoryFromAPI();
        }
        if (document.getElementById('activeRoutesScreen').style.display === 'block') {
            renderActiveRoutes();
        }
        
        return rutas.length;
    } catch (error) {
        console.error('Failed to refresh route data:', error);
        showMessage('Error al actualizar datos de rutas', 'error');
        throw error;
    }
};
// Debug function for distance calculation
window.debugRouteDistance = function(routeId) {
    const route = rutas.find(r => r.id == routeId);
    if (!route) {
        console.error('Route not found:', routeId);
        return;
    }
    
    console.log('=== ROUTE DISTANCE DEBUG ===');
    console.log('Route ID:', route.id);
    console.log('Stored totalDistance:', route.totalDistance);
    console.log('Invoices:', route.invoices.length);
    
    // Calculate distance step by step
    const baseLocation = getBaseLocation();
    console.log('Base location:', baseLocation);
    
    let totalDistance = 0;
    let prevLocation = baseLocation;
    
    const uniqueLocations = [];
    const seenLocations = new Set();
    
    route.invoices.forEach(inv => {
        if (!seenLocations.has(inv.location)) {
            seenLocations.add(inv.location);
            const coords = locationCoords[inv.location];
            if (coords) {
                uniqueLocations.push({
                    name: inv.location,
                    coords: coords
                });
                console.log(`Location: ${inv.location}`, coords);
            } else {
                console.warn(`No coordinates found for: ${inv.location}`);
            }
        }
    });
    
    console.log('Unique locations:', uniqueLocations.length);
    
    uniqueLocations.forEach((loc, index) => {
        if (prevLocation && loc.coords) {
            const dist = calculateHaversineDistance(
                prevLocation.lat, 
                prevLocation.lng, 
                loc.coords.lat, 
                loc.coords.lng
            );
            console.log(`Distance ${index + 1}: ${prevLocation.lat},${prevLocation.lng} -> ${loc.coords.lat},${loc.coords.lng} = ${dist.toFixed(2)} km`);
            totalDistance += dist;
            prevLocation = loc.coords;
        }
    });
    
    console.log('Calculated total distance:', totalDistance.toFixed(2), 'km');
    console.log('=== END DEBUG ===');
    
    return {
        stored: route.totalDistance,
        calculated: totalDistance,
        locations: uniqueLocations.length,
        baseLocation: baseLocation
    };
};
// Function to calculate and store both linear and OSRM distances
async function calculateAndStoreDistances(route) {
    try {
        console.log('Calculating distances for route:', route.id);
        
        // Calculate linear distance
        const linearDistance = calculateRouteDistance(route.invoices);
        route.linearDistance = linearDistance;
        
        // Calculate OSRM distance
        const osrmDistance = await calculateOSRMDistanceValue(route.invoices, route.includesBase);
        route.osrmDistance = osrmDistance;
        
        console.log('Distances calculated:', {
            linear: linearDistance.toFixed(2),
            osrm: osrmDistance.toFixed(2)
        });
        
        return { linear: linearDistance, osrm: osrmDistance };
    } catch (error) {
        console.error('Error calculating distances:', error);
        // Set fallback values
        route.linearDistance = route.totalDistance || 0;
        route.osrmDistance = 0;
        return { linear: route.linearDistance, osrm: 0 };
    }
}

// Function to get OSRM distance value (without DOM manipulation)
async function calculateOSRMDistanceValue(invoices, includesBase = true) {
    if (invoices.length === 0) return 0;

    try {
        let base = getBaseLocation();
        let coordsUrl = "";
        
        if (includesBase) {
            coordsUrl = `${base.lng},${base.lat}`;
        }

        invoices.forEach((inv, i) => {
            let loc = locationCoords[inv.location];
            if (loc) {
                if (coordsUrl === "") {
                    coordsUrl = `${loc.lng},${loc.lat}`;
                } else {
                    coordsUrl += `;${loc.lng},${loc.lat}`;
                }
            }
        });

        // If only 1 point and no base, distance is 0
        if (!includesBase && invoices.length < 2) {
            return 0;
        }

        // Fetch from OSRM Public Demo Server
        const url = `https://router.project-osrm.org/route/v1/driving/${coordsUrl}?overview=false`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
            const meters = data.routes[0].distance;
            const km = meters / 1000;
            return km;
        } else {
            console.warn('OSRM API returned no valid route');
            return 0;
        }

    } catch (error) {
        console.error("OSRM Error:", error);
        return 0;
    }
}
// ==========================================
// DRIVER PERFORMANCE MODULE
// ==========================================

function openDriverPerformance() {
    hideAllScreens();
    document.getElementById('driverPerformanceScreen').style.display = 'block';
    loadDriverPerformanceCards();
}

function loadDriverPerformanceCards() {
    const grid = document.getElementById('driversPerformanceGrid');
    grid.innerHTML = '';

    if (choferes.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">No hay conductores registrados.</p>';
        return;
    }

    choferes.forEach(chofer => {
        if (chofer.status !== 'active') return; // Only show active drivers

        // Calculate driver statistics
        const driverRoutes = rutas.filter(r => r.choferId === chofer.id && r.status === 'completed');
        const totalRoutes = driverRoutes.length;
        const totalDeliveries = driverRoutes.reduce((sum, route) => sum + (route.invoices ? route.invoices.filter(i => i.status === 'delivered').length : 0), 0);
        
        // Calculate average delivery time
        let avgTimeText = 'N/A';
        if (driverRoutes.length > 0) {
            const totalTime = driverRoutes.reduce((sum, route) => {
                if (route.endTime && route.startTime) {
                    return sum + (route.endTime - route.startTime);
                }
                return sum;
            }, 0);
            
            if (totalTime > 0) {
                const avgTime = totalTime / driverRoutes.length;
                const hours = Math.floor(avgTime / 3600000);
                const minutes = Math.floor((avgTime % 3600000) / 60000);
                avgTimeText = `${hours}h ${minutes}m`;
            }
        }

        // Calculate efficiency (deliveries per hour)
        let efficiency = 0;
        if (totalDeliveries > 0 && driverRoutes.length > 0) {
            const totalHours = driverRoutes.reduce((sum, route) => {
                if (route.endTime && route.startTime) {
                    return sum + ((route.endTime - route.startTime) / 3600000);
                }
                return sum;
            }, 0);
            
            if (totalHours > 0) {
                efficiency = Math.round((totalDeliveries / totalHours) * 100) / 100;
            }
        }

        const card = document.createElement('div');
        card.className = 'driver-performance-card';
        card.onclick = () => openDriverPerformanceDetail(chofer);

        const initials = `${chofer.nombre.charAt(0)}${chofer.apellido.charAt(0)}`.toUpperCase();

        card.innerHTML = `
            <div class="driver-card-header">
                <div class="driver-avatar">${initials}</div>
                <div class="driver-info">
                    <h4>${chofer.nombre} ${chofer.apellido}</h4>
                    <p>Cédula: ${chofer.cedula}</p>
                </div>
            </div>
            <div class="driver-stats">
                <div class="driver-stat">
                    <div class="driver-stat-number">${totalRoutes}</div>
                    <div class="driver-stat-label">Rutas</div>
                </div>
                <div class="driver-stat">
                    <div class="driver-stat-number">${totalDeliveries}</div>
                    <div class="driver-stat-label">Entregas</div>
                </div>
                <div class="driver-stat">
                    <div class="driver-stat-number">${avgTimeText}</div>
                    <div class="driver-stat-label">Tiempo Prom.</div>
                </div>
                <div class="driver-stat">
                    <div class="driver-stat-number">${efficiency}</div>
                    <div class="driver-stat-label">Entregas/h</div>
                </div>
            </div>
        `;

        grid.appendChild(card);
    });
}

function openDriverPerformanceDetail(chofer) {
    const modal = document.getElementById('driverPerformanceModal');
    document.getElementById('driverPerformanceTitle').textContent = `Rendimiento: ${chofer.nombre} ${chofer.apellido}`;

    // Store current driver data for filtering
    currentDriverData = chofer;
    
    // Get driver's completed routes
    const driverRoutes = rutas.filter(r => r.choferId === chofer.id && r.status === 'completed');
    allDriverRoutes = driverRoutes;
    
    // Calculate statistics
    const totalRoutes = driverRoutes.length;
    const totalDeliveries = driverRoutes.reduce((sum, route) => sum + (route.invoices ? route.invoices.filter(i => i.status === 'delivered').length : 0), 0);
    
    // Calculate average time using effective times (manual if available, otherwise original)
    let avgTime = 0;
    let avgTimeText = '0h 0m';
    if (driverRoutes.length > 0) {
        const totalTime = driverRoutes.reduce((sum, route) => {
            const effectiveStartTime = route.manualStartTime || route.startTime;
            const effectiveEndTime = route.manualEndTime || route.endTime;
            
            if (effectiveEndTime && effectiveStartTime) {
                return sum + (effectiveEndTime - effectiveStartTime);
            }
            return sum;
        }, 0);
        
        if (totalTime > 0) {
            avgTime = totalTime / driverRoutes.length;
            const hours = Math.floor(avgTime / 3600000);
            const minutes = Math.floor((avgTime % 3600000) / 60000);
            avgTimeText = `${hours}h ${minutes}m`;
        }
    }

    // Calculate efficiency
    let efficiency = 0;
    if (totalDeliveries > 0 && driverRoutes.length > 0) {
        const totalHours = driverRoutes.reduce((sum, route) => {
            if (route.endTime && route.startTime) {
                return sum + ((route.endTime - route.startTime) / 3600000);
            }
            return sum;
        }, 0);
        
        if (totalHours > 0) {
            efficiency = Math.round((totalDeliveries / totalHours) * 100);
        }
    }

    // Update statistics
    document.getElementById('driverTotalRoutes').textContent = totalRoutes;
    document.getElementById('driverAvgTime').textContent = avgTimeText;
    document.getElementById('driverTotalDeliveries').textContent = totalDeliveries;
    document.getElementById('driverEfficiency').textContent = `${efficiency}%`;

    // Populate destination filter
    populateDestinationFilter(driverRoutes);

    // Reset filters to default
    document.getElementById('performanceTimeFilter').value = 'all';
    document.getElementById('destinationFilter').value = 'all';
    document.getElementById('customDateRange').style.display = 'none';

    // Populate delivery times table with all data initially
    updateDeliveryTimesTable(driverRoutes);

    // Create performance chart
    createDriverPerformanceChart(driverRoutes);

    modal.classList.add('show');
}

function closeDriverPerformanceModal() {
    document.getElementById('driverPerformanceModal').classList.remove('show');
}

function createDriverPerformanceChart(driverRoutes) {
    const canvas = document.getElementById('driverPerformanceChart');
    const ctx = canvas.getContext('2d');
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (driverRoutes.length === 0) {
        ctx.fillStyle = '#666';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('No hay datos suficientes para mostrar la gráfica', canvas.width / 2, canvas.height / 2);
        return;
    }

    // Prepare data - last 10 routes or all if less than 10
    const chartRoutes = driverRoutes.slice(-10);
    const maxRoutes = Math.max(10, chartRoutes.length);
    const padding = 40;
    const chartWidth = canvas.width - (padding * 2);
    const chartHeight = canvas.height - (padding * 2);

    // Calculate delivery times per route (in hours)
    const deliveryTimes = chartRoutes.map(route => {
        if (route.endTime && route.startTime) {
            return (route.endTime - route.startTime) / 3600000; // Convert to hours
        }
        return 0;
    });

    const maxTime = Math.max(...deliveryTimes, 1);
    const minTime = Math.min(...deliveryTimes, 0);
    const timeRange = maxTime - minTime || 1;

    // Draw axes
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1;
    
    // Y-axis
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, canvas.height - padding);
    ctx.stroke();
    
    // X-axis
    ctx.beginPath();
    ctx.moveTo(padding, canvas.height - padding);
    ctx.lineTo(canvas.width - padding, canvas.height - padding);
    ctx.stroke();

    // Draw grid lines and labels
    ctx.fillStyle = '#666';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';

    // Y-axis labels (time)
    for (let i = 0; i <= 5; i++) {
        const y = canvas.height - padding - (i * chartHeight / 5);
        const timeValue = minTime + (i * timeRange / 5);
        
        ctx.fillText(`${timeValue.toFixed(1)}h`, padding - 20, y + 4);
        
        // Grid line
        ctx.strokeStyle = '#f0f0f0';
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(canvas.width - padding, y);
        ctx.stroke();
    }

    // Draw line chart
    if (deliveryTimes.length > 1) {
        ctx.strokeStyle = '#4a90e2';
        ctx.lineWidth = 3;
        ctx.beginPath();

        deliveryTimes.forEach((time, index) => {
            const x = padding + (index * chartWidth / Math.max(chartRoutes.length - 1, 1));
            const y = canvas.height - padding - ((time - minTime) / timeRange * chartHeight);
            
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        
        ctx.stroke();

        // Draw points with performance indicators
        deliveryTimes.forEach((time, index) => {
            const x = padding + (index * chartWidth / Math.max(chartRoutes.length - 1, 1));
            const y = canvas.height - padding - ((time - minTime) / timeRange * chartHeight);
            
            // Check if this route has delays
            const route = chartRoutes[index];
            const delayInfo = checkForDelays(route, currentDriverData ? currentDriverData.id : null);
            
            // Color code points based on performance
            if (delayInfo.hasSignificantDelay) {
                ctx.fillStyle = '#ef4444'; // Red for delays
            } else if (time <= 4) {
                ctx.fillStyle = '#10b981'; // Green for good performance
            } else if (time <= 8) {
                ctx.fillStyle = '#f59e0b'; // Yellow for average
            } else {
                ctx.fillStyle = '#ef4444'; // Red for poor performance
            }
            
            ctx.beginPath();
            ctx.arc(x, y, delayInfo.hasSignificantDelay ? 6 : 4, 0, 2 * Math.PI);
            ctx.fill();
            
            // Add border for delayed routes
            if (delayInfo.hasSignificantDelay) {
                ctx.strokeStyle = '#dc2626';
                ctx.lineWidth = 2;
                ctx.stroke();
            }
        });
    }

    // X-axis labels (route numbers or dates)
    ctx.fillStyle = '#666';
    ctx.textAlign = 'center';
    ctx.font = '10px Arial';
    chartRoutes.forEach((route, index) => {
        const x = padding + (index * chartWidth / Math.max(chartRoutes.length - 1, 1));
        const label = route.startTime ? 
            new Date(route.startTime).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }) :
            `R${route.id.toString().slice(-2)}`;
        ctx.fillText(label, x, canvas.height - padding + 20);
    });

    // Chart title
    ctx.fillStyle = '#333';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    const title = driverRoutes.length === allDriverRoutes.length ? 
        'Tiempo de Entrega por Ruta (Últimas 10)' : 
        `Tiempo de Entrega Filtrado (${driverRoutes.length} rutas)`;
    ctx.fillText(title, canvas.width / 2, 20);

    // Legend
    ctx.font = '10px Arial';
    ctx.textAlign = 'left';
    const legendY = canvas.height - 10;
    
    // Green dot
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(padding, legendY, 3, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#666';
    ctx.fillText('Excelente', padding + 10, legendY + 3);
    
    // Yellow dot
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(padding + 80, legendY, 3, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#666';
    ctx.fillText('Promedio', padding + 90, legendY + 3);
    
    // Red dot
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(padding + 160, legendY, 3, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#666';
    ctx.fillText('Retraso', padding + 170, legendY + 3);
}

// ==========================================
// DRIVER PERFORMANCE FILTERING AND ANALYTICS
// ==========================================

let currentDriverData = null;
let allDriverRoutes = [];

function filterDriverPerformance() {
    if (!currentDriverData || !allDriverRoutes.length) return;

    const timeFilter = document.getElementById('performanceTimeFilter').value;
    const destinationFilter = document.getElementById('destinationFilter').value;
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;

    // Show/hide custom date range
    const customDateRange = document.getElementById('customDateRange');
    if (timeFilter === 'custom') {
        customDateRange.style.display = 'flex';
    } else {
        customDateRange.style.display = 'none';
    }

    // Filter routes by date
    let filteredRoutes = allDriverRoutes.filter(route => {
        if (!route.startTime) return false;
        
        const routeDate = new Date(route.startTime);
        const now = new Date();
        
        switch (timeFilter) {
            case 'week':
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                return routeDate >= weekAgo;
            case 'month':
                const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                return routeDate >= monthAgo;
            case 'quarter':
                const quarterAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
                return routeDate >= quarterAgo;
            case 'year':
                const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
                return routeDate >= yearAgo;
            case 'custom':
                if (startDate && endDate) {
                    const start = new Date(startDate);
                    const end = new Date(endDate);
                    end.setHours(23, 59, 59, 999); // Include full end date
                    return routeDate >= start && routeDate <= end;
                }
                return true;
            default:
                return true;
        }
    });

    // Filter by destination
    if (destinationFilter && destinationFilter !== 'all') {
        filteredRoutes = filteredRoutes.filter(route => {
            return route.invoices && route.invoices.some(invoice => 
                invoice.location === destinationFilter
            );
        });
    }

    // Update table with filtered data
    updateDeliveryTimesTable(filteredRoutes);
    
    // Update chart with filtered data
    createDriverPerformanceChart(filteredRoutes);
    
    // Update statistics
    updateDriverStatistics(filteredRoutes);
}

function updateDeliveryTimesTable(routes) {
    const tableBody = document.getElementById('driverDeliveryTimesTable');
    tableBody.innerHTML = '';

    routes.forEach(route => {
        // Use effective times (manual if available, otherwise original)
        const effectiveStartTime = route.manualStartTime || route.startTime;
        const effectiveEndTime = route.manualEndTime || route.endTime;
        
        const startDate = new Date(effectiveStartTime).toLocaleDateString();
        const deliveredInvoices = route.invoices ? route.invoices.filter(i => i.status === 'delivered').length : 0;
        const totalInvoices = route.invoices ? route.invoices.length : 0;
        
        // Get unique destinations
        const destinations = route.invoices ? 
            [...new Set(route.invoices.map(i => i.location))].join(', ') : 'N/A';
        
        let routeTime = 'N/A';
        let timePerDelivery = 'N/A';
        let performanceIndicator = '';
        let timeEditedIndicator = '';
        
        // Add indicator if times were manually edited
        if (route.manualStartTime || route.manualEndTime) {
            timeEditedIndicator = ' <i class="fas fa-edit" title="Tiempos editados manualmente" style="color: #f59e0b; font-size: 0.8em;"></i>';
        }
        
        if (effectiveEndTime && effectiveStartTime) {
            const totalTime = effectiveEndTime - effectiveStartTime;
            const hours = Math.floor(totalTime / 3600000);
            const minutes = Math.floor((totalTime % 3600000) / 60000);
            routeTime = `${hours}h ${minutes}m${timeEditedIndicator}`;
            
            if (deliveredInvoices > 0) {
                const timePerDel = totalTime / deliveredInvoices;
                const delHours = Math.floor(timePerDel / 3600000);
                const delMinutes = Math.floor((timePerDel % 3600000) / 60000);
                timePerDelivery = `${delHours}h ${delMinutes}m`;
                
                // Calculate performance indicator using effective times
                performanceIndicator = calculatePerformanceIndicator(route, currentDriverData.id);
            }
        }

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${startDate}</td>
            <td>Ruta #${route.id.toString().slice(-4)}</td>
            <td>${destinations}</td>
            <td>${deliveredInvoices}/${totalInvoices}</td>
            <td>${routeTime}</td>
            <td>${timePerDelivery}</td>
            <td>${performanceIndicator}</td>
        `;
        tableBody.appendChild(row);
    });
}

function calculatePerformanceIndicator(route, driverId) {
    // Use effective times (manual if available, otherwise original)
    const effectiveStartTime = route.manualStartTime || route.startTime;
    const effectiveEndTime = route.manualEndTime || route.endTime;
    
    if (!route.invoices || !effectiveEndTime || !effectiveStartTime) {
        return '<span class="performance-indicator performance-good">N/A</span>';
    }

    const routeTime = effectiveEndTime - effectiveStartTime;
    const deliveredInvoices = route.invoices.filter(i => i.status === 'delivered');
    
    if (deliveredInvoices.length === 0) {
        return '<span class="performance-indicator performance-warning">Sin entregas</span>';
    }

    // Get current route destinations (sorted for exact comparison)
    const currentDestinations = route.invoices.map(i => i.location).filter(Boolean).sort();
    
    // Find if there are any exact match routes for reference
    const driverRoutes = rutas.filter(r => 
        r.choferId === driverId && 
        r.status === 'completed' && 
        r.id !== route.id &&
        ((r.manualEndTime || r.endTime) && (r.manualStartTime || r.startTime))
    );

    // Check for exact matches
    const exactMatchRoutes = driverRoutes.filter(refRoute => {
        if (!refRoute.invoices) return false;
        
        const refDestinations = refRoute.invoices.map(i => i.location).filter(Boolean).sort();
        
        // Must have same number of destinations and same destinations
        if (refDestinations.length !== currentDestinations.length) {
            return false;
        }
        
        // Compare each destination
        for (let i = 0; i < currentDestinations.length; i++) {
            if (currentDestinations[i] !== refDestinations[i]) {
                return false;
            }
        }
        
        return true;
    });

    // If no exact matches found, show "Sin referencia"
    if (exactMatchRoutes.length === 0) {
        const destinations = currentDestinations.join(', ');
        const title = `Sin rutas de referencia exactas. Destinos: ${destinations}. Se necesita al menos una ruta anterior con los mismos destinos para evaluar el rendimiento.`;
        return `<span class="performance-indicator performance-neutral" title="${title}">Sin referencia</span>`;
    }

    // If we have exact matches, check for delays
    const delayInfo = checkForDelays(route, driverId);
    
    if (delayInfo.hasSignificantDelay) {
        const title = `Retraso detectado: ${delayInfo.message}. Basado en ${delayInfo.exactMatches} ruta(s) anterior(es) con los mismos destinos.`;
        return `<span class="performance-indicator performance-delayed" title="${title}">Retraso ${delayInfo.delayHours}h</span>`;
    }

    // Calculate average time from exact matches for comparison
    const avgTimeFromExactMatches = exactMatchRoutes.reduce((sum, refRoute) => {
        // Use effective times for reference routes too
        const refEffectiveStartTime = refRoute.manualStartTime || refRoute.startTime;
        const refEffectiveEndTime = refRoute.manualEndTime || refRoute.endTime;
        let refRouteTime = refEffectiveEndTime - refEffectiveStartTime;
        
        // Subtract event time if any
        if (refRoute.events && refRoute.events.length > 0) {
            const eventTime = refRoute.events.length * 30 * 60 * 1000;
            refRouteTime = Math.max(refRouteTime - eventTime, refRouteTime * 0.7);
        }
        
        return sum + refRouteTime;
    }, 0) / exactMatchRoutes.length;

    // Calculate current route time (excluding events)
    let currentRouteTime = routeTime;
    if (route.events && route.events.length > 0) {
        const eventTime = route.events.length * 30 * 60 * 1000;
        currentRouteTime = Math.max(currentRouteTime - eventTime, currentRouteTime * 0.7);
    }

    // Compare with exact matches average
    const timeDifference = currentRouteTime - avgTimeFromExactMatches;
    const diffHours = timeDifference / 3600000;
    
    const destinations = currentDestinations.join(', ');
    const avgHours = (avgTimeFromExactMatches / 3600000).toFixed(1);
    const currentHours = (currentRouteTime / 3600000).toFixed(1);
    
    if (diffHours <= -1) {
        // Significantly faster than average
        const title = `Excelente rendimiento. Tiempo: ${currentHours}h vs promedio: ${avgHours}h (${exactMatchRoutes.length} referencia(s)). Destinos: ${destinations}`;
        return `<span class="performance-indicator performance-excellent" title="${title}">Excelente</span>`;
    } else if (diffHours <= 1) {
        // Within 1 hour of average (good)
        const title = `Buen rendimiento. Tiempo: ${currentHours}h vs promedio: ${avgHours}h (${exactMatchRoutes.length} referencia(s)). Destinos: ${destinations}`;
        return `<span class="performance-indicator performance-good" title="${title}">Bueno</span>`;
    } else if (diffHours < 5) {
        // Slower but not significantly delayed
        const title = `Rendimiento por debajo del promedio. Tiempo: ${currentHours}h vs promedio: ${avgHours}h (${exactMatchRoutes.length} referencia(s)). Destinos: ${destinations}`;
        return `<span class="performance-indicator performance-warning" title="${title}">Por debajo</span>`;
    } else {
        // This case should be caught by delay detection above, but just in case
        const title = `Rendimiento significativamente por debajo del promedio. Tiempo: ${currentHours}h vs promedio: ${avgHours}h (${exactMatchRoutes.length} referencia(s)). Destinos: ${destinations}`;
        return `<span class="performance-indicator performance-delayed" title="${title}">Muy lento</span>`;
    }
}

function checkForDelays(currentRoute, driverId) {
    // Get all completed routes for this driver
    const driverRoutes = rutas.filter(r => 
        r.choferId === driverId && 
        r.status === 'completed' && 
        r.id !== currentRoute.id &&
        r.endTime && r.startTime
    );

    if (driverRoutes.length === 0) {
        return { hasSignificantDelay: false, message: '', delayHours: 0 };
    }

    // Get destinations from current route (sorted for exact comparison)
    const currentDestinations = currentRoute.invoices ? 
        currentRoute.invoices.map(i => i.location).filter(Boolean).sort() : [];

    if (currentDestinations.length === 0) {
        return { hasSignificantDelay: false, message: '', delayHours: 0 };
    }

    // Find previous routes with EXACTLY the same destinations
    const exactMatchRoutes = driverRoutes.filter(route => {
        if (!route.invoices) return false;
        
        // Get destinations from comparison route (sorted)
        const routeDestinations = route.invoices.map(i => i.location).filter(Boolean).sort();
        
        // Check for EXACT match: same number of destinations and same destinations
        if (routeDestinations.length !== currentDestinations.length) {
            return false;
        }
        
        // Compare each destination - must be exactly the same
        for (let i = 0; i < currentDestinations.length; i++) {
            if (currentDestinations[i] !== routeDestinations[i]) {
                return false;
            }
        }
        
        return true; // Exact match found
    });

    if (exactMatchRoutes.length === 0) {
        return { hasSignificantDelay: false, message: '', delayHours: 0 };
    }

    // Calculate average time for exact match routes (excluding events/deviations)
    const avgTimeForExactRoutes = exactMatchRoutes.reduce((sum, route) => {
        let routeTime = route.endTime - route.startTime;
        
        // Subtract time spent on events/deviations
        if (route.events && route.events.length > 0) {
            // Estimate 30 minutes per event (conservative)
            const eventTime = route.events.length * 30 * 60 * 1000;
            routeTime = Math.max(routeTime - eventTime, routeTime * 0.7); // Don't reduce by more than 30%
        }
        
        return sum + routeTime;
    }, 0) / exactMatchRoutes.length;

    // Calculate current route time (excluding events)
    let currentRouteTime = currentRoute.endTime - currentRoute.startTime;
    if (currentRoute.events && currentRoute.events.length > 0) {
        const eventTime = currentRoute.events.length * 30 * 60 * 1000;
        currentRouteTime = Math.max(currentRouteTime - eventTime, currentRouteTime * 0.7);
    }

    // Check for significant delay (5-10 hours)
    const timeDifference = currentRouteTime - avgTimeForExactRoutes;
    const delayHours = timeDifference / 3600000;

    if (delayHours >= 5) {
        const destinationsText = currentDestinations.join(', ');
        const message = `Retraso de ${delayHours.toFixed(1)} horas comparado con ${exactMatchRoutes.length} entrega(s) anterior(es) a los mismos destinos: ${destinationsText}`;
        return {
            hasSignificantDelay: true,
            message: message,
            delayHours: Math.round(delayHours),
            exactMatches: exactMatchRoutes.length,
            destinations: destinationsText
        };
    }

    return { hasSignificantDelay: false, message: '', delayHours: 0 };
}

function updateDriverStatistics(routes) {
    const totalRoutes = routes.length;
    const totalDeliveries = routes.reduce((sum, route) => 
        sum + (route.invoices ? route.invoices.filter(i => i.status === 'delivered').length : 0), 0);
    
    // Calculate average time
    let avgTimeText = '0h 0m';
    let efficiency = 0;
    
    if (routes.length > 0) {
        const totalTime = routes.reduce((sum, route) => {
            if (route.endTime && route.startTime) {
                return sum + (route.endTime - route.startTime);
            }
            return sum;
        }, 0);
        
        if (totalTime > 0) {
            const avgTime = totalTime / routes.length;
            const hours = Math.floor(avgTime / 3600000);
            const minutes = Math.floor((avgTime % 3600000) / 60000);
            avgTimeText = `${hours}h ${minutes}m`;
            
            // Calculate efficiency (deliveries per hour)
            if (totalDeliveries > 0) {
                const totalHours = totalTime / 3600000;
                efficiency = Math.round((totalDeliveries / totalHours) * 100) / 100;
            }
        }
    }

    // Update statistics display
    document.getElementById('driverTotalRoutes').textContent = totalRoutes;
    document.getElementById('driverAvgTime').textContent = avgTimeText;
    document.getElementById('driverTotalDeliveries').textContent = totalDeliveries;
    document.getElementById('driverEfficiency').textContent = `${Math.round(efficiency * 100)}%`;
}

function populateDestinationFilter(routes) {
    const destinationFilter = document.getElementById('destinationFilter');
    const destinations = new Set();
    
    routes.forEach(route => {
        if (route.invoices) {
            route.invoices.forEach(invoice => {
                if (invoice.location) {
                    destinations.add(invoice.location);
                }
            });
        }
    });
    
    // Clear existing options except "all"
    destinationFilter.innerHTML = '<option value="all">Todos los destinos</option>';
    
    // Add destination options
    Array.from(destinations).sort().forEach(destination => {
        const option = document.createElement('option');
        option.value = destination;
        option.textContent = destination;
        destinationFilter.appendChild(option);
    });
}

// ==========================================
// DELAY NOTIFICATION SYSTEM
// ==========================================

function showDelayNotification(message, routeId) {
    // Remove existing notification if any
    const existingNotification = document.querySelector('.delay-notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'delay-notification';
    notification.innerHTML = `
        <button class="notification-close" onclick="this.parentElement.remove()">×</button>
        <div class="notification-header">
            <i class="fas fa-exclamation-triangle notification-icon"></i>
            <span class="notification-title">Retraso Detectado - Ruta Exacta</span>
        </div>
        <div class="notification-message">${message}</div>
        <div style="margin-top: 8px; font-size: 0.8rem; opacity: 0.9;">
            <i class="fas fa-info-circle"></i> Comparación basada en rutas con los mismos destinos de entrega
        </div>
    `;

    // Add to page
    document.body.appendChild(notification);

    // Auto-remove after 15 seconds (longer for more detailed message)
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 15000);
}

// ==========================================
// DEBUG FUNCTIONS FOR ROUTE COMPARISON
// ==========================================

// Helper function to check if a driver has exact reference routes
function hasExactReferenceRoutes(driverId, currentRouteId) {
    const currentRoute = rutas.find(r => r.id === currentRouteId);
    if (!currentRoute || !currentRoute.invoices) return false;
    
    const currentDestinations = currentRoute.invoices.map(i => i.location).filter(Boolean).sort();
    
    const driverRoutes = rutas.filter(r => 
        r.choferId === driverId && 
        r.status === 'completed' && 
        r.id !== currentRouteId &&
        r.endTime && r.startTime
    );
    
    return driverRoutes.some(route => {
        if (!route.invoices) return false;
        const routeDestinations = route.invoices.map(i => i.location).filter(Boolean).sort();
        
        return routeDestinations.length === currentDestinations.length &&
            routeDestinations.every((dest, index) => dest === currentDestinations[index]);
    });
}

// Debug function to show route comparison details
window.debugRouteComparison = function(driverId, routeId) {
    const driver = choferes.find(c => c.id === driverId);
    const currentRoute = rutas.find(r => r.id === routeId);
    
    if (!driver || !currentRoute) {
        console.log('Driver or route not found');
        return;
    }
    
    console.log(`=== ANÁLISIS DE RUTA PARA ${driver.nombre} ${driver.apellido} ===`);
    console.log(`Ruta actual: #${routeId}`);
    
    // Get current route destinations
    const currentDestinations = currentRoute.invoices ? 
        currentRoute.invoices.map(i => i.location).filter(Boolean).sort() : [];
    console.log(`Destinos actuales: [${currentDestinations.join(', ')}]`);
    
    // Get all driver routes
    const driverRoutes = rutas.filter(r => 
        r.choferId === driverId && 
        r.status === 'completed' && 
        r.id !== routeId &&
        r.endTime && r.startTime
    );
    
    console.log(`\nRutas completadas del conductor: ${driverRoutes.length}`);
    
    // Check each route for exact matches
    let exactMatches = 0;
    let exactMatchRoutes = [];
    
    driverRoutes.forEach(route => {
        if (!route.invoices) return;
        
        const routeDestinations = route.invoices.map(i => i.location).filter(Boolean).sort();
        const isExactMatch = routeDestinations.length === currentDestinations.length &&
            routeDestinations.every((dest, index) => dest === currentDestinations[index]);
        
        if (isExactMatch) {
            exactMatches++;
            exactMatchRoutes.push(route);
            const routeTime = (route.endTime - route.startTime) / 3600000;
            console.log(`  ✓ Ruta #${route.id} - Coincidencia exacta - Tiempo: ${routeTime.toFixed(2)}h`);
            console.log(`    Destinos: [${routeDestinations.join(', ')}]`);
        } else {
            console.log(`  ✗ Ruta #${route.id} - No coincide`);
            console.log(`    Destinos: [${routeDestinations.join(', ')}]`);
        }
    });
    
    console.log(`\nCoincidencias exactas encontradas: ${exactMatches}`);
    
    if (exactMatches > 0) {
        // Calculate average time from exact matches
        const avgTime = exactMatchRoutes.reduce((sum, route) => {
            return sum + (route.endTime - route.startTime);
        }, 0) / exactMatchRoutes.length;
        
        const avgHours = (avgTime / 3600000).toFixed(2);
        console.log(`Tiempo promedio de rutas exactas: ${avgHours}h`);
        
        const delayInfo = checkForDelays(currentRoute, driverId);
        console.log(`Resultado del análisis de retraso:`, delayInfo);
        
        // Show performance indicator
        const performanceIndicator = calculatePerformanceIndicator(currentRoute, driverId);
        console.log(`Indicador de rendimiento: ${performanceIndicator}`);
    } else {
        console.log('❌ No se pueden evaluar retrasos sin rutas de comparación exactas.');
        console.log('📊 El rendimiento se mostrará como "Sin referencia"');
    }
    
    console.log('=== FIN DEL ANÁLISIS ===\n');
};

// Debug function to list all routes for a driver with reference analysis
window.debugDriverRoutes = function(driverId) {
    const driver = choferes.find(c => c.id === driverId);
    if (!driver) {
        console.log('Driver not found');
        return;
    }
    
    const driverRoutes = rutas.filter(r => r.choferId === driverId);
    console.log(`=== RUTAS DEL CONDUCTOR ${driver.nombre} ${driver.apellido} ===`);
    
    // Group routes by destination pattern
    const routeGroups = {};
    
    driverRoutes.forEach(route => {
        const destinations = route.invoices ? 
            route.invoices.map(i => i.location).filter(Boolean).sort() : [];
        const pattern = destinations.join(' → ');
        
        if (!routeGroups[pattern]) {
            routeGroups[pattern] = [];
        }
        
        routeGroups[pattern].push(route);
    });
    
    console.log('\n📊 AGRUPACIÓN POR PATRONES DE DESTINOS:');
    Object.keys(routeGroups).forEach(pattern => {
        const routes = routeGroups[pattern];
        console.log(`\n🎯 Patrón: ${pattern || 'Sin destinos'}`);
        console.log(`   Rutas con este patrón: ${routes.length}`);
        
        routes.forEach(route => {
            const status = route.status;
            const timeInfo = route.endTime && route.startTime ? 
                `${((route.endTime - route.startTime) / 3600000).toFixed(2)}h` : 'N/A';
            
            const hasReference = routes.length > 1 && route.status === 'completed';
            const referenceStatus = hasReference ? '✅ Tiene referencia' : '❌ Sin referencia';
            
            console.log(`     Ruta #${route.id} - Estado: ${status} - Tiempo: ${timeInfo} - ${referenceStatus}`);
        });
    });
    
    console.log('=== FIN DE RUTAS ===\n');
};

// New function to check performance evaluation capability
window.debugPerformanceCapability = function(driverId) {
    const driver = choferes.find(c => c.id === driverId);
    if (!driver) {
        console.log('Driver not found');
        return;
    }
    
    const completedRoutes = rutas.filter(r => r.choferId === driverId && r.status === 'completed');
    
    console.log(`=== CAPACIDAD DE EVALUACIÓN DE RENDIMIENTO - ${driver.nombre} ${driver.apellido} ===`);
    console.log(`Rutas completadas: ${completedRoutes.length}`);
    
    let evaluableRoutes = 0;
    let nonEvaluableRoutes = 0;
    
    completedRoutes.forEach(route => {
        const hasReference = hasExactReferenceRoutes(driverId, route.id);
        if (hasReference) {
            evaluableRoutes++;
            console.log(`✅ Ruta #${route.id} - Evaluable (tiene rutas de referencia exactas)`);
        } else {
            nonEvaluableRoutes++;
            console.log(`❌ Ruta #${route.id} - No evaluable (sin rutas de referencia exactas)`);
        }
    });
    
    console.log(`\n📊 RESUMEN:`);
    console.log(`   Rutas evaluables: ${evaluableRoutes}`);
    console.log(`   Rutas no evaluables: ${nonEvaluableRoutes}`);
    console.log(`   Porcentaje evaluable: ${completedRoutes.length > 0 ? ((evaluableRoutes / completedRoutes.length) * 100).toFixed(1) : 0}%`);
    
    console.log('=== FIN DEL ANÁLISIS ===\n');
};

// Export functions
window.openDriverPerformance = openDriverPerformance;
window.closeDriverPerformanceModal = closeDriverPerformanceModal;
window.filterDriverPerformance = filterDriverPerformance;


window.listAvailableLocations = function() {
    console.log('Available locations:', Object.keys(locationCoords));
    return Object.keys(locationCoords);
};

window.getCurrentDistributionCenter = function() {
    const base = getBaseLocation();
    console.log('Current distribution center:', base);
    return base;
};

// Función para generar reporte PDF
window.generateRouteReport = function(routeId) {
    try {
        ApiService.generateRouteReport(routeId);
        showMessage('Generando reporte PDF...', 'info');
    } catch (error) {
        console.error('Error generating report:', error);
        showMessage('Error al generar el reporte', 'error');
    }
};
// ==========================================
// EDIT TIMES FUNCTIONALITY
// ==========================================

let currentEditingRoute = null;

// Open edit times modal
function openEditTimesModal() {
    if (!currentEditingRoute) {
        showMessage('No hay ruta seleccionada para editar', 'error');
        return;
    }

    const modal = document.getElementById('editTimesModal');
    const routeInfo = document.getElementById('editTimesRouteInfo');
    
    // Set route info
    routeInfo.textContent = `Ruta #${currentEditingRoute.id.toString().slice(-4)}`;
    
    // Get effective times (manual if available, otherwise original)
    const effectiveStartTime = currentEditingRoute.manualStartTime || currentEditingRoute.startTime;
    const effectiveEndTime = currentEditingRoute.manualEndTime || currentEditingRoute.endTime;
    
    // Populate form with current times
    if (effectiveStartTime) {
        const startDate = new Date(effectiveStartTime);
        document.getElementById('editStartDate').value = startDate.toISOString().split('T')[0];
        document.getElementById('editStartTime').value = startDate.toTimeString().split(' ')[0];
    }
    
    if (effectiveEndTime) {
        const endDate = new Date(effectiveEndTime);
        document.getElementById('editEndDate').value = endDate.toISOString().split('T')[0];
        document.getElementById('editEndTime').value = endDate.toTimeString().split(' ')[0];
    }
    
    // Clear reason field
    document.getElementById('editReason').value = '';
    
    // Hide comparison initially
    document.getElementById('timeComparison').style.display = 'none';
    
    // Add event listeners for real-time comparison
    const inputs = ['editStartDate', 'editStartTime', 'editEndDate', 'editEndTime'];
    inputs.forEach(id => {
        document.getElementById(id).addEventListener('input', updateTimeComparison);
    });
    
    modal.classList.add('show');
}

// Close edit times modal
function closeEditTimesModal() {
    const modal = document.getElementById('editTimesModal');
    modal.classList.remove('show');
    
    // Remove event listeners
    const inputs = ['editStartDate', 'editStartTime', 'editEndDate', 'editEndTime'];
    inputs.forEach(id => {
        const element = document.getElementById(id);
        element.removeEventListener('input', updateTimeComparison);
    });
}

// Update time comparison in real-time
function updateTimeComparison() {
    if (!currentEditingRoute) return;
    
    const startDate = document.getElementById('editStartDate').value;
    const startTime = document.getElementById('editStartTime').value;
    const endDate = document.getElementById('editEndDate').value;
    const endTime = document.getElementById('editEndTime').value;
    
    // Validate that all fields are filled
    if (!startDate || !startTime || !endDate || !endTime) {
        document.getElementById('timeComparison').style.display = 'none';
        const validationElement = document.getElementById('timeValidation');
        if (validationElement) validationElement.style.display = 'none';
        return;
    }
    
    // Create new timestamps
    const newStartTime = new Date(`${startDate}T${startTime}`).getTime();
    const newEndTime = new Date(`${endDate}T${endTime}`).getTime();
    
    // Validate time range
    const validationElement = document.getElementById('timeValidation');
    const validationMessage = document.getElementById('timeValidationMessage');
    
    if (validationElement && validationMessage) {
        if (newStartTime >= newEndTime) {
            validationElement.className = 'time-validation error';
            validationElement.style.display = 'block';
            
            // Check if it might be a cross-midnight route
            if (startDate === endDate && startTime > endTime) {
                const nextDay = new Date(endDate);
                nextDay.setDate(nextDay.getDate() + 1);
                const nextDayString = nextDay.toISOString().split('T')[0];
                validationMessage.innerHTML = `<i class="fas fa-moon"></i> Ruta cruza medianoche detectada. Al guardar se ajustará automáticamente la fecha de fin a ${nextDayString}.`;
            } else {
                validationMessage.innerHTML = '<i class="fas fa-exclamation-triangle"></i> La hora de fin debe ser posterior a la hora de inicio.';
            }
            
            document.getElementById('timeComparison').style.display = 'none';
            return;
        } else {
            // Calculate duration
            const duration = newEndTime - newStartTime;
            const hours = Math.floor(duration / (1000 * 60 * 60));
            const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));
            const days = Math.floor(duration / (1000 * 60 * 60 * 24));
            
            // Check for unrealistic durations (more than 2 days)
            if (days > 2) {
                validationElement.className = 'time-validation warning';
                validationElement.style.display = 'block';
                validationMessage.innerHTML = `<i class="fas fa-exclamation-triangle"></i> ⚠️ Duración muy larga: ${days} días, ${hours % 24}h ${minutes}m. ¿Está seguro de las fechas?`;
            } else if (hours > 24) {
                validationElement.className = 'time-validation warning';
                validationElement.style.display = 'block';
                validationMessage.innerHTML = `<i class="fas fa-clock"></i> ⚠️ Duración larga: ${hours}h ${minutes}m (${days > 0 ? days + ' días' : 'más de 1 día'})`;
            } else {
                // Show success message with duration
                validationElement.className = 'time-validation success';
                validationElement.style.display = 'block';
                validationMessage.innerHTML = `<i class="fas fa-check-circle"></i> Duración válida: ${hours}h ${minutes}m`;
            }
        }
    }
    
    // Get original times
    const originalStartTime = currentEditingRoute.manualStartTime || currentEditingRoute.startTime;
    const originalEndTime = currentEditingRoute.manualEndTime || currentEditingRoute.endTime;
    
    // Calculate durations
    const originalDuration = originalEndTime - originalStartTime;
    const newDuration = newEndTime - newStartTime;
    const difference = newDuration - originalDuration;
    
    // Format durations
    const formatDuration = (ms) => {
        const hours = Math.floor(ms / (1000 * 60 * 60));
        const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
        return `${hours}h ${minutes}m`;
    };
    
    // Update comparison display
    document.getElementById('originalDuration').textContent = formatDuration(originalDuration);
    document.getElementById('newDuration').textContent = formatDuration(newDuration);
    
    const diffElement = document.getElementById('timeDifference');
    const diffText = formatDuration(Math.abs(difference));
    
    if (difference > 0) {
        diffElement.textContent = `+${diffText} (más tiempo)`;
        diffElement.className = 'value positive';
    } else if (difference < 0) {
        diffElement.textContent = `-${diffText} (menos tiempo)`;
        diffElement.className = 'value negative';
    } else {
        diffElement.textContent = 'Sin cambios';
        diffElement.className = 'value';
    }
    
    document.getElementById('timeComparison').style.display = 'block';
}

// Handle edit times form submission
async function handleEditTimesSubmit(event) {
    event.preventDefault();
    
    console.log("=== EDIT TIMES SUBMIT DEBUG ===");
    console.log("Event:", event);
    console.log("Current editing route:", currentEditingRoute);
    
    if (!currentEditingRoute) {
        console.error("No current editing route");
        showMessage('No hay ruta seleccionada', 'error');
        return;
    }
    
    const formData = new FormData(event.target);
    const startDate = formData.get('startDate');
    const startTime = formData.get('startTime');
    const endDate = formData.get('endDate');
    const endTime = formData.get('endTime');
    const reason = formData.get('reason');
    
    console.log("Form data:", {
        startDate,
        startTime,
        endDate,
        endTime,
        reason
    });
    
    // Create timestamps
    const manualStartTime = new Date(`${startDate}T${startTime}`).getTime();
    let manualEndTime = new Date(`${endDate}T${endTime}`).getTime();
    
    console.log("Timestamps:", {
        manualStartTime,
        manualEndTime,
        startDateString: `${startDate}T${startTime}`,
        endDateString: `${endDate}T${endTime}`
    });
    
    // Validate times
    if (manualStartTime >= manualEndTime) {
        // Check if this might be a cross-midnight route
        if (startDate === endDate && startTime > endTime) {
            console.log("🌙 Cross-midnight route detected - auto-adjusting date...");
            showMessage('Ruta cruza medianoche detectada. Ajustando fecha de fin automáticamente...', 'info');
            
            // Automatically adjust end date to next day
            const nextDay = new Date(endDate);
            nextDay.setDate(nextDay.getDate() + 1);
            const nextDayString = nextDay.toISOString().split('T')[0];
            
            console.log("✅ Date adjusted:", endDate, "→", nextDayString);
            
            // Update the form field
            document.getElementById('editEndDate').value = nextDayString;
            
            // Recalculate with the new date
            const adjustedEndTime = new Date(`${nextDayString}T${endTime}`).getTime();
            
            if (manualStartTime < adjustedEndTime) {
                // Continue with the adjusted time
                manualEndTime = adjustedEndTime;
                console.log("✅ Final adjusted time:", new Date(manualEndTime).toLocaleString());
                
                // Show success message
                const duration = manualEndTime - manualStartTime;
                const hours = Math.floor(duration / (1000 * 60 * 60));
                const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));
                showMessage(`Fecha ajustada exitosamente. Duración: ${hours}h ${minutes}m`, 'success');
            } else {
                showMessage('Error al ajustar la fecha. Verifique los tiempos ingresados.', 'error');
                return;
            }
        } else {
            showMessage('La hora de fin debe ser posterior a la hora de inicio. Verifique las fechas y horas ingresadas.', 'error');
            return;
        }
    }
    
    // Additional validation: Check for unrealistic durations
    const duration = manualEndTime - manualStartTime;
    const hours = Math.floor(duration / (1000 * 60 * 60));
    const days = Math.floor(duration / (1000 * 60 * 60 * 24));
    
    if (days > 2) {
        const confirmMessage = `La duración es de ${days} días y ${hours % 24} horas. ¿Está seguro de que esto es correcto?`;
        if (!confirm(confirmMessage)) {
            showMessage('Operación cancelada. Verifique las fechas ingresadas.', 'info');
            return;
        }
    } else if (hours > 24) {
        const confirmMessage = `La duración es de ${hours} horas (más de 1 día). ¿Está seguro de que esto es correcto?`;
        if (!confirm(confirmMessage)) {
            showMessage('Operación cancelada. Verifique las fechas ingresadas.', 'info');
            return;
        }
    }
    
    try {
        // Prepare edited by info
        const editedBy = reason ? `Usuario (${reason})` : 'Usuario';
        
        console.log("Calling API with:", {
            routeId: currentEditingRoute.id,
            manualStartTime,
            manualEndTime,
            editedBy
        });
        
        // Update via API
        const response = await ApiService.updateManualTimes(
            currentEditingRoute.id,
            manualStartTime,
            manualEndTime,
            editedBy
        );
        
        console.log("API response:", response);
        
        // Update local data
        const routeIndex = rutas.findIndex(r => r.id === currentEditingRoute.id);
        console.log("Route index found:", routeIndex);
        
        if (routeIndex !== -1) {
            rutas[routeIndex].manualStartTime = manualStartTime;
            rutas[routeIndex].manualEndTime = manualEndTime;
            rutas[routeIndex].timeEditedBy = editedBy;
            rutas[routeIndex].timeEditedAt = new Date().toISOString();
            
            // Update currentEditingRoute reference
            currentEditingRoute = rutas[routeIndex];
            console.log("Updated route data:", rutas[routeIndex]);
        }
        
        // Refresh the history detail modal if it's open
        if (document.getElementById('routeHistoryDetailModal').classList.contains('show')) {
            console.log("Refreshing history detail modal");
            openRouteHistoryDetail(currentEditingRoute);
        }
        
        // Refresh route history display
        console.log("Refreshing route history");
        await loadRouteHistoryFromAPI();
        
        // Close modal and show success message
        closeEditTimesModal();
        showMessage('Tiempos actualizados exitosamente', 'success');
        
        console.log("=== EDIT TIMES SUBMIT SUCCESS ===");
        
    } catch (error) {
        console.error('=== EDIT TIMES SUBMIT ERROR ===');
        console.error('Error updating times:', error);
        console.error('Error stack:', error.stack);
        showMessage('Error al actualizar los tiempos: ' + error.message, 'error');
    }
}

// Export functions to global scope
window.openEditTimesModal = openEditTimesModal;
window.closeEditTimesModal = closeEditTimesModal;
window.handleEditTimesSubmit = handleEditTimesSubmit;
window.updateTimeComparison = updateTimeComparison;

// Helper functions for edit times modal
window.suggestCrossMidnightFix = function() {
    if (!currentEditingRoute) return;
    
    const startTime = document.getElementById('editStartTime').value;
    const endTime = document.getElementById('editEndTime').value;
    const startDate = document.getElementById('editStartDate').value;
    const endDate = document.getElementById('editEndDate').value;
    
    if (!startTime || !endTime || !startDate || !endDate) {
        showMessage('Complete los campos de fecha y hora primero', 'warning');
        return;
    }
    
    // Check if end time is before start time (suggesting cross-midnight)
    if (startTime > endTime && startDate === endDate) {
        // Adjust end date to next day
        const nextDay = new Date(startDate);
        nextDay.setDate(nextDay.getDate() + 1);
        const nextDayString = nextDay.toISOString().split('T')[0];
        
        document.getElementById('editEndDate').value = nextDayString;
        showMessage(`Fecha de fin ajustada de ${endDate} a ${nextDayString} para ruta que cruza medianoche`, 'success');
        
        // Trigger validation update
        updateTimeComparison();
    } else if (startDate !== endDate) {
        // Check if dates are already different
        const startDateTime = new Date(`${startDate}T${startTime}`);
        const endDateTime = new Date(`${endDate}T${endTime}`);
        const hoursDiff = (endDateTime - startDateTime) / (1000 * 60 * 60);
        
        if (hoursDiff > 0 && hoursDiff < 12) {
            showMessage('Las fechas ya parecen estar configuradas correctamente para una ruta que cruza medianoche', 'info');
        } else if (hoursDiff >= 12) {
            showMessage('La duración parece muy larga. Verifique las fechas y horas.', 'warning');
        } else {
            showMessage('Las fechas no parecen requerir ajuste de medianoche', 'info');
        }
    } else {
        showMessage('No se detectó necesidad de ajuste de medianoche (la hora de fin es posterior a la de inicio)', 'info');
    }
};

window.resetToOriginalTimes = function() {
    if (!currentEditingRoute) return;
    
    // Use original times (not manual times)
    const originalStartTime = currentEditingRoute.startTime;
    const originalEndTime = currentEditingRoute.endTime;
    
    if (originalStartTime) {
        const startDate = new Date(originalStartTime);
        document.getElementById('editStartDate').value = startDate.toISOString().split('T')[0];
        document.getElementById('editStartTime').value = startDate.toTimeString().split(' ')[0];
    }
    
    if (originalEndTime) {
        const endDate = new Date(originalEndTime);
        document.getElementById('editEndDate').value = endDate.toISOString().split('T')[0];
        document.getElementById('editEndTime').value = endDate.toTimeString().split(' ')[0];
    }
    
    // Clear reason
    document.getElementById('editReason').value = '';
    
    showMessage('Tiempos restaurados a valores originales', 'success');
    
    // Trigger validation update
    updateTimeComparison();
};

// Test function to verify speed calculation works correctly
window.testRouteHistoryModal = function() {
    console.log("=== TESTING ROUTE HISTORY MODAL ===");
    
    // Create a test route with realistic data
    const testRoute = {
        id: Date.now(),
        vehicleId: vehiculos.length > 0 ? vehiculos[0].id : 1,
        choferId: choferes.length > 0 ? choferes[0].id : 1,
        startTime: Date.now() - (3 * 60 * 60 * 1000), // 3 hours ago
        endTime: Date.now() - (30 * 60 * 1000), // 30 minutes ago
        status: 'completed',
        invoices: [
            { id: 1, location: 'Maracay', number: 'INV-001', amount: 100, status: 'delivered' },
            { id: 2, location: 'Valencia', number: 'INV-002', amount: 150, status: 'delivered' },
            { id: 3, location: 'Caracas', number: 'INV-003', amount: 200, status: 'delivered' }
        ],
        linearDistance: 180.5,
        osrmDistance: 235.2
    };
    
    try {
        console.log("Opening test route modal...");
        openRouteHistoryDetail(testRoute);
        console.log("✓ Modal opened successfully");
        
        // Test speed calculation
        const speedData = calculateRouteSpeed(testRoute, testRoute.osrmDistance);
        console.log("✓ Speed calculation result:", speedData);
        
        return {
            success: true,
            testRoute: testRoute,
            speedData: speedData
        };
    } catch (error) {
        console.error("✗ Error testing route history modal:", error);
        return {
            success: false,
            error: error.message
        };
    }
};

// Test function to debug edit times functionality
window.testEditTimes = function() {
    console.log("=== TESTING EDIT TIMES FUNCTIONALITY ===");
    
    // Check if we have routes
    if (rutas.length === 0) {
        console.log("No routes available for testing");
        return false;
    }
    
    // Find a completed route
    const completedRoute = rutas.find(r => r.status === 'completed');
    if (!completedRoute) {
        console.log("No completed routes available for testing");
        return false;
    }
    
    console.log("Testing with route:", completedRoute);
    
    // Set current editing route
    currentEditingRoute = completedRoute;
    console.log("Set currentEditingRoute:", currentEditingRoute);
    
    // Try to open the edit times modal
    try {
        openEditTimesModal();
        console.log("✓ Edit times modal opened successfully");
        return true;
    } catch (error) {
        console.error("✗ Error opening edit times modal:", error);
        return false;
    }
};

// Test function to check form submission
window.testEditTimesSubmission = function() {
    console.log("=== TESTING EDIT TIMES FORM SUBMISSION ===");
    
    if (!currentEditingRoute) {
        console.log("No current editing route set");
        return false;
    }
    
    // Create test form data
    const now = new Date();
    const startTime = new Date(now.getTime() - (3 * 60 * 60 * 1000)); // 3 hours ago
    const endTime = new Date(now.getTime() - (30 * 60 * 1000)); // 30 minutes ago
    
    const testData = {
        startDate: startTime.toISOString().split('T')[0],
        startTime: startTime.toTimeString().slice(0, 5),
        endDate: endTime.toISOString().split('T')[0],
        endTime: endTime.toTimeString().slice(0, 5),
        reason: 'Test submission'
    };
    
    console.log("Test form data:", testData);
    
    // Create a mock form event
    const mockEvent = {
        preventDefault: () => {},
        target: {
            elements: {
                startDate: { value: testData.startDate },
                startTime: { value: testData.startTime },
                endDate: { value: testData.endDate },
                endTime: { value: testData.endTime },
                reason: { value: testData.reason }
            }
        }
    };
    
    // Mock FormData
    const mockFormData = new Map();
    mockFormData.set('startDate', testData.startDate);
    mockFormData.set('startTime', testData.startTime);
    mockFormData.set('endDate', testData.endDate);
    mockFormData.set('endTime', testData.endTime);
    mockFormData.set('reason', testData.reason);
    
    // Override FormData constructor temporarily
    const originalFormData = window.FormData;
    window.FormData = function() {
        return {
            get: (key) => mockFormData.get(key)
        };
    };
    
    try {
        handleEditTimesSubmit(mockEvent);
        console.log("✓ Form submission initiated");
        return true;
    } catch (error) {
        console.error("✗ Error in form submission:", error);
        return false;
    } finally {
        // Restore original FormData
        window.FormData = originalFormData;
    }
};
// Helper function to suggest correct dates for cross-midnight routes
window.suggestCrossMidnightFix = function() {
    const startDate = document.getElementById('editStartDate').value;
    const startTime = document.getElementById('editStartTime').value;
    const endTime = document.getElementById('editEndTime').value;
    
    if (!startDate || !startTime || !endTime) {
        showMessage('Complete los campos de fecha y hora primero', 'warning');
        return;
    }
    
    // If start time is later than end time on same day, suggest next day
    if (startTime > endTime) {
        const startDateObj = new Date(startDate);
        const nextDay = new Date(startDateObj);
        nextDay.setDate(nextDay.getDate() + 1);
        
        const nextDayString = nextDay.toISOString().split('T')[0];
        document.getElementById('editEndDate').value = nextDayString;
        
        showMessage(`Fecha de fin ajustada al día siguiente: ${nextDayString}`, 'success');
        
        // Trigger validation update
        updateTimeComparison();
    } else {
        showMessage('Las horas parecen estar en el mismo día', 'info');
    }
};

// Helper function to reset times to original values
window.resetToOriginalTimes = function() {
    if (!currentEditingRoute) {
        showMessage('No hay ruta seleccionada', 'error');
        return;
    }
    
    const originalStartTime = currentEditingRoute.manualStartTime || currentEditingRoute.startTime;
    const originalEndTime = currentEditingRoute.manualEndTime || currentEditingRoute.endTime;
    
    const startDate = new Date(originalStartTime);
    const endDate = new Date(originalEndTime);
    
    document.getElementById('editStartDate').value = startDate.toISOString().split('T')[0];
    document.getElementById('editStartTime').value = startDate.toTimeString().slice(0, 8);
    document.getElementById('editEndDate').value = endDate.toISOString().split('T')[0];
    document.getElementById('editEndTime').value = endDate.toTimeString().slice(0, 8);
    document.getElementById('editReason').value = '';
    
    updateTimeComparison();
    showMessage('Tiempos restaurados a valores originales', 'info');
};
// Test function to check if manual times columns exist
window.testManualTimesColumns = async function() {
    console.log("=== TESTING MANUAL TIMES COLUMNS ===");
    
    try {
        // Try to get a route to see if columns exist
        const routes = await ApiService.getRutas();
        console.log("Routes loaded:", routes.length);
        
        if (routes.length > 0) {
            const firstRoute = routes[0];
            console.log("First route structure:", firstRoute);
            
            // Check if manual time columns exist
            const hasManualStartTime = 'manualStartTime' in firstRoute || 'manual_start_time' in firstRoute;
            const hasManualEndTime = 'manualEndTime' in firstRoute || 'manual_end_time' in firstRoute;
            const hasTimeEditedBy = 'timeEditedBy' in firstRoute || 'time_edited_by' in firstRoute;
            
            console.log("Manual columns check:", {
                hasManualStartTime,
                hasManualEndTime,
                hasTimeEditedBy
            });
            
            return {
                success: true,
                hasManualColumns: hasManualStartTime && hasManualEndTime && hasTimeEditedBy,
                routeStructure: Object.keys(firstRoute)
            };
        } else {
            console.log("No routes found to test");
            return { success: false, message: "No routes found" };
        }
    } catch (error) {
        console.error("Error testing manual times columns:", error);
        return { success: false, error: error.message };
    }
};

// Test function to make a direct API call
window.testDirectAPICall = async function() {
    console.log("=== TESTING DIRECT API CALL ===");
    
    try {
        const response = await fetch('/api/ruta_actions.php?action=update_manual_times', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                rutaId: 999999, // Non-existent ID for testing
                manualStartTime: Date.now() - 3600000,
                manualEndTime: Date.now(),
                editedBy: 'Test User'
            })
        });
        
        const responseText = await response.text();
        console.log("Response status:", response.status);
        console.log("Response text:", responseText);
        
        try {
            const jsonData = JSON.parse(responseText);
            console.log("Parsed JSON:", jsonData);
            return { success: true, data: jsonData };
        } catch (parseError) {
            console.error("Failed to parse JSON:", parseError);
            return { success: false, responseText, parseError: parseError.message };
        }
    } catch (error) {
        console.error("Direct API call error:", error);
        return { success: false, error: error.message };
    }
};
// ==========================================
// RETURN TRIPS FUNCTIONALITY
// ==========================================

let returnTrips = [];
let currentReturnTrip = null;
let returnTripMap = null;

// Switch between active and completed routes tabs
function switchRoutesTab(tab) {
    const activeBtn = document.querySelector('.tab-btn.active');
    const targetBtn = document.querySelector(`.tab-btn[onclick="switchRoutesTab('${tab}')"]`);
    
    if (activeBtn) activeBtn.classList.remove('active');
    if (targetBtn) targetBtn.classList.add('active');
    
    const activeSection = document.getElementById('activeRoutesSection');
    const completedSection = document.getElementById('completedRoutesSection');
    
    if (tab === 'active') {
        activeSection.style.display = 'block';
        completedSection.style.display = 'none';
        renderActiveRoutes();
    } else {
        activeSection.style.display = 'none';
        completedSection.style.display = 'block';
        renderCompletedRoutes();
    }
}

// Render completed routes available for return trips
function renderCompletedRoutes() {
    const grid = document.getElementById('completedRoutesGrid');
    grid.innerHTML = '';

    const completedRoutes = rutas.filter(r => r.status === 'completed');
    
    if (completedRoutes.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">No hay rutas completadas disponibles para regreso.</p>';
        return;
    }

    completedRoutes.forEach(route => {
        // Check if this route already has an active return trip
        const hasActiveReturn = returnTrips.some(rt => rt.originalRouteId === route.id && rt.status === 'active');
        
        const vehicle = vehiculos.find(v => v.id === route.vehicleId);
        const chofer = choferes.find(c => c.id === route.choferId);
        
        // Get unique locations from the route
        const uniqueLocations = [...new Set(route.invoices.map(inv => inv.location))];
        const totalInvoices = route.invoices.length;
        
        // Calculate route duration
        const duration = route.endTime && route.startTime ? 
            Math.round((route.endTime - route.startTime) / (1000 * 60)) : 0;

        const card = document.createElement('div');
        card.className = `route-card completed-route-card ${hasActiveReturn ? 'return-active' : ''}`;
        
        card.innerHTML = `
            <div class="completed-route-header">
                <h4>Ruta #${route.id.toString().slice(-4)}</h4>
                <span class="route-status">${hasActiveReturn ? 'Regreso Activo' : 'Disponible'}</span>
            </div>
            <div class="completed-route-body">
                <div class="completed-route-stat">
                    <span>Vehículo:</span>
                    <span>${vehicle ? vehicle.placa : '???'}</span>
                </div>
                <div class="completed-route-stat">
                    <span>Chofer:</span>
                    <span>${chofer ? chofer.nombre : '???'}</span>
                </div>
                <div class="completed-route-stat">
                    <span>Ubicaciones:</span>
                    <span>${uniqueLocations.length}</span>
                </div>
                <div class="completed-route-stat">
                    <span>Facturas:</span>
                    <span>${totalInvoices}</span>
                </div>
                <div class="completed-route-stat">
                    <span>Duración:</span>
                    <span>${duration > 0 ? Math.floor(duration / 60) + 'h ' + (duration % 60) + 'm' : 'N/A'}</span>
                </div>
                <div class="completed-route-stat">
                    <span>Distancia:</span>
                    <span>${route.osrmDistance ? route.osrmDistance.toFixed(1) + ' km' : 'N/A'}</span>
                </div>
                <div class="completed-route-actions">
                    ${hasActiveReturn ? 
                        `<button class="btn btn-warning" onclick="openReturnTripMap(${route.id})">
                            <i class="fas fa-map"></i> Ver Regreso
                        </button>` :
                        `<button class="btn-return" onclick="configureReturnTrip(${route.id})" ${hasActiveReturn ? 'disabled' : ''}>
                            <i class="fas fa-undo"></i> Crear Regreso
                        </button>
                        <button class="btn-discard" onclick="discardRouteForReturn(${route.id})" title="No usar para regreso">
                            <i class="fas fa-times"></i> Descartar
                        </button>`
                    }
                </div>
            </div>
        `;
        
        grid.appendChild(card);
    });
}

// Configure return trip for a completed route
function configureReturnTrip(routeId) {
    const route = rutas.find(r => r.id === routeId);
    if (!route) return;
    
    const vehicle = vehiculos.find(v => v.id === route.vehicleId);
    const chofer = choferes.find(c => c.id === route.choferId);
    
    // Populate modal with route information
    document.getElementById('originalRouteId').textContent = `#${route.id.toString().slice(-4)}`;
    document.getElementById('originalVehicle').textContent = vehicle ? `${vehicle.placa} - ${vehicle.marca}` : '---';
    document.getElementById('originalDriver').textContent = chofer ? `${chofer.nombre} ${chofer.apellido}` : '---';
    
    // Get unique locations from the route
    const uniqueLocations = [...new Set(route.invoices.map(inv => inv.location))];
    document.getElementById('originalLocationsCount').textContent = uniqueLocations.length;
    
    // Populate location selects
    const startSelect = document.getElementById('returnStartLocation');
    const endSelect = document.getElementById('returnEndLocation');
    
    startSelect.innerHTML = '<option value="">Seleccionar ubicación...</option>';
    endSelect.innerHTML = '<option value="">Seleccionar ubicación...</option>';
    
    // Add base location (Galpon Arabito)
    startSelect.innerHTML += '<option value="Galpon Arabito">Galpon Arabito (Base)</option>';
    endSelect.innerHTML += '<option value="Galpon Arabito">Galpon Arabito (Base)</option>';
    
    // Add route locations
    uniqueLocations.forEach(location => {
        startSelect.innerHTML += `<option value="${location}">${location}</option>`;
        endSelect.innerHTML += `<option value="${location}">${location}</option>`;
    });
    
    // Store current route for reference
    currentReturnTrip = {
        originalRouteId: routeId,
        originalRoute: route,
        selectedInvoices: []
    };
    
    // Show modal
    document.getElementById('returnTripModal').classList.add('show');
    
    // Load available invoices
    loadAvailableInvoices();
}

// Load available invoices for return trip
function loadAvailableInvoices() {
    // For now, we'll show a placeholder. In a real system, this would fetch
    // available invoices from the API that could be assigned to return trips
    const invoicesList = document.getElementById('availableInvoicesList');
    invoicesList.innerHTML = '<p style="padding: 1rem; color: var(--text-secondary); text-align: center;">No hay facturas disponibles para asignar al regreso.</p>';
}

// Search available invoices
function searchAvailableInvoices() {
    const searchTerm = document.getElementById('invoiceSearch').value.toLowerCase();
    // Implementation would filter available invoices based on search term
    console.log('Searching invoices:', searchTerm);
}

// Create return trip
function createReturnTrip() {
    const startLocation = document.getElementById('returnStartLocation').value;
    const endLocation = document.getElementById('returnEndLocation').value;
    
    if (!startLocation || !endLocation) {
        showMessage('Debe seleccionar punto de salida y llegada', 'warning');
        return;
    }
    
    if (startLocation === endLocation) {
        showMessage('El punto de salida y llegada deben ser diferentes', 'warning');
        return;
    }
    
    // Calculate distances
    const startCoords = findLocationCoords(startLocation);
    const endCoords = findLocationCoords(endLocation);
    
    if (!startCoords || !endCoords) {
        showMessage('No se pudieron encontrar las coordenadas de las ubicaciones seleccionadas', 'error');
        return;
    }
    
    const linearDistance = calculateHaversineDistance(
        startCoords.lat, startCoords.lng,
        endCoords.lat, endCoords.lng
    );
    const osrmDistance = linearDistance * 1.3; // Estimate
    const estimatedTime = Math.round((osrmDistance / 60) * 60); // Assuming 60 km/h average
    
    // Create return trip object
    const returnTrip = {
        id: Date.now(), // Simple ID generation
        originalRouteId: currentReturnTrip.originalRouteId,
        vehicleId: currentReturnTrip.originalRoute.vehicleId,
        choferId: currentReturnTrip.originalRoute.choferId,
        startLocation: startLocation,
        endLocation: endLocation,
        startCoords: startCoords,
        endCoords: endCoords,
        linearDistance: linearDistance,
        osrmDistance: osrmDistance,
        estimatedTime: estimatedTime,
        invoices: currentReturnTrip.selectedInvoices || [],
        status: 'active',
        startTime: Date.now(),
        endTime: null,
        createdAt: Date.now()
    };
    
    // Add to return trips array
    returnTrips.push(returnTrip);
    
    // Close configuration modal
    closeReturnTripModal();
    
    // Open return trip map
    openReturnTripMap(returnTrip.originalRouteId);
    
    showMessage('Viaje de regreso creado exitosamente', 'success');
}

// Open return trip map
function openReturnTripMap(originalRouteId) {
    const returnTrip = returnTrips.find(rt => rt.originalRouteId === originalRouteId && rt.status === 'active');
    if (!returnTrip) return;
    
    currentReturnTrip = returnTrip;
    
    // Update modal title
    document.getElementById('returnTripTitle').textContent = `Ruta #${originalRouteId.toString().slice(-4)} - Regreso`;
    
    // Update stats
    document.getElementById('returnTotalDistance').textContent = `${returnTrip.osrmDistance.toFixed(1)} km`;
    document.getElementById('returnEstimatedTime').textContent = `${returnTrip.estimatedTime} min`;
    document.getElementById('returnDeliveriesCount').textContent = returnTrip.invoices.length;
    
    // Render locations list
    renderReturnLocationsList(returnTrip);
    
    // Show modal
    document.getElementById('returnTripMapModal').classList.add('show');
    
    // Initialize map
    setTimeout(() => {
        initReturnTripMap(returnTrip);
    }, 100);
}

// Render return locations list
function renderReturnLocationsList(returnTrip) {
    const list = document.getElementById('returnLocationsList');
    list.innerHTML = '';
    
    // Add start location
    const startItem = document.createElement('li');
    startItem.className = 'return-location-item completed';
    startItem.innerHTML = `
        <span><i class="fas fa-play"></i> ${returnTrip.startLocation}</span>
        <span><i class="fas fa-check"></i></span>
    `;
    list.appendChild(startItem);
    
    // Add invoice locations (if any)
    returnTrip.invoices.forEach(invoice => {
        const item = document.createElement('li');
        item.className = `return-location-item ${invoice.status === 'delivered' ? 'completed' : ''}`;
        item.innerHTML = `
            <span><i class="fas fa-shipping-fast"></i> ${invoice.location}</span>
            <span>${invoice.status === 'delivered' ? '<i class="fas fa-check"></i>' : '<i class="fas fa-circle"></i>'}</span>
        `;
        item.onclick = () => {
            if (invoice.status !== 'delivered') {
                deliverReturnInvoice(invoice.id);
            }
        };
        list.appendChild(item);
    });
    
    // Add end location
    const endItem = document.createElement('li');
    endItem.className = 'return-location-item';
    endItem.innerHTML = `
        <span><i class="fas fa-flag-checkered"></i> ${returnTrip.endLocation}</span>
        <span><i class="fas fa-circle"></i></span>
    `;
    list.appendChild(endItem);
}

// Deliver return invoice with API persistence
async function deliverReturnInvoice(invoiceId) {
    if (!currentReturnTrip) return;
    
    try {
        const deliveryTime = Date.now();
        
        // Update via API
        await ApiService.deliverReturnInvoice(currentReturnTrip.id, invoiceId, deliveryTime);
        
        // Update local data
        const invoiceIndex = currentReturnTrip.invoices.findIndex(inv => inv.id === invoiceId);
        if (invoiceIndex !== -1) {
            currentReturnTrip.invoices[invoiceIndex].status = 'delivered';
            currentReturnTrip.invoices[invoiceIndex].deliveryTime = deliveryTime;
        }
        
        // Update the display
        renderReturnLocationsList(currentReturnTrip);
        
        showMessage('Entrega confirmada', 'success');
        
    } catch (error) {
        console.error('Error delivering return invoice:', error);
        showMessage('Error al confirmar la entrega: ' + error.message, 'error');
    }
}

// Complete return trip with API persistence
async function completeReturnTrip() {
    if (!currentReturnTrip) return;
    
    // Check if all invoices are delivered
    const pendingInvoices = currentReturnTrip.invoices.filter(inv => inv.status !== 'delivered');
    if (pendingInvoices.length > 0) {
        showMessage(`Aún hay ${pendingInvoices.length} entregas pendientes`, 'warning');
        return;
    }
    
    if (!confirm('¿Está seguro de finalizar el viaje de regreso?')) return;
    
    try {
        const endTime = Date.now();
        
        // Update via API
        await ApiService.completeReturnTrip(currentReturnTrip.id, endTime);
        
        // Update local data
        const returnTripIndex = returnTrips.findIndex(rt => rt.id === currentReturnTrip.id);
        if (returnTripIndex !== -1) {
            returnTrips[returnTripIndex].status = 'completed';
            returnTrips[returnTripIndex].endTime = endTime;
        }
        
        // Close modal
        closeReturnTripMapModal();
        
        // Refresh completed routes view
        renderCompletedRoutes();
        
        showMessage('¡Viaje de regreso completado exitosamente!', 'success');
        
    } catch (error) {
        console.error('Error completing return trip:', error);
        showMessage('Error al completar el viaje de regreso: ' + error.message, 'error');
    }
}

// Modal control functions
function closeReturnTripModal() {
    document.getElementById('returnTripModal').classList.remove('show');
    currentReturnTrip = null;
}

function closeReturnTripMapModal() {
    document.getElementById('returnTripMapModal').classList.remove('show');
    if (returnTripMap) {
        returnTripMap.remove();
        returnTripMap = null;
    }
}

// Update distance preview when locations change
document.addEventListener('DOMContentLoaded', function() {
    const startSelect = document.getElementById('returnStartLocation');
    const endSelect = document.getElementById('returnEndLocation');
    
    if (startSelect && endSelect) {
        startSelect.addEventListener('change', updateDistancePreview);
        endSelect.addEventListener('change', updateDistancePreview);
    }
});

function updateDistancePreview() {
    const startLocation = document.getElementById('returnStartLocation').value;
    const endLocation = document.getElementById('returnEndLocation').value;
    
    if (!startLocation || !endLocation) {
        document.getElementById('previewLinearDistance').textContent = '-- km';
        document.getElementById('previewOsrmDistance').textContent = '-- km';
        document.getElementById('previewEstimatedTime').textContent = '-- min';
        return;
    }
    
    const startCoords = findLocationCoords(startLocation);
    const endCoords = findLocationCoords(endLocation);
    
    if (startCoords && endCoords) {
        const linearDistance = calculateHaversineDistance(
            startCoords.lat, startCoords.lng,
            endCoords.lat, endCoords.lng
        );
        const osrmDistance = linearDistance * 1.3;
        const estimatedTime = Math.round((osrmDistance / 60) * 60);
        
        document.getElementById('previewLinearDistance').textContent = `${linearDistance.toFixed(1)} km`;
        document.getElementById('previewOsrmDistance').textContent = `${osrmDistance.toFixed(1)} km`;
        document.getElementById('previewEstimatedTime').textContent = `${estimatedTime} min`;
    }
}

// Export functions to global scope
window.switchRoutesTab = switchRoutesTab;
window.configureReturnTrip = configureReturnTrip;
window.createReturnTrip = createReturnTrip;
window.openReturnTripMap = openReturnTripMap;
window.completeReturnTrip = completeReturnTrip;
window.closeReturnTripModal = closeReturnTripModal;
window.closeReturnTripMapModal = closeReturnTripMapModal;
window.searchAvailableInvoices = searchAvailableInvoices;
// ==========================================
// HISTORY MANAGEMENT FOR RETURN TRIPS
// ==========================================

// Switch between routes and returns history tabs
function switchHistoryTab(tab) {
    const activeBtn = document.querySelector('#routeHistoryScreen .tab-btn.active');
    const targetBtn = document.querySelector(`#routeHistoryScreen .tab-btn[onclick="switchHistoryTab('${tab}')"]`);
    
    if (activeBtn) activeBtn.classList.remove('active');
    if (targetBtn) targetBtn.classList.add('active');
    
    const routesSection = document.getElementById('routesHistorySection');
    const returnsSection = document.getElementById('returnsHistorySection');
    
    if (tab === 'routes') {
        routesSection.style.display = 'block';
        returnsSection.style.display = 'none';
        renderHistoryRoutes();
    } else {
        routesSection.style.display = 'none';
        returnsSection.style.display = 'block';
        renderReturnsHistory();
    }
}

// Render returns history
function renderReturnsHistory() {
    const grid = document.getElementById('returnsHistoryGrid');
    grid.innerHTML = '';

    const completedReturns = returnTrips.filter(rt => rt.status === 'completed');
    
    if (completedReturns.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">No hay viajes de regreso completados.</p>';
        return;
    }

    completedReturns.forEach(returnTrip => {
        const originalRoute = rutas.find(r => r.id === returnTrip.originalRouteId);
        const vehicle = vehiculos.find(v => v.id === returnTrip.vehicleId);
        const chofer = choferes.find(c => c.id === returnTrip.choferId);
        
        // Calculate duration
        const duration = returnTrip.endTime && returnTrip.startTime ? 
            Math.round((returnTrip.endTime - returnTrip.startTime) / (1000 * 60)) : 0;
        
        // Format date
        const completedDate = new Date(returnTrip.endTime).toLocaleDateString();
        
        const card = document.createElement('div');
        card.className = 'route-card return-history-card';
        card.onclick = () => openReturnHistoryDetail(returnTrip.id);

        card.innerHTML = `
            <div class="route-card-header" style="background: linear-gradient(135deg, var(--warning-color), #f59e0b);">
                <h4>Regreso #${returnTrip.id.toString().slice(-4)}</h4>
                <span><i class="fas fa-undo"></i></span>
            </div>
            <div class="route-card-body">
                <div class="route-stat">
                    <span>Ruta Original:</span>
                    <span>#${returnTrip.originalRouteId.toString().slice(-4)}</span>
                </div>
                <div class="route-stat">
                    <span>Vehículo:</span>
                    <span>${vehicle ? vehicle.placa : '???'}</span>
                </div>
                <div class="route-stat">
                    <span>Chofer:</span>
                    <span>${chofer ? chofer.nombre : '???'}</span>
                </div>
                <div class="route-stat">
                    <span>Ruta:</span>
                    <span>${returnTrip.startLocation} → ${returnTrip.endLocation}</span>
                </div>
                <div class="route-stat">
                    <span>Distancia:</span>
                    <span>${returnTrip.osrmDistance.toFixed(1)} km</span>
                </div>
                <div class="route-stat">
                    <span>Duración:</span>
                    <span>${duration > 0 ? Math.floor(duration / 60) + 'h ' + (duration % 60) + 'm' : 'N/A'}</span>
                </div>
                <div class="route-stat">
                    <span>Entregas:</span>
                    <span>${returnTrip.invoices.length}</span>
                </div>
                <div class="route-stat">
                    <span>Completado:</span>
                    <span>${completedDate}</span>
                </div>
            </div>
        `;
        
        grid.appendChild(card);
    });
}

// Open return history detail modal
function openReturnHistoryDetail(returnTripId) {
    const returnTrip = returnTrips.find(rt => rt.id === returnTripId);
    if (!returnTrip) return;
    
    const originalRoute = rutas.find(r => r.id === returnTrip.originalRouteId);
    const vehicle = vehiculos.find(v => v.id === returnTrip.vehicleId);
    const chofer = choferes.find(c => c.id === returnTrip.choferId);
    
    // Create and show detail modal
    showReturnHistoryModal(returnTrip, originalRoute, vehicle, chofer);
}

// Show return history detail modal
function showReturnHistoryModal(returnTrip, originalRoute, vehicle, chofer) {
    // Create modal HTML
    const modalHTML = `
        <div class="modal show" id="returnHistoryDetailModal">
            <div class="modal-content modal-lg">
                <div class="modal-header">
                    <h3>Detalle del Viaje de Regreso #${returnTrip.id.toString().slice(-4)}</h3>
                    <span class="close" onclick="closeReturnHistoryModal()">&times;</span>
                </div>
                <div class="modal-body">
                    <div class="return-history-detail">
                        <div class="detail-section">
                            <h4>Información General</h4>
                            <div class="detail-grid">
                                <div class="detail-item">
                                    <span class="label">Ruta Original:</span>
                                    <span>#${returnTrip.originalRouteId.toString().slice(-4)}</span>
                                </div>
                                <div class="detail-item">
                                    <span class="label">Vehículo:</span>
                                    <span>${vehicle ? `${vehicle.placa} - ${vehicle.marca}` : '---'}</span>
                                </div>
                                <div class="detail-item">
                                    <span class="label">Chofer:</span>
                                    <span>${chofer ? `${chofer.nombre} ${chofer.apellido}` : '---'}</span>
                                </div>
                                <div class="detail-item">
                                    <span class="label">Fecha de Inicio:</span>
                                    <span>${new Date(returnTrip.startTime).toLocaleString()}</span>
                                </div>
                                <div class="detail-item">
                                    <span class="label">Fecha de Finalización:</span>
                                    <span>${new Date(returnTrip.endTime).toLocaleString()}</span>
                                </div>
                                <div class="detail-item">
                                    <span class="label">Duración Total:</span>
                                    <span>${Math.round((returnTrip.endTime - returnTrip.startTime) / (1000 * 60))} minutos</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="detail-section">
                            <h4>Ruta y Distancias</h4>
                            <div class="route-path">
                                <div class="path-item start">
                                    <i class="fas fa-play"></i>
                                    <span>${returnTrip.startLocation}</span>
                                </div>
                                <div class="path-arrow">
                                    <i class="fas fa-arrow-right"></i>
                                </div>
                                <div class="path-item end">
                                    <i class="fas fa-flag-checkered"></i>
                                    <span>${returnTrip.endLocation}</span>
                                </div>
                            </div>
                            <div class="distance-stats">
                                <div class="distance-stat">
                                    <span class="label">Distancia Lineal:</span>
                                    <span>${returnTrip.linearDistance.toFixed(1)} km</span>
                                </div>
                                <div class="distance-stat">
                                    <span class="label">Distancia OSRM:</span>
                                    <span>${returnTrip.osrmDistance.toFixed(1)} km</span>
                                </div>
                                <div class="distance-stat">
                                    <span class="label">Tiempo Estimado:</span>
                                    <span>${returnTrip.estimatedTime} min</span>
                                </div>
                            </div>
                        </div>
                        
                        ${returnTrip.invoices.length > 0 ? `
                        <div class="detail-section">
                            <h4>Entregas Realizadas (${returnTrip.invoices.length})</h4>
                            <div class="invoices-table">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Factura</th>
                                            <th>Ubicación</th>
                                            <th>Monto</th>
                                            <th>Estado</th>
                                            <th>Hora de Entrega</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${returnTrip.invoices.map(inv => `
                                            <tr>
                                                <td>${inv.invoiceNumber || inv.number || 'N/A'}</td>
                                                <td>${inv.location}</td>
                                                <td>$${inv.amount.toFixed(2)}</td>
                                                <td><span class="status-badge ${inv.status}">${inv.status === 'delivered' ? 'Entregada' : 'Pendiente'}</span></td>
                                                <td>${inv.deliveryTime ? new Date(inv.deliveryTime).toLocaleTimeString() : '---'}</td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        ` : ''}
                    </div>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeReturnHistoryModal()">Cerrar</button>
                </div>
            </div>
        </div>
    `;
    
    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

// Close return history modal
function closeReturnHistoryModal() {
    const modal = document.getElementById('returnHistoryDetailModal');
    if (modal) {
        modal.remove();
    }
}

// Export functions to global scope
window.switchHistoryTab = switchHistoryTab;
window.openReturnHistoryDetail = openReturnHistoryDetail;
window.closeReturnHistoryModal = closeReturnHistoryModal;
// ==========================================
// ENHANCED RETURN TRIPS FUNCTIONALITY
// ==========================================

let discardedRoutes = []; // Routes that won't be used for returns
let newInvoices = []; // New invoices created for return trips
let intermediateLocations = []; // Custom intermediate locations
let previewMap = null; // Map for preview in configuration modal

// Discard route for return trips with API persistence
async function discardRouteForReturn(routeId) {
    if (!confirm('¿Está seguro de que no desea usar esta ruta para regresos? Esta acción no se puede deshacer.')) {
        return;
    }
    
    try {
        // Save to database via API
        await ApiService.discardRoute(routeId);
        
        // Add to local array
        if (!discardedRoutes.includes(routeId)) {
            discardedRoutes.push(routeId);
        }
        
        // Refresh the completed routes view
        renderCompletedRoutes();
        
        showMessage('Ruta descartada para regresos', 'info');
        
    } catch (error) {
        console.error('Error discarding route:', error);
        if (error.message.includes('ya está descartada')) {
            showMessage('La ruta ya está descartada', 'warning');
        } else {
            showMessage('Error al descartar la ruta: ' + error.message, 'error');
        }
    }
}

// Restore discarded route (optional function for undoing discard)
async function restoreDiscardedRoute(routeId) {
    if (!confirm('¿Está seguro de que desea restaurar esta ruta para poder usarla en regresos?')) {
        return;
    }
    
    try {
        // Remove from database via API
        await ApiService.restoreDiscardedRoute(routeId);
        
        // Remove from local array
        const index = discardedRoutes.indexOf(routeId);
        if (index > -1) {
            discardedRoutes.splice(index, 1);
        }
        
        // Refresh the completed routes view
        renderCompletedRoutes();
        
        showMessage('Ruta restaurada para regresos', 'success');
        
    } catch (error) {
        console.error('Error restoring route:', error);
        showMessage('Error al restaurar la ruta: ' + error.message, 'error');
    }
}

// Toggle return options based on route type selection
function toggleReturnOptions() {
    const returnType = document.querySelector('input[name="returnType"]:checked').value;
    const originalOptions = document.getElementById('originalRouteOptions');
    const customOptions = document.getElementById('customRouteOptions');
    
    if (returnType === 'original') {
        originalOptions.style.display = 'block';
        customOptions.style.display = 'none';
    } else {
        originalOptions.style.display = 'none';
        customOptions.style.display = 'block';
        loadAllLocationsForCustomRoute();
    }
    
    // Update distance preview
    updateDistancePreview();
}

// Load all available locations for custom route
function loadAllLocationsForCustomRoute() {
    const startSelect = document.getElementById('customStartLocation');
    const endSelect = document.getElementById('customEndLocation');
    
    // Clear existing options
    startSelect.innerHTML = '<option value="">Seleccionar ubicación...</option>';
    endSelect.innerHTML = '<option value="">Seleccionar ubicación...</option>';
    
    // Add base location
    startSelect.innerHTML += '<option value="Galpon Arabito">Galpon Arabito (Base)</option>';
    endSelect.innerHTML += '<option value="Galpon Arabito">Galpon Arabito (Base)</option>';
    
    // Add all available locations from locationCoords
    Object.keys(locationCoords).forEach(location => {
        if (location !== 'Galpon Arabito') {
            startSelect.innerHTML += `<option value="${location}">${location}</option>`;
            endSelect.innerHTML += `<option value="${location}">${location}</option>`;
        }
    });
}

// Add intermediate location
function addIntermediateLocation() {
    const container = document.getElementById('intermediateLocationsList');
    const locationIndex = intermediateLocations.length;
    
    const locationItem = document.createElement('div');
    locationItem.className = 'intermediate-location-item';
    locationItem.innerHTML = `
        <select id="intermediateLocation_${locationIndex}" onchange="updateDistancePreview()">
            <option value="">Seleccionar ubicación...</option>
            ${Object.keys(locationCoords).map(location => 
                `<option value="${location}">${location}</option>`
            ).join('')}
        </select>
        <button type="button" class="btn-remove-location" onclick="removeIntermediateLocation(${locationIndex})">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    container.appendChild(locationItem);
    intermediateLocations.push({ index: locationIndex, location: '' });
}

// Remove intermediate location
function removeIntermediateLocation(index) {
    const locationItem = document.querySelector(`#intermediateLocation_${index}`).closest('.intermediate-location-item');
    locationItem.remove();
    
    // Remove from array
    intermediateLocations = intermediateLocations.filter(loc => loc.index !== index);
    
    updateDistancePreview();
}

// Switch invoice tabs
function switchInvoiceTab(tab) {
    const existingTab = document.getElementById('existingInvoicesTab');
    const newTab = document.getElementById('newInvoicesTab');
    const buttons = document.querySelectorAll('.invoice-tab-btn');
    
    // Update button states
    buttons.forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[onclick="switchInvoiceTab('${tab}')"]`).classList.add('active');
    
    // Show/hide tabs
    if (tab === 'existing') {
        existingTab.style.display = 'block';
        newTab.style.display = 'none';
    } else {
        existingTab.style.display = 'none';
        newTab.style.display = 'block';
    }
}

// Open new invoice modal
function openNewInvoiceModal() {
    // Populate location select with all available locations
    const locationSelect = document.getElementById('newInvoiceLocation');
    locationSelect.innerHTML = '<option value="">Seleccionar ubicación...</option>';
    
    Object.keys(locationCoords).forEach(location => {
        locationSelect.innerHTML += `<option value="${location}">${location}</option>`;
    });
    
    // Show modal
    document.getElementById('newInvoiceModal').classList.add('show');
}

// Close new invoice modal
function closeNewInvoiceModal() {
    document.getElementById('newInvoiceModal').classList.remove('show');
    document.getElementById('newInvoiceForm').reset();
}

// Handle new invoice form submission
document.addEventListener('DOMContentLoaded', function() {
    const newInvoiceForm = document.getElementById('newInvoiceForm');
    if (newInvoiceForm) {
        newInvoiceForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const number = document.getElementById('newInvoiceNumber').value;
            const location = document.getElementById('newInvoiceLocation').value;
            const amount = parseFloat(document.getElementById('newInvoiceAmount').value);
            const description = document.getElementById('newInvoiceDescription').value;
            
            if (!number || !location || !amount) {
                showMessage('Todos los campos obligatorios deben ser completados', 'warning');
                return;
            }
            
            // Create new invoice object
            const newInvoice = {
                id: Date.now(), // Simple ID generation
                number: number,
                location: location,
                amount: amount,
                description: description,
                status: 'pending',
                type: 'new'
            };
            
            // Add to new invoices array
            newInvoices.push(newInvoice);
            
            // Update the new invoices display
            renderNewInvoices();
            
            // Close modal
            closeNewInvoiceModal();
            
            showMessage('Nueva factura agregada exitosamente', 'success');
        });
    }
});

// Render new invoices list
function renderNewInvoices() {
    const container = document.getElementById('newInvoicesList');
    
    if (newInvoices.length === 0) {
        container.innerHTML = '<p class="no-invoices">No hay facturas nuevas agregadas</p>';
        return;
    }
    
    container.innerHTML = newInvoices.map(invoice => `
        <div class="new-invoice-item">
            <div class="new-invoice-info">
                <div class="new-invoice-number">${invoice.number}</div>
                <div class="new-invoice-details">
                    ${invoice.location} - $${invoice.amount.toFixed(2)}
                    ${invoice.description ? `<br><small>${invoice.description}</small>` : ''}
                </div>
            </div>
            <button class="btn-remove-invoice" onclick="removeNewInvoice(${invoice.id})">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `).join('');
}

// Remove new invoice
function removeNewInvoice(invoiceId) {
    newInvoices = newInvoices.filter(inv => inv.id !== invoiceId);
    renderNewInvoices();
    showMessage('Factura eliminada', 'info');
}

// Update renderCompletedRoutes to handle discarded routes
function renderCompletedRoutes() {
    const grid = document.getElementById('completedRoutesGrid');
    grid.innerHTML = '';

    const completedRoutes = rutas.filter(r => r.status === 'completed');
    
    if (completedRoutes.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">No hay rutas completadas disponibles para regreso.</p>';
        return;
    }

    completedRoutes.forEach(route => {
        // Check if this route is discarded
        const isDiscarded = discardedRoutes.includes(route.id);
        
        // Check if this route already has an active return trip
        const hasActiveReturn = returnTrips.some(rt => rt.originalRouteId === route.id && rt.status === 'active');
        
        const vehicle = vehiculos.find(v => v.id === route.vehicleId);
        const chofer = choferes.find(c => c.id === route.choferId);
        
        // Get unique locations from the route
        const uniqueLocations = [...new Set(route.invoices.map(inv => inv.location))];
        const totalInvoices = route.invoices.length;
        
        // Calculate route duration
        const duration = route.endTime && route.startTime ? 
            Math.round((route.endTime - route.startTime) / (1000 * 60)) : 0;

        const card = document.createElement('div');
        card.className = `route-card completed-route-card ${hasActiveReturn ? 'return-active' : ''} ${isDiscarded ? 'discarded' : ''}`;
        
        card.innerHTML = `
            <div class="completed-route-header">
                <h4>Ruta #${route.id.toString().slice(-4)}</h4>
                <span class="route-status">
                    ${isDiscarded ? 'Descartada' : hasActiveReturn ? 'Regreso Activo' : 'Disponible'}
                </span>
            </div>
            <div class="completed-route-body">
                <div class="completed-route-stat">
                    <span>Vehículo:</span>
                    <span>${vehicle ? vehicle.placa : '???'}</span>
                </div>
                <div class="completed-route-stat">
                    <span>Chofer:</span>
                    <span>${chofer ? chofer.nombre : '???'}</span>
                </div>
                <div class="completed-route-stat">
                    <span>Ubicaciones:</span>
                    <span>${uniqueLocations.length}</span>
                </div>
                <div class="completed-route-stat">
                    <span>Facturas:</span>
                    <span>${totalInvoices}</span>
                </div>
                <div class="completed-route-stat">
                    <span>Duración:</span>
                    <span>${duration > 0 ? Math.floor(duration / 60) + 'h ' + (duration % 60) + 'm' : 'N/A'}</span>
                </div>
                <div class="completed-route-stat">
                    <span>Distancia:</span>
                    <span>${route.osrmDistance ? route.osrmDistance.toFixed(1) + ' km' : 'N/A'}</span>
                </div>
                <div class="completed-route-stat">
                    <span>Kilometraje:</span>
                    <span>${route.kilometraje_total > 0 ? route.kilometraje_total.toFixed(1) + ' km' : 'N/A'}</span>
                </div>
                <div class="completed-route-actions">
                    <button class="btn btn-info btn-sm" onclick="verKilometrajeRuta(${route.id})" title="Ver detalle de kilometraje">
                        <i class="fas fa-tachometer-alt"></i> Ver Kilometraje
                    </button>
                    ${isDiscarded ? 
                        '<p style="color: var(--text-secondary); font-style: italic; margin: 0;">Ruta descartada para regresos</p>' :
                        hasActiveReturn ? 
                        `<button class="btn btn-warning" onclick="openReturnTripMap(${route.id})">
                            <i class="fas fa-map"></i> Ver Regreso
                        </button>` :
                        `<button class="btn-return" onclick="configureReturnTrip(${route.id})">
                            <i class="fas fa-undo"></i> Crear Regreso
                        </button>
                        <button class="btn-discard" onclick="discardRouteForReturn(${route.id})" title="No usar para regreso">
                            <i class="fas fa-times"></i> Descartar
                        </button>`
                    }
                </div>
            </div>
        `;
        
        grid.appendChild(card);
    });
}

// Update configureReturnTrip to handle new options
function configureReturnTrip(routeId) {
    const route = rutas.find(r => r.id === routeId);
    if (!route) return;
    
    const vehicle = vehiculos.find(v => v.id === route.vehicleId);
    const chofer = choferes.find(c => c.id === route.choferId);
    
    // Reset form state
    document.querySelector('input[name="returnType"][value="original"]').checked = true;
    toggleReturnOptions();
    
    // Clear intermediate locations
    intermediateLocations = [];
    document.getElementById('intermediateLocationsList').innerHTML = '';
    
    // Clear new invoices
    newInvoices = [];
    renderNewInvoices();
    
    // Populate modal with route information
    document.getElementById('originalRouteId').textContent = `#${route.id.toString().slice(-4)}`;
    document.getElementById('originalVehicle').textContent = vehicle ? `${vehicle.placa} - ${vehicle.marca}` : '---';
    document.getElementById('originalDriver').textContent = chofer ? `${chofer.nombre} ${chofer.apellido}` : '---';
    
    // Get unique locations from the route
    const uniqueLocations = [...new Set(route.invoices.map(inv => inv.location))];
    document.getElementById('originalLocationsCount').textContent = uniqueLocations.length;
    
    // Populate location selects for original route
    const startSelect = document.getElementById('returnStartLocation');
    const endSelect = document.getElementById('returnEndLocation');
    
    startSelect.innerHTML = '<option value="">Seleccionar ubicación...</option>';
    endSelect.innerHTML = '<option value="">Seleccionar ubicación...</option>';
    
    // Add base location (Galpon Arabito)
    startSelect.innerHTML += '<option value="Galpon Arabito">Galpon Arabito (Base)</option>';
    endSelect.innerHTML += '<option value="Galpon Arabito">Galpon Arabito (Base)</option>';
    
    // Add route locations
    uniqueLocations.forEach(location => {
        startSelect.innerHTML += `<option value="${location}">${location}</option>`;
        endSelect.innerHTML += `<option value="${location}">${location}</option>`;
    });
    
    // Store current route for reference
    currentReturnTrip = {
        originalRouteId: routeId,
        originalRoute: route,
        selectedInvoices: []
    };
    
    // Show modal
    document.getElementById('returnTripModal').classList.add('show');
    
    // Load available invoices
    loadAvailableInvoices();
}

// Update createReturnTrip to handle new options and persist to database
async function createReturnTrip() {
    const returnType = document.querySelector('input[name="returnType"]:checked').value;
    let startLocation, endLocation;
    
    if (returnType === 'original') {
        startLocation = document.getElementById('returnStartLocation').value;
        endLocation = document.getElementById('returnEndLocation').value;
    } else {
        startLocation = document.getElementById('customStartLocation').value;
        endLocation = document.getElementById('customEndLocation').value;
    }
    
    if (!startLocation || !endLocation) {
        showMessage('Debe seleccionar punto de salida y llegada', 'warning');
        return;
    }
    
    if (startLocation === endLocation) {
        showMessage('El punto de salida y llegada deben ser diferentes', 'warning');
        return;
    }
    
    // Get intermediate locations for custom routes
    let intermediateLocationsList = [];
    if (returnType === 'custom') {
        intermediateLocations.forEach(loc => {
            const select = document.getElementById(`intermediateLocation_${loc.index}`);
            if (select && select.value) {
                intermediateLocationsList.push(select.value);
            }
        });
    }
    
    // Get coordinates
    const startCoords = findLocationCoords(startLocation);
    const endCoords = findLocationCoords(endLocation);
    
    if (!startCoords || !endCoords) {
        showMessage('No se pudieron encontrar las coordenadas de las ubicaciones seleccionadas', 'error');
        return;
    }
    
    // Calculate total distance through all points
    let allLocations = [startLocation, ...intermediateLocationsList, endLocation];
    let totalLinearDistance = 0;
    for (let i = 0; i < allLocations.length - 1; i++) {
        const startCoords = findLocationCoords(allLocations[i]);
        const endCoords = findLocationCoords(allLocations[i + 1]);
        
        if (startCoords && endCoords) {
            totalLinearDistance += calculateHaversineDistance(
                startCoords.lat, startCoords.lng,
                endCoords.lat, endCoords.lng
            );
        }
    }
    
    const osrmDistance = totalLinearDistance * 1.3; // Estimate
    
    // Combine selected existing invoices and new invoices
    const allInvoices = [...(currentReturnTrip.selectedInvoices || []), ...newInvoices];
    
    // Create return trip object for API
    const returnTripData = {
        originalRouteId: currentReturnTrip.originalRouteId,
        startLocation: startLocation,
        endLocation: endLocation,
        startCoords: startCoords,
        endCoords: endCoords,
        intermediateLocations: intermediateLocationsList,
        invoices: allInvoices,
        status: 'active',
        startTime: Date.now(),
        linearDistance: totalLinearDistance,
        osrmDistance: osrmDistance
    };
    
    try {
        // Save to database via API
        const response = await ApiService.createReturnTrip(returnTripData);
        
        // Create local object with API response ID
        const returnTrip = {
            id: response.id,
            originalRouteId: currentReturnTrip.originalRouteId,
            vehicleId: currentReturnTrip.originalRoute.vehicleId,
            choferId: currentReturnTrip.originalRoute.choferId,
            startLocation: startLocation,
            endLocation: endLocation,
            allLocations: allLocations,
            startCoords: startCoords,
            endCoords: endCoords,
            intermediateLocations: intermediateLocationsList,
            linearDistance: totalLinearDistance,
            osrmDistance: osrmDistance,
            invoices: allInvoices,
            returnType: returnType,
            status: 'active',
            startTime: Date.now(),
            endTime: null,
            createdAt: Date.now()
        };
        
        // Add to local array
        returnTrips.push(returnTrip);
        
        // Close configuration modal
        closeReturnTripModal();
        
        // Open return trip map
        openReturnTripMap(returnTrip.originalRouteId);
        
        showMessage('Viaje de regreso creado exitosamente', 'success');
        
    } catch (error) {
        console.error('Error creating return trip:', error);
        showMessage('Error al crear el viaje de regreso: ' + error.message, 'error');
    }
}

// Export new functions to global scope
window.discardRouteForReturn = discardRouteForReturn;
window.restoreDiscardedRoute = restoreDiscardedRoute;
window.toggleReturnOptions = toggleReturnOptions;
window.addIntermediateLocation = addIntermediateLocation;
window.removeIntermediateLocation = removeIntermediateLocation;
window.switchInvoiceTab = switchInvoiceTab;
window.openNewInvoiceModal = openNewInvoiceModal;
window.closeNewInvoiceModal = closeNewInvoiceModal;
window.removeNewInvoice = removeNewInvoice;
// ==========================================
// PREVIEW MAP FUNCTIONALITY
// ==========================================

// Initialize preview map
function initPreviewMap() {
    const mapContainer = document.getElementById('returnPreviewMap');
    
    if (previewMap) {
        previewMap.remove();
    }
    
    previewMap = L.map('returnPreviewMap').setView([8.0, -66.0], 6);
    
    // Add tile layer
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 19
    }).addTo(previewMap);
    
    // Initial map update
    updatePreviewMap();
}

// Update preview map with current selections
function updatePreviewMap() {
    if (!previewMap) return;
    
    // Clear existing layers
    previewMap.eachLayer(layer => {
        if (layer instanceof L.CircleMarker || layer instanceof L.Polyline) {
            previewMap.removeLayer(layer);
        }
    });
    
    const returnType = document.querySelector('input[name="returnType"]:checked').value;
    let startLocation, endLocation;
    let allLocations = [];
    
    // Get locations based on return type
    if (returnType === 'original') {
        startLocation = document.getElementById('returnStartLocation').value;
        endLocation = document.getElementById('returnEndLocation').value;
    } else {
        startLocation = document.getElementById('customStartLocation').value;
        endLocation = document.getElementById('customEndLocation').value;
        
        // Add intermediate locations
        intermediateLocations.forEach(loc => {
            const select = document.getElementById(`intermediateLocation_${loc.index}`);
            if (select && select.value) {
                allLocations.push(select.value);
            }
        });
    }
    
    // Build complete route
    if (startLocation) allLocations.unshift(startLocation);
    
    // Add new invoice locations to the route sequence
    newInvoices.forEach(invoice => {
        if (invoice.location && !allLocations.includes(invoice.location)) {
            // Insert before the end location
            if (endLocation && allLocations.includes(endLocation)) {
                const endIndex = allLocations.indexOf(endLocation);
                allLocations.splice(endIndex, 0, invoice.location);
            } else {
                allLocations.push(invoice.location);
            }
        }
    });
    
    if (endLocation && !allLocations.includes(endLocation)) {
        allLocations.push(endLocation);
    }
    
    // Add markers for new invoice locations
    const invoiceLocations = newInvoices.map(inv => inv.location);
    
    // Combine all unique locations
    const uniqueLocations = [...new Set([...allLocations, ...invoiceLocations])];
    
    if (uniqueLocations.length === 0) return;
    
    const markers = [];
    
    // Add markers for each location
    uniqueLocations.forEach((location, index) => {
        const coords = findLocationCoords(location);
        if (!coords) return;
        
        let markerColor = 'blue';
        let markerIcon = 'circle';
        let markerSize = 8;
        
        // Determine marker style based on location type
        if (location === startLocation) {
            markerColor = 'green';
            markerIcon = 'play';
            markerSize = 12;
        } else if (location === endLocation) {
            markerColor = 'red';
            markerIcon = 'flag-checkered';
            markerSize = 12;
        } else if (invoiceLocations.includes(location)) {
            markerColor = 'orange';
            markerIcon = 'shipping-fast';
            markerSize = 10;
        }
        
        const marker = L.circleMarker([coords.lat, coords.lng], {
            color: markerColor,
            fillColor: markerColor,
            fillOpacity: 0.8,
            radius: markerSize
        }).addTo(previewMap);
        
        // Create popup content
        let popupContent = `<b>${location}</b><br>`;
        if (location === startLocation) {
            popupContent += '<i class="fas fa-play"></i> Punto de Salida';
        } else if (location === endLocation) {
            popupContent += '<i class="fas fa-flag-checkered"></i> Punto de Llegada';
        } else if (invoiceLocations.includes(location)) {
            const invoicesHere = newInvoices.filter(inv => inv.location === location);
            popupContent += `<i class="fas fa-shipping-fast"></i> Entrega (${invoicesHere.length} factura${invoicesHere.length > 1 ? 's' : ''})`;
            invoicesHere.forEach(inv => {
                popupContent += `<br><small>${inv.invoiceNumber || inv.number || 'N/A'} - $${inv.amount.toFixed(2)}</small>`;
            });
        } else {
            popupContent += '<i class="fas fa-map-marker"></i> Ubicación Intermedia';
        }
        
        marker.bindPopup(popupContent);
        markers.push(marker);
    });
    
    // Draw route lines if we have multiple locations
    if (allLocations.length > 1) {
        const routeCoords = [];
        allLocations.forEach(location => {
            const coords = findLocationCoords(location);
            if (coords) {
                routeCoords.push([coords.lat, coords.lng]);
            }
        });
        
        if (routeCoords.length > 1) {
            // Draw Linear Distance Line (straight line, dashed)
            L.polyline(routeCoords, {
                color: '#10b981', // Green color
                weight: 3,
                opacity: 0.8,
                dashArray: '10, 5'
            }).addTo(previewMap).bindPopup('<b>Distancia Lineal</b><br>Línea recta entre puntos');
            
            // Draw OSRM Distance Line (curved/offset line, solid)
            drawOSRMPreviewLine(routeCoords, previewMap);
        }
    }
    
    // Fit map to show all markers
    if (markers.length > 0) {
        const group = new L.featureGroup(markers);
        previewMap.fitBounds(group.getBounds().pad(0.1));
    }
}

// Draw OSRM route line on preview map
async function drawOSRMPreviewLine(routeCoords, mapInstance) {
    if (!mapInstance || routeCoords.length < 2) return;
    
    // Convert route coordinates to OSRM format (lng,lat)
    const coords = routeCoords.map(coord => `${coord[1]},${coord[0]}`);
    const coordsUrl = coords.join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coordsUrl}?overview=full&geometries=geojson`;
    
    try {
        console.log('Fetching OSRM route for preview:', url);
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
            const routeGeoJSON = data.routes[0].geometry;
            const routeDistance = data.routes[0].distance / 1000; // Convert to km
            
            console.log('OSRM preview route loaded successfully. Distance:', routeDistance, 'km');
            
            // Draw OSRM route line (solid blue)
            const osrmRoute = L.geoJSON(routeGeoJSON, {
                style: {
                    color: '#3b82f6', // Blue color for OSRM
                    weight: 4,
                    opacity: 0.9,
                    lineJoin: 'round'
                }
            }).addTo(mapInstance);
            
            // Add popup to show route info
            osrmRoute.bindPopup(`
                <b>Ruta OSRM (Carreteras)</b><br>
                Distancia: ${routeDistance.toFixed(2)} km<br>
                <small>Ruta optimizada por carreteras</small>
            `);
            
            // Update the OSRM distance display
            document.getElementById('previewOsrmDistance').textContent = `${routeDistance.toFixed(1)} km`;
            
            console.log('OSRM preview route drawn successfully');
        } else {
            console.warn('OSRM API returned no valid routes for preview:', data);
        }
    } catch (error) {
        console.error('Error drawing OSRM preview route:', error);
        // Don't show error to user, just log it
    }
}

// Update the existing updateDistancePreview function to also update the map
async function updateDistancePreview() {
    const returnType = document.querySelector('input[name="returnType"]:checked').value;
    let startLocation, endLocation;
    
    if (returnType === 'original') {
        startLocation = document.getElementById('returnStartLocation').value;
        endLocation = document.getElementById('returnEndLocation').value;
    } else {
        startLocation = document.getElementById('customStartLocation').value;
        endLocation = document.getElementById('customEndLocation').value;
    }
    
    if (!startLocation || !endLocation) {
        document.getElementById('previewLinearDistance').textContent = '-- km';
        document.getElementById('previewOsrmDistance').textContent = '-- km';
        document.getElementById('previewEstimatedTime').textContent = '-- min';
        updatePreviewMap();
        return;
    }
    
    // Calculate distance through all points
    let allLocations = [startLocation];
    
    if (returnType === 'custom') {
        // Add intermediate locations
        intermediateLocations.forEach(loc => {
            const select = document.getElementById(`intermediateLocation_${loc.index}`);
            if (select && select.value) {
                allLocations.push(select.value);
            }
        });
    }
    
    // Add new invoice locations
    newInvoices.forEach(invoice => {
        if (invoice.location && !allLocations.includes(invoice.location)) {
            allLocations.push(invoice.location);
        }
    });
    
    allLocations.push(endLocation);
    
    // Calculate total linear distance
    let totalLinearDistance = 0;
    for (let i = 0; i < allLocations.length - 1; i++) {
        const startCoords = findLocationCoords(allLocations[i]);
        const endCoords = findLocationCoords(allLocations[i + 1]);
        
        if (startCoords && endCoords) {
            totalLinearDistance += calculateHaversineDistance(
                startCoords.lat, startCoords.lng,
                endCoords.lat, endCoords.lng
            );
        }
    }
    
    // Update linear distance immediately
    document.getElementById('previewLinearDistance').textContent = `${totalLinearDistance.toFixed(1)} km`;
    
    // Calculate OSRM distance via API
    try {
        const coords = [];
        for (const location of allLocations) {
            const locationCoords = findLocationCoords(location);
            if (locationCoords) {
                coords.push(`${locationCoords.lng},${locationCoords.lat}`);
            }
        }
        
        if (coords.length >= 2) {
            const coordsUrl = coords.join(';');
            const url = `https://router.project-osrm.org/route/v1/driving/${coordsUrl}?overview=false`;
            
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
                const osrmDistance = data.routes[0].distance / 1000; // Convert to km
                const estimatedTime = Math.round(data.routes[0].duration / 60); // Convert to minutes
                
                document.getElementById('previewOsrmDistance').textContent = `${osrmDistance.toFixed(1)} km`;
                document.getElementById('previewEstimatedTime').textContent = `${estimatedTime} min`;
            } else {
                // Fallback to estimation
                const osrmDistance = totalLinearDistance * 1.3;
                const estimatedTime = Math.round((osrmDistance / 60) * 60);
                
                document.getElementById('previewOsrmDistance').textContent = `${osrmDistance.toFixed(1)} km (est.)`;
                document.getElementById('previewEstimatedTime').textContent = `${estimatedTime} min (est.)`;
            }
        }
    } catch (error) {
        console.error('Error calculating OSRM distance:', error);
        // Fallback to estimation
        const osrmDistance = totalLinearDistance * 1.3;
        const estimatedTime = Math.round((osrmDistance / 60) * 60);
        
        document.getElementById('previewOsrmDistance').textContent = `${osrmDistance.toFixed(1)} km (est.)`;
        document.getElementById('previewEstimatedTime').textContent = `${estimatedTime} min (est.)`;
    }
    
    // Update preview map
    updatePreviewMap();
}

// Update configureReturnTrip to initialize the preview map
function configureReturnTrip(routeId) {
    const route = rutas.find(r => r.id === routeId);
    if (!route) return;
    
    const vehicle = vehiculos.find(v => v.id === route.vehicleId);
    const chofer = choferes.find(c => c.id === route.choferId);
    
    // Reset form state
    document.querySelector('input[name="returnType"][value="original"]').checked = true;
    toggleReturnOptions();
    
    // Clear intermediate locations
    intermediateLocations = [];
    document.getElementById('intermediateLocationsList').innerHTML = '';
    
    // Clear new invoices
    newInvoices = [];
    renderNewInvoices();
    
    // Populate modal with route information
    document.getElementById('originalRouteId').textContent = `#${route.id.toString().slice(-4)}`;
    document.getElementById('originalVehicle').textContent = vehicle ? `${vehicle.placa} - ${vehicle.marca}` : '---';
    document.getElementById('originalDriver').textContent = chofer ? `${chofer.nombre} ${chofer.apellido}` : '---';
    
    // Get unique locations from the route
    const uniqueLocations = [...new Set(route.invoices.map(inv => inv.location))];
    document.getElementById('originalLocationsCount').textContent = uniqueLocations.length;
    
    // Populate location selects for original route
    const startSelect = document.getElementById('returnStartLocation');
    const endSelect = document.getElementById('returnEndLocation');
    
    startSelect.innerHTML = '<option value="">Seleccionar ubicación...</option>';
    endSelect.innerHTML = '<option value="">Seleccionar ubicación...</option>';
    
    // Add base location (Galpon Arabito)
    startSelect.innerHTML += '<option value="Galpon Arabito">Galpon Arabito (Base)</option>';
    endSelect.innerHTML += '<option value="Galpon Arabito">Galpon Arabito (Base)</option>';
    
    // Add route locations
    uniqueLocations.forEach(location => {
        startSelect.innerHTML += `<option value="${location}">${location}</option>`;
        endSelect.innerHTML += `<option value="${location}">${location}</option>`;
    });
    
    // Store current route for reference
    currentReturnTrip = {
        originalRouteId: routeId,
        originalRoute: route,
        selectedInvoices: []
    };
    
    // Show modal
    document.getElementById('returnTripModal').classList.add('show');
    
    // Initialize preview map after modal is shown
    setTimeout(() => {
        initPreviewMap();
    }, 100);
    
    // Load available invoices
    loadAvailableInvoices();
}

// Update renderNewInvoices to refresh the preview map
function renderNewInvoices() {
    const container = document.getElementById('newInvoicesList');
    
    if (newInvoices.length === 0) {
        container.innerHTML = '<p class="no-invoices">No hay facturas nuevas agregadas</p>';
    } else {
        container.innerHTML = newInvoices.map(invoice => `
            <div class="new-invoice-item">
                <div class="new-invoice-info">
                    <div class="new-invoice-number">${invoice.number}</div>
                    <div class="new-invoice-details">
                        ${invoice.location} - $${invoice.amount.toFixed(2)}
                        ${invoice.description ? `<br><small>${invoice.description}</small>` : ''}
                    </div>
                </div>
                <button class="btn-remove-invoice" onclick="removeNewInvoice(${invoice.id})">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `).join('');
    }
    
    // Update preview map to show new invoice locations
    updatePreviewMap();
}

// Update removeNewInvoice to refresh the preview map
function removeNewInvoice(invoiceId) {
    newInvoices = newInvoices.filter(inv => inv.id !== invoiceId);
    renderNewInvoices();
    showMessage('Factura eliminada', 'info');
}

// Update the new invoice form handler to refresh the preview map
document.addEventListener('DOMContentLoaded', function() {
    const newInvoiceForm = document.getElementById('newInvoiceForm');
    if (newInvoiceForm) {
        newInvoiceForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const number = document.getElementById('newInvoiceNumber').value;
            const location = document.getElementById('newInvoiceLocation').value;
            const amount = parseFloat(document.getElementById('newInvoiceAmount').value);
            const description = document.getElementById('newInvoiceDescription').value;
            
            if (!number || !location || !amount) {
                showMessage('Todos los campos obligatorios deben ser completados', 'warning');
                return;
            }
            
            // Create new invoice object
            const newInvoice = {
                id: Date.now(), // Simple ID generation
                number: number,
                location: location,
                amount: amount,
                description: description,
                status: 'pending',
                type: 'new'
            };
            
            // Add to new invoices array
            newInvoices.push(newInvoice);
            
            // Update the new invoices display (this will also update the preview map)
            renderNewInvoices();
            
            // Close modal
            closeNewInvoiceModal();
            
            showMessage('Nueva factura agregada exitosamente', 'success');
        });
    }
    
    // Add event listeners for location selects to update preview map
    const startSelect = document.getElementById('returnStartLocation');
    const endSelect = document.getElementById('returnEndLocation');
    const customStartSelect = document.getElementById('customStartLocation');
    const customEndSelect = document.getElementById('customEndLocation');
    
    if (startSelect) startSelect.addEventListener('change', updateDistancePreview);
    if (endSelect) endSelect.addEventListener('change', updateDistancePreview);
    if (customStartSelect) customStartSelect.addEventListener('change', updateDistancePreview);
    if (customEndSelect) customEndSelect.addEventListener('change', updateDistancePreview);
});

// Update closeReturnTripModal to clean up the preview map
function closeReturnTripModal() {
    document.getElementById('returnTripModal').classList.remove('show');
    
    // Clean up preview map
    if (previewMap) {
        previewMap.remove();
        previewMap = null;
    }
    
    currentReturnTrip = null;
}

// Update initReturnTripMap to show invoice locations with dual line visualization
function initReturnTripMap(returnTrip) {
    const mapContainer = document.getElementById('returnTripMap');
    
    if (returnTripMap) {
        returnTripMap.remove();
    }
    
    returnTripMap = L.map('returnTripMap').setView([8.0, -66.0], 6);
    
    // Add tile layer
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 19
    }).addTo(returnTripMap);
    
    const markers = [];
    
    // Add start marker
    const startMarker = L.circleMarker([returnTrip.startCoords.lat, returnTrip.startCoords.lng], {
        color: 'green',
        fillColor: 'green',
        fillOpacity: 0.8,
        radius: 12
    }).addTo(returnTripMap);
    startMarker.bindPopup(`<b><i class="fas fa-play"></i> Inicio:</b> ${returnTrip.startLocation}`);
    markers.push(startMarker);
    
    // Add end marker
    const endMarker = L.circleMarker([returnTrip.endCoords.lat, returnTrip.endCoords.lng], {
        color: 'red',
        fillColor: 'red',
        fillOpacity: 0.8,
        radius: 12
    }).addTo(returnTripMap);
    endMarker.bindPopup(`<b><i class="fas fa-flag-checkered"></i> Destino:</b> ${returnTrip.endLocation}`);
    markers.push(endMarker);
    
    // Build complete route sequence including all locations
    const routeSequence = [returnTrip.startLocation];
    
    // Add intermediate locations if any
    if (returnTrip.intermediateLocations && returnTrip.intermediateLocations.length > 0) {
        returnTrip.intermediateLocations.forEach(loc => {
            if (loc && !routeSequence.includes(loc)) {
                routeSequence.push(loc);
            }
        });
    }
    
    // Add invoice locations
    if (returnTrip.invoices && returnTrip.invoices.length > 0) {
        // Group invoices by location
        const invoicesByLocation = {};
        returnTrip.invoices.forEach(invoice => {
            if (!invoicesByLocation[invoice.location]) {
                invoicesByLocation[invoice.location] = [];
            }
            invoicesByLocation[invoice.location].push(invoice);
        });
        
        // Add markers for each location with invoices
        Object.entries(invoicesByLocation).forEach(([location, invoices]) => {
            const coords = findLocationCoords(location);
            if (!coords) return;
            
            // Add to route sequence if not already included
            if (!routeSequence.includes(location) && location !== returnTrip.endLocation) {
                // Insert before end location
                const endIndex = routeSequence.indexOf(returnTrip.endLocation);
                if (endIndex > -1) {
                    routeSequence.splice(endIndex, 0, location);
                } else {
                    routeSequence.push(location);
                }
            }
            
            // Skip marker if this location is already the start or end point
            if (location === returnTrip.startLocation || location === returnTrip.endLocation) return;
            
            const deliveredCount = invoices.filter(inv => inv.status === 'delivered').length;
            const isCompleted = deliveredCount === invoices.length;
            
            const invoiceMarker = L.circleMarker([coords.lat, coords.lng], {
                color: isCompleted ? 'green' : 'orange',
                fillColor: isCompleted ? 'green' : 'orange',
                fillOpacity: 0.8,
                radius: 10
            }).addTo(returnTripMap);
            
            // Create popup content
            let popupContent = `<b><i class="fas fa-shipping-fast"></i> ${location}</b><br>`;
            popupContent += `Facturas: ${invoices.length}<br>`;
            popupContent += `Entregadas: ${deliveredCount}/${invoices.length}<br><br>`;
            
            invoices.forEach(inv => {
                const statusIcon = inv.status === 'delivered' ? 'fa-check-circle' : 'fa-circle';
                const statusColor = inv.status === 'delivered' ? 'green' : 'orange';
                popupContent += `<i class="fas ${statusIcon}" style="color: ${statusColor}"></i> ${inv.invoiceNumber || inv.number || 'N/A'} - ${inv.amount.toFixed(2)}<br>`;
            });
            
            invoiceMarker.bindPopup(popupContent);
            
            // Make clickable for delivery if not completed
            if (!isCompleted) {
                invoiceMarker.on('click', () => {
                    const pendingInvoices = invoices.filter(inv => inv.status !== 'delivered');
                    if (pendingInvoices.length > 0) {
                        openDeliveryModal(location, pendingInvoices);
                    }
                });
            }
            
            markers.push(invoiceMarker);
        });
    }
    
    // Add end location to route sequence if not already included
    if (!routeSequence.includes(returnTrip.endLocation)) {
        routeSequence.push(returnTrip.endLocation);
    }
    
    // Build route coordinates from sequence
    const routeCoords = [];
    routeSequence.forEach(location => {
        const coords = findLocationCoords(location);
        if (coords) {
            routeCoords.push([coords.lat, coords.lng]);
        }
    });
    
    // Draw route lines if we have multiple locations
    if (routeCoords.length > 1) {
        // Draw Linear Distance Line (straight line, dashed green)
        L.polyline(routeCoords, {
            color: '#10b981', // Green color
            weight: 3,
            opacity: 0.8,
            dashArray: '10, 5'
        }).addTo(returnTripMap).bindPopup('<b>Distancia Lineal</b><br>Línea recta entre puntos');
        
        // Draw OSRM Distance Line (road route, solid blue)
        drawOSRMReturnTripLine(routeCoords, returnTripMap);
    }
    
    // Add route legend
    const legendControl = L.control({position: 'topright'});
    legendControl.onAdd = function(map) {
        const div = L.DomUtil.create('div', 'return-trip-legend');
        div.innerHTML = `
            <div style="background: rgba(255,255,255,0.95); padding: 10px; border-radius: 8px; font-size: 12px; border: 1px solid #ccc; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <div style="margin-bottom: 5px; display: flex; align-items: center;">
                    <div style="width: 20px; height: 3px; background: #10b981; border: 2px dashed #10b981; margin-right: 8px;"></div>
                    <span>Distancia Lineal</span>
                </div>
                <div style="margin-bottom: 5px; display: flex; align-items: center;">
                    <div style="width: 20px; height: 3px; background: #3b82f6; margin-right: 8px;"></div>
                    <span>Ruta OSRM</span>
                </div>
                <div style="margin-bottom: 5px; display: flex; align-items: center;">
                    <div style="width: 10px; height: 10px; background: green; border-radius: 50%; margin-right: 8px;"></div>
                    <span>Inicio</span>
                </div>
                <div style="margin-bottom: 5px; display: flex; align-items: center;">
                    <div style="width: 10px; height: 10px; background: red; border-radius: 50%; margin-right: 8px;"></div>
                    <span>Destino</span>
                </div>
                <div style="display: flex; align-items: center;">
                    <div style="width: 10px; height: 10px; background: orange; border-radius: 50%; margin-right: 8px;"></div>
                    <span>Entregas</span>
                </div>
            </div>
        `;
        return div;
    };
    legendControl.addTo(returnTripMap);
    
    // Fit map to show all markers
    if (markers.length > 0) {
        const group = new L.featureGroup(markers);
        returnTripMap.fitBounds(group.getBounds().pad(0.1));
    }
}

// Draw OSRM route line on return trip map
async function drawOSRMReturnTripLine(routeCoords, mapInstance) {
    if (!mapInstance || routeCoords.length < 2) return;
    
    // Convert route coordinates to OSRM format (lng,lat)
    const coords = routeCoords.map(coord => `${coord[1]},${coord[0]}`);
    const coordsUrl = coords.join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coordsUrl}?overview=full&geometries=geojson`;
    
    try {
        console.log('Fetching OSRM route for return trip:', url);
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
            const routeGeoJSON = data.routes[0].geometry;
            const routeDistance = data.routes[0].distance / 1000; // Convert to km
            const routeDuration = Math.round(data.routes[0].duration / 60); // Convert to minutes
            
            console.log('OSRM return trip route loaded successfully. Distance:', routeDistance, 'km, Duration:', routeDuration, 'min');
            
            // Draw OSRM route line (solid blue)
            const osrmRoute = L.geoJSON(routeGeoJSON, {
                style: {
                    color: '#3b82f6', // Blue color for OSRM
                    weight: 4,
                    opacity: 0.9,
                    lineJoin: 'round'
                }
            }).addTo(mapInstance);
            
            // Add popup to show route info
            osrmRoute.bindPopup(`
                <b>Ruta OSRM (Carreteras)</b><br>
                Distancia: ${routeDistance.toFixed(2)} km<br>
                Tiempo estimado: ${routeDuration} min<br>
                <small>Ruta optimizada por carreteras</small>
            `);
            
            console.log('OSRM return trip route drawn successfully');
        } else {
            console.warn('OSRM API returned no valid routes for return trip:', data);
        }
    } catch (error) {
        console.error('Error drawing OSRM return trip route:', error);
        // Don't show error to user, just log it
    }
}

// ==========================================
// GOOGLE SHEETS INTEGRATION FUNCTIONS (REVERSE POLLING)
// ==========================================

// Google Sheets Integration Variables
let googleFormUrl = 'https://forms.gle/G6J4x7t6aR4ft47o8'; // Updated with actual form URL
let autoSyncInterval = null;
let autoSyncEnabled = false;

// Open Google Sheets Import Modal
function openGoogleSheetsImport() {
    const modal = document.getElementById('googleSheetsModal');
    modal.classList.add('show');
    
    // Update form link if available
    const linkInput = document.getElementById('googleFormLink');
    if (googleFormUrl !== 'https://forms.gle/TU_ENLACE_AQUI') {
        linkInput.value = googleFormUrl;
    }
    
    // Load current configuration status
    loadGoogleSheetsStatus();
}

// Load Google Sheets Configuration Status
async function loadGoogleSheetsStatus() {
    try {
        const response = await fetch('sync_google_sheets.php?action=status');
        const status = await response.json();
        
        // Update status indicators
        const configStatus = document.getElementById('configurationStatus');
        if (configStatus) {
            configStatus.innerHTML = `
                <div class="config-status ${status.configured ? 'configured' : 'not-configured'}">
                    <h4><i class="fas ${status.configured ? 'fa-check-circle' : 'fa-exclamation-triangle'}"></i> 
                        Estado de Configuración</h4>
                    <div class="status-details">
                        <div class="status-item">
                            <span>Google Sheets ID:</span>
                            <span class="${status.configured ? 'configured' : 'not-configured'}">
                                ${status.sheets_id}
                            </span>
                        </div>
                        <div class="status-item">
                            <span>API Key:</span>
                            <span class="${status.configured ? 'configured' : 'not-configured'}">
                                ${status.api_key}
                            </span>
                        </div>
                        <div class="status-item">
                            <span>Rango de datos:</span>
                            <span>${status.sheet_range}</span>
                        </div>
                    </div>
                    ${!status.configured ? `
                        <div class="config-actions">
                            <button class="btn btn-primary" onclick="showConfigurationForm()">
                                <i class="fas fa-cog"></i> Configurar Ahora
                            </button>
                        </div>
                    ` : `
                        <div class="config-actions">
                            <button class="btn btn-success" onclick="testGoogleSheetsConnection()">
                                <i class="fas fa-plug"></i> Probar Conexión
                            </button>
                            <button class="btn btn-info" onclick="syncNow()">
                                <i class="fas fa-sync"></i> Sincronizar Ahora
                            </button>
                            <button class="btn ${autoSyncEnabled ? 'btn-warning' : 'btn-primary'}" onclick="toggleAutoSync()">
                                <i class="fas ${autoSyncEnabled ? 'fa-pause' : 'fa-play'}"></i> 
                                ${autoSyncEnabled ? 'Pausar' : 'Iniciar'} Auto-Sync
                            </button>
                        </div>
                    `}
                </div>
            `;
        }
        
    } catch (error) {
        console.error('Error loading Google Sheets status:', error);
        showMessage('Error al cargar el estado de configuración', 'error');
    }
}

// Show Configuration Form
function showConfigurationForm() {
    const configDiv = document.getElementById('configurationForm');
    if (configDiv) {
        configDiv.style.display = 'block';
        configDiv.innerHTML = `
            <div class="config-form">
                <h4><i class="fas fa-cog"></i> Configurar Google Sheets API</h4>
                <div class="form-group">
                    <label for="sheetsId">ID de Google Sheets:</label>
                    <input type="text" id="sheetsId" placeholder="1ABC123...XYZ" class="form-control">
                    <small>Copia el ID de la URL de tu Google Sheet (entre /d/ y /edit)</small>
                </div>
                <div class="form-group">
                    <label for="apiKey">Google API Key:</label>
                    <input type="text" id="apiKey" placeholder="AIza..." class="form-control">
                    <small>Obtén tu API Key desde Google Cloud Console</small>
                </div>
                <div class="form-group">
                    <label for="sheetRange">Rango de datos (opcional):</label>
                    <input type="text" id="sheetRange" value="Respuestas de formulario 1!A:F" class="form-control">
                </div>
                <div class="form-actions">
                    <button class="btn btn-success" onclick="saveGoogleSheetsConfig()">
                        <i class="fas fa-save"></i> Guardar Configuración
                    </button>
                    <button class="btn btn-secondary" onclick="hideConfigurationForm()">
                        <i class="fas fa-times"></i> Cancelar
                    </button>
                </div>
            </div>
        `;
    }
}

// Hide Configuration Form
function hideConfigurationForm() {
    const configDiv = document.getElementById('configurationForm');
    if (configDiv) {
        configDiv.style.display = 'none';
    }
}

// Save Google Sheets Configuration
async function saveGoogleSheetsConfig() {
    const sheetsId = document.getElementById('sheetsId').value.trim();
    const apiKey = document.getElementById('apiKey').value.trim();
    const sheetRange = document.getElementById('sheetRange').value.trim();
    
    if (!sheetsId || !apiKey) {
        showMessage('Por favor completa todos los campos obligatorios', 'warning');
        return;
    }
    
    try {
        showMessage('Guardando configuración...', 'info');
        
        const response = await fetch('sync_google_sheets.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'configure',
                sheets_id: sheetsId,
                api_key: apiKey,
                sheet_range: sheetRange
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage('Configuración guardada exitosamente', 'success');
            hideConfigurationForm();
            loadGoogleSheetsStatus(); // Reload status
        } else {
            showMessage('Error al guardar configuración: ' + result.message, 'error');
        }
        
    } catch (error) {
        console.error('Error saving configuration:', error);
        showMessage('Error al guardar configuración', 'error');
    }
}

// Test Google Sheets Connection
async function testGoogleSheetsConnection() {
    try {
        showMessage('Probando conexión con Google Sheets...', 'info');
        
        const response = await fetch('sync_google_sheets.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'test_connection'
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage(`✅ Conexión exitosa! Se encontraron ${result.rows_found} filas de datos`, 'success');
        } else {
            // Mostrar diagnóstico detallado
            let errorMessage = '❌ Error de conexión:\n\n';
            
            if (result.diagnostics) {
                const diag = result.diagnostics;
                errorMessage += '🔍 Diagnóstico:\n';
                errorMessage += `• API Key formato: ${diag.api_key_format ? '✅' : '❌'}\n`;
                errorMessage += `• Sheets ID formato: ${diag.sheets_id_format ? '✅' : '❌'}\n`;
                errorMessage += `• Conexión internet: ${diag.internet_connection ? '✅' : '❌'}\n`;
                errorMessage += `• Soporte SSL: ${diag.ssl_support ? '✅' : '❌'}\n`;
                errorMessage += `• Google API respuesta: ${diag.google_api_response ? '✅' : '❌'}\n\n`;
            }
            
            if (result.suggestions && result.suggestions.length > 0) {
                errorMessage += '💡 Sugerencias:\n';
                result.suggestions.forEach(suggestion => {
                    errorMessage += `${suggestion}\n`;
                });
            }
            
            if (result.detailed_error) {
                errorMessage += `\n🔧 Error técnico: ${result.detailed_error}`;
            }
            
            // Mostrar en modal de diagnóstico
            showDiagnosticModal(errorMessage, result.diagnostics);
            showMessage('Error de conexión - Ver detalles en el diagnóstico', 'error');
        }
        
    } catch (error) {
        console.error('Error testing connection:', error);
        showMessage('Error al probar la conexión: ' + error.message, 'error');
    }
}

// Show Diagnostic Modal
function showDiagnosticModal(message, diagnostics) {
    // Crear modal de diagnóstico si no existe
    let modal = document.getElementById('diagnosticModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'diagnosticModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas fa-stethoscope"></i> Diagnóstico de Conexión</h3>
                    <span class="close" onclick="closeDiagnosticModal()">&times;</span>
                </div>
                <div class="modal-body">
                    <div id="diagnosticContent"></div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    
    // Actualizar contenido
    const content = document.getElementById('diagnosticContent');
    content.innerHTML = `
        <div class="diagnostic-info">
            <pre style="white-space: pre-wrap; font-family: monospace; background: var(--surface-color); padding: 1rem; border-radius: 8px; border: 1px solid var(--border-color);">${message}</pre>
        </div>
        <div class="diagnostic-actions" style="margin-top: 1rem; text-align: center;">
            <button class="btn btn-primary" onclick="closeDiagnosticModal()">
                <i class="fas fa-check"></i> Entendido
            </button>
        </div>
    `;
    
    modal.classList.add('show');
}

// Close Diagnostic Modal
function closeDiagnosticModal() {
    const modal = document.getElementById('diagnosticModal');
    if (modal) {
        modal.classList.remove('show');
    }
}

// Sync Now (Manual Synchronization)
async function syncNow() {
    try {
        showMessage('Iniciando sincronización manual...', 'info');
        
        const response = await fetch('sync_google_sheets.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'sync'
            })
        });
        
        const result = await response.json();
        
        // Log para debugging
        console.log('Sync result:', result);
        
        if (result.success) {
            // Display detailed results
            displaySyncResults(result);
            
            // Show debug info if available
            if (result.debug_info) {
                console.log('Debug info:', result.debug_info);
            }
            
            // Refresh choferes data if any were processed
            if (result.processed > 0) {
                await loadData();
                loadChoferesTable();
                loadAdminChoferesTable();
            }
            
            showMessage(result.message, result.processed > 0 ? 'success' : 'info');
        } else {
            showMessage('Error en sincronización: ' + result.message, 'error');
            
            // Show debug info if available
            if (result.debug_info) {
                console.error('Debug info:', result.debug_info);
            }
        }
        
    } catch (error) {
        console.error('Error during sync:', error);
        showMessage('Error durante la sincronización: ' + error.message, 'error');
    }
}

// Toggle Auto Sync
function toggleAutoSync() {
    if (autoSyncEnabled) {
        stopAutoSync();
    } else {
        startAutoSync();
    }
}

// Start Auto Sync
function startAutoSync() {
    if (autoSyncInterval) {
        clearInterval(autoSyncInterval);
    }
    
    // Sync every 2 minutes (120000 ms)
    autoSyncInterval = setInterval(async () => {
        try {
            console.log('🔄 Auto-sync ejecutándose...');
            
            const response = await fetch('sync_google_sheets.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    action: 'sync'
                })
            });
            
            const result = await response.json();
            
            if (result.success && result.processed > 0) {
                console.log(`✅ Auto-sync: ${result.processed} choferes procesados`);
                showMessage(`Auto-sync: ${result.processed} nuevos choferes importados`, 'success');
                
                // Refresh data
                await loadData();
                loadChoferesTable();
                loadAdminChoferesTable();
            } else if (!result.success) {
                console.error('❌ Auto-sync error:', result.message);
            }
            
        } catch (error) {
            console.error('Error in auto-sync:', error);
        }
    }, 120000); // 2 minutes
    
    autoSyncEnabled = true;
    showMessage('Auto-sincronización iniciada (cada 2 minutos)', 'success');
    loadGoogleSheetsStatus(); // Update UI
}

// Stop Auto Sync
function stopAutoSync() {
    if (autoSyncInterval) {
        clearInterval(autoSyncInterval);
        autoSyncInterval = null;
    }
    
    autoSyncEnabled = false;
    showMessage('Auto-sincronización pausada', 'info');
    loadGoogleSheetsStatus(); // Update UI
}

// Display Sync Results
function displaySyncResults(result) {
    const resultsDiv = document.getElementById('syncResults');
    if (!resultsDiv) return;
    
    const summaryDiv = document.getElementById('syncSummary');
    const detailsDiv = document.getElementById('syncDetails');
    
    // Create summary cards
    if (summaryDiv) {
        summaryDiv.innerHTML = `
            <div class="sync-summary">
                <div class="summary-card success">
                    <h5>Procesados</h5>
                    <div class="number">${result.processed}</div>
                </div>
                <div class="summary-card error">
                    <h5>Errores</h5>
                    <div class="number">${result.errors}</div>
                </div>
                <div class="summary-card warning">
                    <h5>Saltados</h5>
                    <div class="number">${result.skipped}</div>
                </div>
            </div>
        `;
    }
    
    // Create details list
    if (detailsDiv && result.details) {
        let detailsHtml = '';
        
        result.details.forEach(detail => {
            const isSuccess = detail.startsWith('✅');
            const isError = detail.includes('Error') || detail.includes('ya existe');
            
            detailsHtml += `
                <div class="result-item ${isSuccess ? 'success' : isError ? 'error' : 'info'}">
                    <div class="result-info">${detail}</div>
                </div>
            `;
        });
        
        detailsDiv.innerHTML = detailsHtml;
    }
    
    resultsDiv.style.display = 'block';
}

// Close Google Sheets Import Modal
function closeGoogleSheetsModal() {
    const modal = document.getElementById('googleSheetsModal');
    modal.classList.remove('show');
    
    // Clear results
    const resultsDiv = document.getElementById('importResults');
    resultsDiv.style.display = 'none';
    
    // Clear manual import data
    document.getElementById('manualImportData').value = '';
}

// Copy Google Form Link to Clipboard
async function copyFormLink() {
    const linkInput = document.getElementById('googleFormLink');
    
    try {
        await navigator.clipboard.writeText(linkInput.value);
        showMessage('Enlace copiado al portapapeles', 'success');
    } catch (err) {
        // Fallback for older browsers
        linkInput.select();
        document.execCommand('copy');
        showMessage('Enlace copiado al portapapeles', 'success');
    }
}

// Open Google Form in New Tab
function openGoogleForm() {
    const linkInput = document.getElementById('googleFormLink');
    if (linkInput.value && linkInput.value !== 'https://forms.gle/TU_ENLACE_AQUI') {
        window.open(linkInput.value, '_blank');
    } else {
        showMessage('El enlace del formulario no está configurado aún', 'warning');
    }
}

// Validate Import Data Format
function validateImportData() {
    const textarea = document.getElementById('manualImportData');
    const data = textarea.value.trim();
    
    if (!data) {
        showMessage('Por favor ingresa los datos a validar', 'warning');
        return;
    }
    
    try {
        const parsedData = JSON.parse(data);
        
        if (!Array.isArray(parsedData)) {
            showMessage('Los datos deben ser un array JSON', 'error');
            return;
        }
        
        let validCount = 0;
        let errors = [];
        
        parsedData.forEach((item, index) => {
            if (!item.nombre || !item.apellido || !item.cedula) {
                errors.push(`Fila ${index + 1}: Faltan campos obligatorios (nombre, apellido, cedula)`);
            } else {
                validCount++;
            }
        });
        
        if (errors.length === 0) {
            showMessage(`✅ Datos válidos: ${validCount} registros listos para importar`, 'success');
        } else {
            showMessage(`⚠️ ${validCount} registros válidos, ${errors.length} errores encontrados`, 'warning');
            console.log('Errores de validación:', errors);
        }
        
    } catch (error) {
        showMessage('Formato JSON inválido: ' + error.message, 'error');
    }
}

// Import Manual Data
async function importManualData() {
    const textarea = document.getElementById('manualImportData');
    const data = textarea.value.trim();
    
    if (!data) {
        showMessage('Por favor ingresa los datos a importar', 'warning');
        return;
    }
    
    try {
        const parsedData = JSON.parse(data);
        
        if (!Array.isArray(parsedData)) {
            showMessage('Los datos deben ser un array JSON', 'error');
            return;
        }
        
        showMessage('Importando datos...', 'info');
        
        const result = await ApiService.importChoferesFromGoogleSheets(parsedData);
        
        // Show results
        displayImportResults(result);
        
        // Refresh choferes data
        await loadData();
        loadChoferesTable();
        loadAdminChoferesTable();
        
        // Clear textarea
        textarea.value = '';
        
        showMessage(`Importación completada: ${result.imported} registros importados, ${result.errors} errores`, 
                   result.errors === 0 ? 'success' : 'warning');
        
    } catch (error) {
        console.error('Error importing data:', error);
        showMessage('Error al importar datos: ' + error.message, 'error');
    }
}

// Display Import Results
function displayImportResults(result) {
    const resultsDiv = document.getElementById('importResults');
    const summaryDiv = document.getElementById('importSummary');
    const detailsDiv = document.getElementById('importDetails');
    
    // Create summary cards
    summaryDiv.innerHTML = `
        <div class="import-summary">
            <div class="summary-card success">
                <h5>Importados</h5>
                <div class="number">${result.imported}</div>
            </div>
            <div class="summary-card error">
                <h5>Errores</h5>
                <div class="number">${result.errors}</div>
            </div>
            <div class="summary-card">
                <h5>Total Procesados</h5>
                <div class="number">${result.imported + result.errors}</div>
            </div>
        </div>
    `;
    
    // Create details list
    let detailsHtml = '';
    
    // Success results
    if (result.results && result.results.length > 0) {
        result.results.forEach(item => {
            detailsHtml += `
                <div class="result-item success">
                    <div class="result-info">
                        <strong>${item.nombre} ${item.apellido}</strong><br>
                        <small>Cédula: ${item.cedula} | ID: ${item.id}</small>
                    </div>
                    <div class="result-status success">✓ Importado</div>
                </div>
            `;
        });
    }
    
    // Error results
    if (result.error_details && result.error_details.length > 0) {
        result.error_details.forEach(error => {
            detailsHtml += `
                <div class="result-item error">
                    <div class="result-info">
                        <strong>Fila ${error.row}</strong><br>
                        <small>${error.error}</small>
                    </div>
                    <div class="result-status error">✗ Error</div>
                </div>
            `;
        });
    }
    
    detailsDiv.innerHTML = detailsHtml;
    resultsDiv.style.display = 'block';
}

// Check if Cedula Exists (for Google Form validation)
async function checkCedulaExists(cedula) {
    try {
        const result = await ApiService.checkCedulaExists(cedula);
        return result;
    } catch (error) {
        console.error('Error checking cedula:', error);
        return { exists: false, error: error.message };
    }
}

// Update Google Form URL (to be called when form is created)
function updateGoogleFormUrl(newUrl) {
    googleFormUrl = newUrl;
    const linkInput = document.getElementById('googleFormLink');
    if (linkInput) {
        linkInput.value = newUrl;
    }
    console.log('Google Form URL updated:', newUrl);
}

// Export functions to global scope
window.openGoogleSheetsImport = openGoogleSheetsImport;
window.closeGoogleSheetsModal = closeGoogleSheetsModal;
window.copyFormLink = copyFormLink;
window.openGoogleForm = openGoogleForm;
window.validateImportData = validateImportData;
window.importManualData = importManualData;
window.checkCedulaExists = checkCedulaExists;
window.updateGoogleFormUrl = updateGoogleFormUrl;
window.loadGoogleSheetsStatus = loadGoogleSheetsStatus;
window.showConfigurationForm = showConfigurationForm;
window.hideConfigurationForm = hideConfigurationForm;
window.saveGoogleSheetsConfig = saveGoogleSheetsConfig;
window.testGoogleSheetsConnection = testGoogleSheetsConnection;
window.syncNow = syncNow;
window.toggleAutoSync = toggleAutoSync;
window.startAutoSync = startAutoSync;
window.stopAutoSync = stopAutoSync;
window.showDiagnosticModal = showDiagnosticModal;
window.closeDiagnosticModal = closeDiagnosticModal;


// ==========================================
// SISTEMA DE CONFIRMACIÓN DE ENTREGAS REMOTAS
// ==========================================

let entregasFormUrl = 'https://forms.gle/TU_FORM_ENTREGAS_AQUI';
let entregasAutoSyncInterval = null;
let entregasAutoSyncEnabled = false;

// Abrir modal de configuración de entregas
function openEntregasConfig() {
    const modal = document.getElementById('entregasConfigModal');
    if (modal) {
        modal.classList.add('show');
        loadEntregasStatus();
    }
}

// Cerrar modal de configuración de entregas
function closeEntregasConfig() {
    const modal = document.getElementById('entregasConfigModal');
    if (modal) {
        modal.classList.remove('show');
    }
}

// Cargar estado de configuración de entregas
async function loadEntregasStatus() {
    try {
        const response = await fetch('sync_entregas_google_sheets.php?action=status');
        const status = await response.json();
        
        const statusDiv = document.getElementById('entregasConfigStatus');
        if (statusDiv) {
            statusDiv.innerHTML = `
                <div class="config-status ${status.configured ? 'configured' : 'not-configured'}">
                    <h4><i class="fas ${status.configured ? 'fa-check-circle' : 'fa-exclamation-triangle'}"></i> 
                        Estado de Configuración</h4>
                    <div class="status-details">
                        <div class="status-item">
                            <span>Google Sheets ID:</span>
                            <span>${status.sheets_id}</span>
                        </div>
                        <div class="status-item">
                            <span>Rango:</span>
                            <span>${status.sheet_range}</span>
                        </div>
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading entregas status:', error);
    }
}

// Configurar Google Sheets para entregas
async function configureEntregas(e) {
    e.preventDefault();
    
    const sheetsId = document.getElementById('entregasSheetsId').value.trim();
    const apiKey = document.getElementById('entregasApiKey').value.trim();
    const sheetRange = document.getElementById('entregasSheetRange').value.trim() || 'Confirmaciones Entregas!A:F';
    
    if (!sheetsId || !apiKey) {
        showMessage('Por favor completa todos los campos requeridos', 'warning');
        return;
    }
    
    try {
        const response = await fetch('sync_entregas_google_sheets.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'configure',
                sheets_id: sheetsId,
                api_key: apiKey,
                sheet_range: sheetRange
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage('Configuración guardada exitosamente', 'success');
            loadEntregasStatus();
        } else {
            showMessage('Error: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage('Error al guardar configuración', 'error');
    }
}

// Probar conexión de entregas
async function testEntregasConnection() {
    try {
        showMessage('Probando conexión...', 'info');
        
        const response = await fetch('sync_entregas_google_sheets.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'test_connection' })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage(`Conexión exitosa. ${result.rows_found} filas encontradas.`, 'success');
        } else {
            showMessage('Error de conexión: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage('Error al probar conexión', 'error');
    }
}

// Sincronizar entregas manualmente
async function syncEntregasNow() {
    try {
        showMessage('Sincronizando confirmaciones de entregas...', 'info');
        
        const response = await fetch('sync_entregas_google_sheets.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'sync' })
        });
        
        const result = await response.json();
        
        console.log('Entregas sync result:', result);
        
        if (result.success) {
            if (result.processed > 0) {
                showMessage(`${result.processed} entrega(s) confirmada(s)`, 'success');
                
                // Recargar rutas activas para mostrar cambios
                await loadData();
                renderActiveRoutes();
                
                // Si estamos viendo una ruta específica, actualizarla
                if (currentRouteId) {
                    const route = rutas.find(r => r.id === currentRouteId);
                    if (route) {
                        renderMapRoute(route);
                    }
                }
            } else {
                showMessage(result.message, 'info');
            }
            
            // Mostrar detalles si hay
            if (result.details && result.details.length > 0) {
                console.log('Detalles de sincronización:', result.details);
            }
        } else {
            showMessage('Error: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage('Error al sincronizar entregas', 'error');
    }
}

// Iniciar auto-sync de entregas (cada 1 minuto)
function startEntregasAutoSync() {
    if (entregasAutoSyncEnabled) {
        showMessage('Auto-sync de entregas ya está activo', 'info');
        return;
    }
    
    entregasAutoSyncEnabled = true;
    updateEntregasAutoSyncUI();
    
    // Sincronizar inmediatamente
    syncEntregasNow();
    
    // Sincronizar cada 1 minuto (60000 ms)
    entregasAutoSyncInterval = setInterval(async () => {
        try {
            console.log('🔄 Auto-sync de entregas ejecutándose...');
            
            const response = await fetch('sync_entregas_google_sheets.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'sync' })
            });
            
            const result = await response.json();
            
            if (result.success && result.processed > 0) {
                console.log(`✅ ${result.processed} entrega(s) sincronizada(s)`);
                
                // Recargar datos y actualizar UI
                await loadData();
                renderActiveRoutes();
                
                // Mostrar notificación discreta
                showMessage(`${result.processed} nueva(s) entrega(s) confirmada(s)`, 'success');
                
                // Si estamos viendo una ruta, actualizarla
                if (currentRouteId) {
                    const route = rutas.find(r => r.id === currentRouteId);
                    if (route) {
                        renderMapRoute(route);
                    }
                }
            }
        } catch (error) {
            console.error('Error en auto-sync de entregas:', error);
        }
    }, 60000); // 1 minuto
    
    showMessage('Auto-sync de entregas iniciado (cada 1 minuto)', 'success');
}

// Detener auto-sync de entregas
function stopEntregasAutoSync() {
    if (!entregasAutoSyncEnabled) {
        showMessage('Auto-sync de entregas no está activo', 'info');
        return;
    }
    
    entregasAutoSyncEnabled = false;
    
    if (entregasAutoSyncInterval) {
        clearInterval(entregasAutoSyncInterval);
        entregasAutoSyncInterval = null;
    }
    
    updateEntregasAutoSyncUI();
    showMessage('Auto-sync de entregas detenido', 'info');
}

// Actualizar UI de auto-sync
function updateEntregasAutoSyncUI() {
    const startBtn = document.getElementById('startEntregasAutoSync');
    const stopBtn = document.getElementById('stopEntregasAutoSync');
    const statusIndicator = document.getElementById('entregasAutoSyncStatus');
    
    if (startBtn) startBtn.disabled = entregasAutoSyncEnabled;
    if (stopBtn) stopBtn.disabled = !entregasAutoSyncEnabled;
    
    if (statusIndicator) {
        statusIndicator.innerHTML = entregasAutoSyncEnabled 
            ? '<i class="fas fa-circle" style="color: #10b981;"></i> Auto-sync activo (cada 1 min)'
            : '<i class="fas fa-circle" style="color: #6b7280;"></i> Auto-sync inactivo';
    }
}

// Generar PIN para una ruta y mostrar información
async function generateRoutePin(routeId) {
    try {
        const response = await fetch('generate_route_pin.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ route_id: routeId })
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Mostrar modal con información del PIN
            showRoutePinModal(result);
        } else {
            showMessage('Error: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage('Error al generar PIN', 'error');
    }
}

// Mostrar modal con PIN de la ruta
function showRoutePinModal(data) {
    const modal = document.getElementById('routePinModal');
    if (!modal) return;
    
    const pinDisplay = document.getElementById('routePinDisplay');
    const routeInfo = document.getElementById('routePinInfo');
    const formLink = document.getElementById('routeFormLink');
    
    if (pinDisplay) {
        pinDisplay.textContent = data.pin;
    }
    
    if (routeInfo) {
        const route = data.route;
        const pendingCount = route.facturas.filter(f => f.status === 'pending').length;
        
        routeInfo.innerHTML = `
            <div class="route-pin-details">
                <p><strong>Vehículo:</strong> ${route.placa}</p>
                <p><strong>Chofer:</strong> ${route.chofer}</p>
                <p><strong>Facturas pendientes:</strong> ${pendingCount}</p>
                <p class="pin-instructions">
                    <i class="fas fa-info-circle"></i>
                    Comparte este PIN con el conductor para que pueda confirmar entregas desde el formulario.
                </p>
            </div>
        `;
    }
    
    if (formLink) {
        formLink.value = data.form_url;
    }
    
    modal.classList.add('show');
}

// Cerrar modal de PIN
function closeRoutePinModal() {
    const modal = document.getElementById('routePinModal');
    if (modal) {
        modal.classList.remove('show');
    }
}

// Copiar PIN al portapapeles
async function copyRoutePin() {
    const pinDisplay = document.getElementById('routePinDisplay');
    if (!pinDisplay) return;
    
    try {
        await navigator.clipboard.writeText(pinDisplay.textContent);
        showMessage('PIN copiado al portapapeles', 'success');
    } catch (err) {
        // Fallback
        const textArea = document.createElement('textarea');
        textArea.value = pinDisplay.textContent;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showMessage('PIN copiado', 'success');
    }
}

// Copiar enlace del formulario
async function copyEntregasFormLink() {
    const formLink = document.getElementById('routeFormLink');
    if (!formLink) return;
    
    try {
        await navigator.clipboard.writeText(formLink.value);
        showMessage('Enlace copiado al portapapeles', 'success');
    } catch (err) {
        formLink.select();
        document.execCommand('copy');
        showMessage('Enlace copiado', 'success');
    }
}

// DESACTIVADO: Auto-sync de entregas con Google Sheets (ya no se usa con Cloudflare Tunnel)
// Los conductores ahora acceden directamente al sistema en tiempo real
/*
document.addEventListener('DOMContentLoaded', function() {
    // Iniciar auto-sync de entregas si hay rutas activas
    setTimeout(() => {
        if (rutas && rutas.some(r => r.status === 'active')) {
            console.log('🚀 Iniciando auto-sync de entregas automáticamente...');
            startEntregasAutoSync();
        }
    }, 2000);
});
*/


// ==========================================
// REFRESH ACTIVE ROUTES
// ==========================================

// Función para refrescar rutas activas desde la base de datos
async function refreshActiveRoutes() {
    const refreshBtn = event.target.closest('button');
    const originalHTML = refreshBtn.innerHTML;
    
    // Mostrar loading
    refreshBtn.disabled = true;
    refreshBtn.innerHTML = '<i class="fas fa-sync-alt fa-spin"></i> Actualizando...';
    
    try {
        // Recargar rutas desde la API
        const rutasData = await ApiService.getRutas();
        rutas = Array.isArray(rutasData) ? rutasData.map(ruta => ({
            ...ruta,
            id: parseInt(ruta.id),
            vehicleId: parseInt(ruta.vehicle_id || ruta.vehicleId || 0),
            choferId: parseInt(ruta.chofer_id || ruta.choferId || 0),
            invoices: Array.isArray(ruta.invoices) ? ruta.invoices : 
                     (typeof ruta.invoices === 'string' ? JSON.parse(ruta.invoices) : [])
        })) : [];
        
        console.log('✅ Rutas actualizadas desde BD:', rutas.length);
        
        // Re-renderizar la vista
        renderActiveRoutes();
        
        // Mostrar mensaje de éxito
        showMessage('Rutas actualizadas correctamente', 'success');
        
    } catch (error) {
        console.error('Error refreshing routes:', error);
        showMessage('Error al actualizar rutas', 'error');
    } finally {
        // Restaurar botón
        refreshBtn.disabled = false;
        refreshBtn.innerHTML = originalHTML;
    }
}





// ==========================================
// FASE 4: VISUALIZACIÓN DE KILOMETRAJE
// ==========================================

// Abrir modal de kilometraje
async function verKilometrajeRuta(rutaId) {
    const modal = document.getElementById('kilometrajeModal');
    const content = document.getElementById('kilometrajeContent');
    
    // Mostrar modal con loading
    modal.style.display = 'flex';
    content.innerHTML = `
        <div style="text-align: center; padding: 40px;">
            <i class="fas fa-spinner fa-spin" style="font-size: 32px; color: #667eea;"></i>
            <p style="margin-top: 15px; color: #666;">Cargando datos de kilometraje...</p>
        </div>
    `;
    
    try {
        const response = await fetch(`api/get_ruta_kilometrajes.php?ruta_id=${rutaId}`);
        const result = await response.json();
        
        if (result.success) {
            renderKilometrajeDetail(result);
        } else {
            content.innerHTML = `
                <div style="text-align: center; padding: 40px;">
                    <i class="fas fa-exclamation-circle" style="font-size: 32px; color: #f44336;"></i>
                    <p style="margin-top: 15px; color: #666;">${result.message}</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error al cargar kilometrajes:', error);
        content.innerHTML = `
            <div style="text-align: center; padding: 40px;">
                <i class="fas fa-exclamation-triangle" style="font-size: 32px; color: #ff9800;"></i>
                <p style="margin-top: 15px; color: #666;">Error al cargar los datos</p>
            </div>
        `;
    }
}

// Renderizar detalle de kilometraje
function renderKilometrajeDetail(data) {
    const content = document.getElementById('kilometrajeContent');
    const ruta = data.ruta;
    const kilometrajes = data.kilometrajes;
    
    let html = `
        <div class="kilometraje-detail">
            <!-- Información de la Ruta -->
            <div class="kilometraje-header">
                <h4>Ruta #${ruta.id}</h4>
                <p>
                    <strong>Vehículo:</strong> ${ruta.vehiculo.placa} (${ruta.vehiculo.marca} ${ruta.vehiculo.modelo})<br>
                    <strong>Conductor:</strong> ${ruta.chofer.nombre} ${ruta.chofer.apellido}
                </p>
            </div>
            
            <!-- Resumen de Kilometraje -->
            <div class="kilometraje-summary">
                <div class="km-summary-item">
                    <i class="fas fa-play-circle"></i>
                    <div>
                        <span class="km-label">Kilometraje Inicial</span>
                        <span class="km-value">${ruta.kilometraje_inicial.toFixed(2)} km</span>
                    </div>
                </div>
                <div class="km-summary-item">
                    <i class="fas fa-stop-circle"></i>
                    <div>
                        <span class="km-label">Kilometraje Final</span>
                        <span class="km-value">${ruta.kilometraje_final.toFixed(2)} km</span>
                    </div>
                </div>
                <div class="km-summary-item highlight">
                    <i class="fas fa-route"></i>
                    <div>
                        <span class="km-label">Total Recorrido</span>
                        <span class="km-value">${ruta.kilometraje_total.toFixed(2)} km</span>
                    </div>
                </div>
            </div>
            
            <!-- Detalle por Entrega -->
            <div class="kilometraje-entregas">
                <h5><i class="fas fa-list"></i> Detalle por Entrega</h5>
    `;
    
    if (kilometrajes.length === 0) {
        html += `
                <p style="text-align: center; color: #666; padding: 20px;">
                    No hay registros de kilometraje para esta ruta
                </p>
        `;
    } else {
        kilometrajes.forEach((km, index) => {
            html += `
                <div class="entrega-item">
                    <div class="entrega-numero">${km.entrega_numero}</div>
                    <div class="entrega-info">
                        <div class="entrega-ubicacion">
                            <i class="fas fa-map-marker-alt"></i>
                            ${km.ubicacion}
                        </div>
                        <div class="entrega-km">
                            <strong>${km.kilometraje.toFixed(2)} km</strong>
                            ${km.diferencia > 0 ? `<span class="km-diff">+${km.diferencia.toFixed(2)} km</span>` : ''}
                        </div>
                        ${km.notas ? `<div class="entrega-notas"><i class="fas fa-comment"></i> ${km.notas}</div>` : ''}
                    </div>
                </div>
            `;
        });
    }
    
    html += `
            </div>
            
            <!-- Información del Vehículo -->
            <div class="kilometraje-vehiculo-info">
                <i class="fas fa-info-circle"></i>
                <p>
                    <strong>Kilometraje acumulado del vehículo:</strong> 
                    ${ruta.vehiculo.kilometraje_carretera.toFixed(2)} km
                </p>
            </div>
        </div>
    `;
    
    content.innerHTML = html;
}

// Cerrar modal de kilometraje
function closeKilometrajeModal() {
    document.getElementById('kilometrajeModal').style.display = 'none';
}


// ========================================
// FASE 5C: HISTORIAL DE KILOMETRAJE
// ========================================

// Cargar lista de vehículos en el selector
async function loadVehiculosForHistorial() {
    try {
        const response = await fetch('api/vehiculos.php');
        const result = await response.json();
        
        if (result.success) {
            const select = document.getElementById('vehiculoHistorialSelect');
            select.innerHTML = '<option value="">-- Seleccione un vehículo --</option>';
            
            result.data.forEach(vehiculo => {
                const option = document.createElement('option');
                option.value = vehiculo.id;
                option.textContent = `${vehiculo.placa} - ${vehiculo.tipo}`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error cargando vehículos:', error);
    }
}

// Cargar historial de un vehículo
async function loadVehiculoHistorial() {
    const vehicleId = document.getElementById('vehiculoHistorialSelect').value;
    
    if (!vehicleId) {
        document.getElementById('vehiculoInfoCard').style.display = 'none';
        document.getElementById('noVehiculoSelected').style.display = 'block';
        return;
    }
    
    try {
        const response = await fetch(`api/get_vehiculo_historial.php?vehicle_id=${vehicleId}`);
        const result = await response.json();
        
        if (result.success) {
            // Mostrar información del vehículo
            document.getElementById('vehiculoPlaca').textContent = result.vehiculo.placa;
            document.getElementById('vehiculoTipo').textContent = result.vehiculo.tipo;
            document.getElementById('vehiculoKmActual').textContent = result.vehiculo.kilometraje_actual.toFixed(2);
            
            // Mostrar estadísticas
            document.getElementById('totalRutas').textContent = result.estadisticas.total_rutas;
            document.getElementById('kmInicial').textContent = result.estadisticas.km_inicial.toFixed(2);
            document.getElementById('kmAcumulado').textContent = result.estadisticas.km_acumulado.toFixed(2);
            
            // Renderizar rutas
            renderRutasHistorial(result.rutas);
            
            // Mostrar card y ocultar mensaje
            document.getElementById('vehiculoInfoCard').style.display = 'block';
            document.getElementById('noVehiculoSelected').style.display = 'none';
        } else {
            showNotification(result.message, 'error');
        }
    } catch (error) {
        console.error('Error cargando historial:', error);
        showNotification('Error al cargar el historial', 'error');
    }
}

// Renderizar lista de rutas en cards
function renderRutasHistorial(rutas) {
    const container = document.getElementById('rutasHistorialContainer');
    
    if (rutas.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #999;">
                <i class="fas fa-inbox" style="font-size: 48px; margin-bottom: 15px; opacity: 0.3;"></i>
                <h3 style="color: #666;">No hay rutas completadas</h3>
                <p>Este vehículo aún no tiene rutas completadas con registro de kilometraje</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = rutas.map(ruta => {
        const fechaInicio = new Date(ruta.created_at);
        const fechaFin = ruta.end_time ? new Date(parseInt(ruta.end_time)) : null;
        
        return `
            <div class="ruta-historial-card" style="background: white; border-radius: 12px; padding: 20px; margin-bottom: 20px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); transition: transform 0.2s, box-shadow 0.2s;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 20px rgba(0,0,0,0.15)';" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 10px rgba(0,0,0,0.1)';">
                <!-- Header -->
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 15px; padding-bottom: 15px; border-bottom: 2px solid #f0f0f0;">
                    <div>
                        <h3 style="margin: 0 0 5px 0; color: #333; font-size: 18px;">
                            <i class="fas fa-route" style="color: #667eea;"></i> Ruta #${ruta.id}
                        </h3>
                        <p style="margin: 0; color: #666; font-size: 14px;">
                            <i class="fas fa-calendar"></i> ${fechaInicio.toLocaleDateString('es-ES', { 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric' 
                            })}
                        </p>
                    </div>
                    <div style="text-align: right;">
                        <div style="background: #4caf50; color: white; padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">
                            <i class="fas fa-check-circle"></i> COMPLETADA
                        </div>
                    </div>
                </div>
                
                <!-- Conductor -->
                <div style="margin-bottom: 15px; padding: 12px; background: #f8f9fa; border-radius: 8px;">
                    <div style="color: #666; font-size: 13px; margin-bottom: 3px;">
                        <i class="fas fa-user-tie"></i> Conductor
                    </div>
                    <div style="font-weight: 600; color: #333;">
                        ${ruta.chofer_nombre} ${ruta.chofer_apellido}
                    </div>
                    <div style="color: #999; font-size: 12px;">
                        CI: ${ruta.chofer_cedula}
                    </div>
                </div>
                
                <!-- Kilometraje -->
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 15px;">
                    <div style="text-align: center; padding: 12px; background: #e3f2fd; border-radius: 8px;">
                        <div style="color: #1976d2; font-size: 12px; margin-bottom: 5px;">
                            <i class="fas fa-play-circle"></i> KM Inicial
                        </div>
                        <div style="font-size: 20px; font-weight: 700; color: #1565c0;">
                            ${parseFloat(ruta.kilometraje_inicial).toFixed(2)}
                        </div>
                    </div>
                    <div style="text-align: center; padding: 12px; background: #fff3e0; border-radius: 8px;">
                        <div style="color: #f57c00; font-size: 12px; margin-bottom: 5px;">
                            <i class="fas fa-stop-circle"></i> KM Final
                        </div>
                        <div style="font-size: 20px; font-weight: 700; color: #e65100;">
                            ${parseFloat(ruta.kilometraje_final).toFixed(2)}
                        </div>
                    </div>
                    <div style="text-align: center; padding: 12px; background: #e8f5e9; border-radius: 8px;">
                        <div style="color: #388e3c; font-size: 12px; margin-bottom: 5px;">
                            <i class="fas fa-plus-circle"></i> KM Total
                        </div>
                        <div style="font-size: 20px; font-weight: 700; color: #2e7d32;">
                            ${parseFloat(ruta.kilometraje_total).toFixed(2)}
                        </div>
                    </div>
                </div>
                
                <!-- Entregas -->
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: #f5f5f5; border-radius: 8px;">
                    <div>
                        <i class="fas fa-map-marker-alt" style="color: #667eea;"></i>
                        <strong>${ruta.total_ubicaciones}</strong> ubicaciones visitadas
                    </div>
                    <div>
                        <i class="fas fa-box" style="color: #667eea;"></i>
                        <strong>${ruta.total_entregas}</strong> entregas realizadas
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="verKilometrajeRuta(${ruta.id})" style="padding: 6px 12px; font-size: 13px;">
                        <i class="fas fa-eye"></i> Ver Detalle
                    </button>
                </div>
                
                ${ruta.ubicaciones && ruta.ubicaciones.length > 0 ? `
                    <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #e0e0e0;">
                        <div style="color: #666; font-size: 12px; margin-bottom: 8px;">
                            <i class="fas fa-route"></i> Ubicaciones:
                        </div>
                        <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                            ${ruta.ubicaciones.map(ub => `
                                <span style="background: #667eea; color: white; padding: 4px 10px; border-radius: 12px; font-size: 11px;">
                                    ${ub}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

// Inicializar módulo de historial cuando se activa
document.addEventListener('DOMContentLoaded', function() {
    // Detectar cuando se activa el módulo de historial
    const historialMenuItem = document.querySelector('[data-module="historial-kilometraje"]');
    if (historialMenuItem) {
        historialMenuItem.addEventListener('click', function() {
            loadVehiculosForHistorial();
        });
    }
});
