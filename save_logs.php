<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST");
header("Content-Type: application/json");

$conn = new mysqli("localhost", "root", "", "sanitizer_system");

if ($conn->connect_error) {
    echo json_encode(["success" => false, "message" => "Database failed"]);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true);

if (!$data) {
    echo json_encode(["success" => false, "message" => "No data received"]);
    exit;
}

$distance = floatval($data["distance"] ?? 0);
$status = $data["status"] ?? "Dispensed";
$activity = $data["activity"] ?? "Hand detected and sanitizer dispensed";

$stmt = $conn->prepare("
    INSERT INTO activity_logs 
    (activity_description, distance_cm, status)  
    VALUES (?, ?, ?)
");

$stmt->bind_param("sds", $activity, $distance, $status);

if ($stmt->execute()) {
    echo json_encode(["success" => true, "message" => "Log saved"]);
} else {
    echo json_encode(["success" => false, "message" => $stmt->error]);
}

$stmt->close();
$conn->close();
?>