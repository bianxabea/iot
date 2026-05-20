<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

$conn = new mysqli("localhost", "root", "", "sanitizer_system");

if ($conn->connect_error) {
    echo json_encode(["success" => false, "message" => "Database connection failed"]);
    exit;
}

$logs = [];
$resultLogs = $conn->query("SELECT * FROM activity_logs ORDER BY id DESC LIMIT 10");

if ($resultLogs) {
    while ($row = $resultLogs->fetch_assoc()) {
        $logs[] = $row;
    }
}

echo json_encode([
    "success" => true,
    "logs" => $logs
]);

$conn->close();
?>