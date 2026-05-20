<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

$conn = new mysqli("localhost", "root", "", "sanitizer_system");

if ($conn->connect_error) {
    echo json_encode(["success" => false, "message" => "Database failed"]);
    exit;
}

$sql = "SELECT id, activity_description, distance_cm, status, created_at 
        FROM activity_logs 
        ORDER BY id DESC";

$result = $conn->query($sql);

if (!$result) {
    echo json_encode(["success" => false, "message" => $conn->error]);
    exit;
}

$logs = [];

while ($row = $result->fetch_assoc()) {
    $logs[] = $row;
}

echo json_encode([
    "success" => true,
    "logs" => $logs
]);

$conn->close();
?>