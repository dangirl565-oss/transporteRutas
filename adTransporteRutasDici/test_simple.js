// Simple test function that can be run in browser console
async function testSimpleAPI() {
    console.log("=== TESTING SIMPLE API ===");
    
    try {
        const response = await fetch('api/ruta_actions.php?action=test', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                test: 'data',
                timestamp: Date.now()
            })
        });
        
        const responseText = await response.text();
        console.log("Response status:", response.status);
        console.log("Response text:", responseText);
        
        if (responseText.includes('<br />') || responseText.includes('<html>')) {
            console.error("Server returned HTML error:");
            console.error(responseText);
            return { success: false, error: "HTML response", responseText };
        }
        
        try {
            const jsonData = JSON.parse(responseText);
            console.log("Parsed JSON:", jsonData);
            return { success: true, data: jsonData };
        } catch (parseError) {
            console.error("JSON parse error:", parseError);
            return { success: false, error: "JSON parse failed", responseText };
        }
        
    } catch (error) {
        console.error("Network error:", error);
        return { success: false, error: error.message };
    }
}

// Test the update manual times specifically
async function testUpdateManualTimes() {
    console.log("=== TESTING UPDATE MANUAL TIMES ===");
    
    try {
        const response = await fetch('api/ruta_actions.php?action=update_manual_times', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                rutaId: 1, // Use an existing route ID
                manualStartTime: Date.now() - 3600000,
                manualEndTime: Date.now(),
                editedBy: 'Test User'
            })
        });
        
        const responseText = await response.text();
        console.log("Response status:", response.status);
        console.log("Response text:", responseText);
        
        if (responseText.includes('<br />') || responseText.includes('<html>')) {
            console.error("Server returned HTML error:");
            console.error(responseText);
            
            // Try to extract the actual error message
            const errorMatch = responseText.match(/<br \/>\s*<b>([^<]+)<\/b>/);
            if (errorMatch) {
                console.error("Extracted error:", errorMatch[1]);
            }
            
            return { success: false, error: "HTML response", responseText };
        }
        
        try {
            const jsonData = JSON.parse(responseText);
            console.log("Parsed JSON:", jsonData);
            return { success: true, data: jsonData };
        } catch (parseError) {
            console.error("JSON parse error:", parseError);
            return { success: false, error: "JSON parse failed", responseText };
        }
        
    } catch (error) {
        console.error("Network error:", error);
        return { success: false, error: error.message };
    }
}

console.log("Test functions loaded. Run testSimpleAPI() or testUpdateManualTimes() in console.");