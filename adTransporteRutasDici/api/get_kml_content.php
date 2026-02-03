<?php
header('Content-Type: application/xml');
header('Access-Control-Allow-Origin: *');

// Map path
$kmzPath = '../Mapa/ma.kmz';

if (!file_exists($kmzPath)) {
    http_response_code(404);
    echo "Files not found";
    exit;
}

$zip = new ZipArchive;
if ($zip->open($kmzPath) === TRUE) {
    // Usually doc.kml
    $kmlContent = $zip->getFromName('doc.kml');
    if (!$kmlContent) {
        // Try to find any .kml file
        for ($i = 0; $i < $zip->numFiles; $i++) {
            $filename = $zip->getNameIndex($i);
            if (strpos($filename, '.kml') !== false) {
                $kmlContent = $zip->getFromIndex($i);
                break;
            }
        }
    }

    $zip->close();

    if ($kmlContent) {
        echo $kmlContent;
    } else {
        http_response_code(500);
        echo "No KML found inside KMZ";
    }
} else {
    http_response_code(500);
    echo "Failed to open KMZ";
}
?>