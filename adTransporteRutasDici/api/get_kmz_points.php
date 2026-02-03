<?php
header('Content-Type: application/json');

// First try to get locations from the cached file
$locationsFile = '../locations.json';
if (file_exists($locationsFile)) {
    $locations = json_decode(file_get_contents($locationsFile), true);
    if ($locations) {
        echo json_encode(['success' => true, 'points' => $locations]);
        exit;
    }
}

// Fallback to extracting from KMZ if locations.json doesn't exist
$kmzPath = '../Mapa/ma.kmz';

if (!file_exists($kmzPath)) {
    http_response_code(404);
    echo json_encode(['error' => 'KMZ file not found']);
    exit;
}

$points = [];

$zip = new ZipArchive;
if ($zip->open($kmzPath) === TRUE) {
    // KML is usually named doc.kml inside KMZ
    $kmlContent = $zip->getFromName('doc.kml');
    
    // If not found, try to find any .kml file
    if ($kmlContent === false) {
        for ($i = 0; $i < $zip->numFiles; $i++) {
            $filename = $zip->getNameIndex($i);
            if (pathinfo($filename, PATHINFO_EXTENSION) === 'kml') {
                $kmlContent = $zip->getFromIndex($i);
                break;
            }
        }
    }
    
    $zip->close();
    
    if ($kmlContent) {
        try {
            $xml = new SimpleXMLElement($kmlContent);
            
            // Check if this is a NetworkLink (Google Maps export)
            $networkLinks = $xml->xpath('//NetworkLink');
            if (!empty($networkLinks)) {
                $href = (string)$networkLinks[0]->Link->href;
                if ($href) {
                    // Fetch the actual KML from Google Maps
                    $actualKmlContent = file_get_contents($href);
                    if ($actualKmlContent) {
                        // Save as temporary KMZ file and extract
                        $tempFile = tempnam(sys_get_temp_dir(), 'google_map') . '.kmz';
                        file_put_contents($tempFile, $actualKmlContent);
                        
                        $tempZip = new ZipArchive;
                        if ($tempZip->open($tempFile) === TRUE) {
                            $actualKml = $tempZip->getFromName('doc.kml');
                            if ($actualKml === false) {
                                for ($i = 0; $i < $tempZip->numFiles; $i++) {
                                    $filename = $tempZip->getNameIndex($i);
                                    if (pathinfo($filename, PATHINFO_EXTENSION) === 'kml') {
                                        $actualKml = $tempZip->getFromIndex($i);
                                        break;
                                    }
                                }
                            }
                            $tempZip->close();
                            
                            if ($actualKml) {
                                $xml = new SimpleXMLElement($actualKml);
                            }
                        }
                        unlink($tempFile);
                    }
                }
            }
            
            // Search for Placemarks
            $placemarks = $xml->xpath('//*[local-name()="Placemark"]');

            foreach ($placemarks as $placemark) {
                $name = (string)$placemark->name;
                
                // Look for Point coordinates
                $coordinates = $placemark->xpath('.//*[local-name()="coordinates"]');
                
                if (!empty($coordinates)) {
                    $coords = trim((string)$coordinates[0]);
                    $parts = explode(',', $coords);
                    
                    if (count($parts) >= 2) {
                        $lng = (float)$parts[0];
                        $lat = (float)$parts[1];
                        
                        $points[] = [
                            'name' => $name,
                            'lat' => $lat,
                            'lng' => $lng
                        ];
                    }
                }
            }
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['error' => 'Error parsing KML XML: ' . $e->getMessage()]);
            exit;
        }
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'No KML file found inside KMZ']);
        exit;
    }
} else {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to open KMZ archive']);
    exit;
}

echo json_encode(['success' => true, 'points' => $points]);
?>
