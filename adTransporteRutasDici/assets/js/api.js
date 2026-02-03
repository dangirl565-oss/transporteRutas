/**
 * API Service Layer
 * Handles all communication with the backend REST API
 */

const API_BASE_URL = 'api';

class ApiService {
    /**
     * Generic fetch wrapper with error handling
     */
    static async request(endpoint, options = {}) {
        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });

            // Get response text first to handle both JSON and HTML responses
            const responseText = await response.text();
            
            // Try to parse as JSON
            let data;
            try {
                data = JSON.parse(responseText);
            } catch (parseError) {
                // If JSON parsing fails, log the actual response
                console.error('Failed to parse JSON response:', responseText);
                console.error('Response status:', response.status);
                console.error('Response headers:', [...response.headers.entries()]);
                
                // Check if it's an HTML error page
                if (responseText.includes('<br />') || responseText.includes('<html>')) {
                    throw new Error(`Server returned HTML error instead of JSON. Status: ${response.status}. Check server logs for PHP errors.`);
                } else {
                    throw new Error(`Invalid JSON response: ${responseText.substring(0, 100)}...`);
                }
            }

            if (!response.ok) {
                throw new Error(data.message || `HTTP Error ${response.status}: ${response.statusText}`);
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // ==========================================
    // CHOFERES API
    // ==========================================

    /**
     * Get all choferes
     */
    static async getChoferes() {
        return await this.request('/choferes.php');
    }

    /**
     * Get a single chofer by ID
     */
    static async getChofer(id) {
        return await this.request(`/choferes.php?id=${id}`);
    }

    /**
     * Create a new chofer
     */
    static async createChofer(choferData) {
        return await this.request('/choferes.php', {
            method: 'POST',
            body: JSON.stringify(choferData)
        });
    }

    /**
     * Update an existing chofer
     */
    static async updateChofer(id, choferData) {
        return await this.request('/choferes.php', {
            method: 'PUT',
            body: JSON.stringify({ id, ...choferData })
        });
    }

    /**
     * Delete a chofer
     */
    static async deleteChofer(id) {
        return await this.request('/choferes.php', {
            method: 'DELETE',
            body: JSON.stringify({ id })
        });
    }

    // ==========================================
    // VEHICULOS API
    // ==========================================

    /**
     * Get all vehiculos
     */
    static async getVehiculos() {
        return await this.request('/vehiculos.php');
    }

    /**
     * Get a single vehiculo by ID
     */
    static async getVehiculo(id) {
        return await this.request(`/vehiculos.php?id=${id}`);
    }

    /**
     * Create a new vehiculo
     */
    static async createVehiculo(vehiculoData) {
        return await this.request('/vehiculos.php', {
            method: 'POST',
            body: JSON.stringify(vehiculoData)
        });
    }

    /**
     * Update an existing vehiculo
     */
    static async updateVehiculo(id, vehiculoData) {
        return await this.request('/vehiculos.php', {
            method: 'PUT',
            body: JSON.stringify({ id, ...vehiculoData })
        });
    }

    /**
     * Delete a vehiculo
     */
    static async deleteVehiculo(id) {
        return await this.request('/vehiculos.php', {
            method: 'DELETE',
            body: JSON.stringify({ id })
        });
    }

    /**
     * Unassign chofer from vehiculo
     */
    static async unassignChoferFromVehiculo(vehiculoId) {
        return await this.request('/vehiculos.php', {
            method: 'PATCH',
            body: JSON.stringify({ 
                id: vehiculoId, 
                action: 'unassign_chofer' 
            })
        });
    }

    /**
     * Get KMZ Points
     */
    static async getKMZPoints() {
        return await this.request('/get_kmz_points.php');
    }

    // ==========================================
    // TRANSFER INVOICES API
    // ==========================================

    static async getTransferInvoices(filters = {}) {
        // Handle legacy call or object
        let queryParams = '';
        if (typeof filters === 'string') {
            queryParams = `?status=${filters}`;
        } else {
            const params = new URLSearchParams();
            if (filters.status) params.append('status', filters.status);
            if (filters.date) params.append('date', filters.date);
            if (filters.search) params.append('search', filters.search);
            queryParams = '?' + params.toString();
        }
        return await this.request(`/transfer_invoices.php${queryParams}`);
    }

    static async createTransferInvoice(data) {
        return await this.request('/transfer_invoices.php', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    static async updateTransferInvoice(id, data, routeId = null) {
        let body = { id };

        if (typeof data === 'string') {
            // Legacy/Status update: updateTransferInvoice(id, 'picked', routeId)
            body.status = data;
            if (routeId) body.route_id = routeId;
        } else {
            // Full update: updateTransferInvoice(id, { ... })
            body = { ...body, ...data };
        }

        return await this.request('/transfer_invoices.php', {
            method: 'PUT',
            body: JSON.stringify(body)
        });
    }

    // ==========================================
    // RUTAS API
    // ==========================================

    /**
     * Get all rutas
     */
    static async getRutas() {
        return await this.request('/rutas.php');
    }

    /**
     * Get active rutas only
     */
    static async getActiveRutas() {
        return await this.request('/rutas.php?active=1');
    }

    /**
     * Get a single ruta by ID
     */
    static async getRuta(id) {
        return await this.request(`/rutas.php?id=${id}`);
    }

    /**
     * Create a new ruta
     */
    static async createRuta(rutaData) {
        return await this.request('/rutas.php', {
            method: 'POST',
            body: JSON.stringify(rutaData)
        });
    }

    /**
     * Update an existing ruta
     */
    static async updateRuta(id, rutaData) {
        return await this.request('/rutas.php', {
            method: 'PUT',
            body: JSON.stringify({ id, ...rutaData })
        });
    }

    /**
     * Delete a ruta
     */
    static async deleteRuta(id) {
        return await this.request('/rutas.php', {
            method: 'DELETE',
            body: JSON.stringify({ id })
        });
    }

    /**
     * Deliver an invoice in a route
     */
    static async deliverInvoice(rutaId, facturaId, deliveryTime = null) {
        return await this.request('/ruta_actions.php?action=deliver_invoice', {
            method: 'POST',
            body: JSON.stringify({
                rutaId,
                facturaId,
                deliveryTime: deliveryTime || Date.now()
            })
        });
    }

    /**
     * Add an event to a route
     */
    static async addRouteEvent(rutaId, eventData) {
        return await this.request('/ruta_actions.php?action=add_event', {
            method: 'POST',
            body: JSON.stringify({
                rutaId,
                ...eventData
            })
        });
    }

    /**
     * Complete a route
     */
    static async completeRoute(rutaId, endTime = null, distances = null) {
        const payload = {
            rutaId,
            endTime: endTime || Date.now()
        };
        
        // Add distances if provided
        if (distances) {
            payload.linearDistance = distances.linear || 0;
            payload.osrmDistance = distances.osrm || 0;
        }
        
        return await this.request('/ruta_actions.php?action=complete_route', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    /**
     * Generate route report PDF
     */
    static generateRouteReport(rutaId) {
        // Open report in new window
        const reportUrl = `${API_BASE_URL}/generate_route_report.php?id=${rutaId}`;
        window.open(reportUrl, '_blank', 'width=800,height=600,scrollbars=yes,resizable=yes');
    }

    /**
     * Update manual times for a route
     */
    static async updateManualTimes(rutaId, manualStartTime, manualEndTime, editedBy = 'Usuario') {
        console.log("=== API UPDATE MANUAL TIMES DEBUG ===");
        console.log("Parameters:", {
            rutaId,
            manualStartTime,
            manualEndTime,
            editedBy
        });
        
        const requestData = {
            rutaId,
            manualStartTime,
            manualEndTime,
            editedBy
        };
        
        console.log("Request data:", requestData);
        
        try {
            const response = await this.request('/ruta_actions.php?action=update_manual_times', {
                method: 'POST',
                body: JSON.stringify(requestData)
            });
            
            console.log("API response:", response);
            console.log("=== API UPDATE MANUAL TIMES SUCCESS ===");
            return response;
        } catch (error) {
            console.error("=== API UPDATE MANUAL TIMES ERROR ===");
            console.error("Error:", error);
            throw error;
        }
    }

    // ==========================================
    // RETURN TRIPS API METHODS
    // ==========================================

    /**
     * Get all return trips
     */
    static async getReturnTrips() {
        return this.request('/return_trips.php');
    }

    /**
     * Create a new return trip
     */
    static async createReturnTrip(returnTripData) {
        return this.request('/return_trips.php', {
            method: 'POST',
            body: JSON.stringify(returnTripData)
        });
    }

    /**
     * Update return trip status or data
     */
    static async updateReturnTrip(returnTripId, updateData) {
        return this.request('/return_trips.php', {
            method: 'PUT',
            body: JSON.stringify({
                id: returnTripId,
                ...updateData
            })
        });
    }

    /**
     * Delete/discard a return trip
     */
    static async deleteReturnTrip(returnTripId) {
        return this.request('/return_trips.php', {
            method: 'DELETE',
            body: JSON.stringify({ id: returnTripId })
        });
    }

    /**
     * Deliver invoice in return trip
     */
    static async deliverReturnInvoice(returnTripId, invoiceId, deliveryTime) {
        return this.request('/return_trips.php', {
            method: 'PUT',
            body: JSON.stringify({
                action: 'deliver_invoice',
                returnTripId: returnTripId,
                invoiceId: invoiceId,
                deliveryTime: deliveryTime
            })
        });
    }

    /**
     * Complete return trip
     */
    static async completeReturnTrip(returnTripId, endTime) {
        return this.request('/return_trips.php', {
            method: 'PUT',
            body: JSON.stringify({
                action: 'complete',
                id: returnTripId,
                endTime: endTime
            })
        });
    }

    // ==========================================
    // DISCARDED ROUTES API METHODS
    // ==========================================

    /**
     * Get all discarded routes
     */
    static async getDiscardedRoutes() {
        return this.request('/discarded_routes.php');
    }

    /**
     * Discard a route for returns
     */
    static async discardRoute(routeId) {
        return this.request('/discarded_routes.php', {
            method: 'POST',
            body: JSON.stringify({ routeId: routeId })
        });
    }

    /**
     * Restore a discarded route
     */
    static async restoreDiscardedRoute(routeId) {
        return this.request('/discarded_routes.php', {
            method: 'DELETE',
            body: JSON.stringify({ routeId: routeId })
        });
    }

    // ==========================================
    // GOOGLE SHEETS INTEGRATION
    // ==========================================

    /**
     * Import choferes from Google Sheets data
     */
    static async importChoferesFromGoogleSheets(choferesData) {
        return this.request('/google_sheets_choferes.php', {
            method: 'POST',
            body: JSON.stringify(choferesData)
        });
    }

    /**
     * Check if a cedula already exists
     */
    static async checkCedulaExists(cedula) {
        return this.request(`/google_sheets_choferes.php?check_cedula=${encodeURIComponent(cedula)}`);
    }

    /**
     * Get Google Sheets integration stats
     */
    static async getGoogleSheetsStats() {
        return this.request('/google_sheets_choferes.php');
    }
}
// Export for use in other scripts
window.ApiService = ApiService;
