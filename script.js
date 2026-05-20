let ws;
let dispenseCount = 0;
let lastDetected = false;
let isLoggedOut = false;

let activityLogs = [];
let currentPage = 1;

const rowsPerPage = 10;

const SAVE_URL = "http://localhost/iot/save_logs.php";
const FETCH_URL = "http://localhost/iot/fetch_logs.php";

let detectionRange = Number(localStorage.getItem("detectionRange")) || 10;

window.onload = function () {
    loadSettings();
    applyAppearance();

    let loggedIn = localStorage.getItem("loggedIn");

    if (loggedIn === "true") {
        document.getElementById("loginPage").style.display = "none";
        document.getElementById("mainSystem").style.display = "block";

        fetchLogsFromDatabase();
        connectWebSocket();
    }

    document.getElementById("username").addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
            login();
        }
    });

    document.getElementById("password").addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
            login();
        }
    });
};

function login() {
    let username = document.getElementById("username").value;
    let password = document.getElementById("password").value;

    if (username === "admin" && password === "admin123") {
        isLoggedOut = false;

        localStorage.setItem("loggedIn", "true");

        document.getElementById("loginPage").style.display = "none";
        document.getElementById("mainSystem").style.display = "block";

        fetchLogsFromDatabase();
        connectWebSocket();

    } else {
        document.getElementById("loginError").innerText =
            "Invalid username or password.";
    }
}

function logout() {
    isLoggedOut = true;

    localStorage.removeItem("loggedIn");

    document.getElementById("mainSystem").style.display = "none";
    document.getElementById("loginPage").style.display = "flex";

    document.getElementById("username").value = "";
    document.getElementById("password").value = "";

    if (ws) {
        ws.close();
        ws = null;
    }
}

function showSection(sectionId, element) {
    document.querySelectorAll(".section").forEach(section => {
        section.classList.remove("active");
    });

    document.getElementById(sectionId).classList.add("active");

    document.querySelectorAll(".sidebar a").forEach(link => {
        link.classList.remove("active");
    });

    element.classList.add("active");
}

/* DEVICE SETTINGS */
function loadSettings() {
    let savedDeviceName = localStorage.getItem("deviceName") || "Automatic Hand Sanitizer";
    let savedRange = Number(localStorage.getItem("detectionRange")) || 10;
    let savedNotification = localStorage.getItem("notification") || "Enabled";

    detectionRange = savedRange;

    document.getElementById("deviceNameInput").value = savedDeviceName;
    document.getElementById("rangeInput").value = savedRange;
    document.getElementById("notificationInput").value = savedNotification;

    document.getElementById("rangeDisplayDashboard").innerText = savedRange;
    document.getElementById("rangeDisplayMonitoring").innerText = savedRange;

    document.getElementById("systemTitle").innerText =
        savedDeviceName + " Dashboard";
}

function saveSettings() {
    let deviceName = document.getElementById("deviceNameInput").value.trim();
    let newRange = Number(document.getElementById("rangeInput").value);
    let notification = document.getElementById("notificationInput").value;

    if (deviceName === "") {
        alert("Please enter a device name.");
        return;
    }

    if (newRange <= 0 || isNaN(newRange)) {
        alert("Please enter a valid detection range.");
        return;
    }

    localStorage.setItem("deviceName", deviceName);
    localStorage.setItem("detectionRange", newRange);
    localStorage.setItem("notification", notification);

    detectionRange = newRange;

    document.getElementById("rangeDisplayDashboard").innerText = detectionRange;
    document.getElementById("rangeDisplayMonitoring").innerText = detectionRange;

    document.getElementById("systemTitle").innerText =
        deviceName + " Dashboard";

    alert("Device settings saved successfully!");
}

/* APPEARANCE SETTINGS */
function saveAppearance() {
    let themeMode = document.getElementById("themeMode").value;
    let themeColor = document.getElementById("themeColor").value;
    let dashboardLayout = document.getElementById("dashboardLayout").value;

    localStorage.setItem("themeMode", themeMode);
    localStorage.setItem("themeColor", themeColor);
    localStorage.setItem("dashboardLayout", dashboardLayout);

    applyAppearance();

    alert("Appearance settings saved successfully!");
}

function applyAppearance() {
    let themeMode = localStorage.getItem("themeMode") || "light";
    let themeColor = localStorage.getItem("themeColor") || "blue";
    let dashboardLayout = localStorage.getItem("dashboardLayout") || "default";

    document.body.classList.remove(
        "dark-mode",
        "green-theme",
        "purple-theme",
        "compact-mode"
    );

    if (themeMode === "dark") {
        document.body.classList.add("dark-mode");
    }

    if (themeColor === "green") {
        document.body.classList.add("green-theme");
    }

    if (themeColor === "purple") {
        document.body.classList.add("purple-theme");
    }

    if (dashboardLayout === "compact") {
        document.body.classList.add("compact-mode");
    }

    if (document.getElementById("themeMode")) {
        document.getElementById("themeMode").value = themeMode;
    }

    if (document.getElementById("themeColor")) {
        document.getElementById("themeColor").value = themeColor;
    }

    if (document.getElementById("dashboardLayout")) {
        document.getElementById("dashboardLayout").value = dashboardLayout;
    }
}

/* WEBSOCKET */
function connectWebSocket() {
    if (
        ws &&
        (ws.readyState === WebSocket.OPEN ||
        ws.readyState === WebSocket.CONNECTING)
    ) {
        return;
    }

    ws = new WebSocket("ws://127.0.0.1:6789");

    ws.onopen = function () {
        document.getElementById("status").innerText = "🟢 Connected";

        document.getElementById("connectionStatus").innerText = "Connected";
        document.getElementById("connectionStatus").className = "badge green";
    };

    ws.onmessage = function (event) {
        try {
            const data = JSON.parse(event.data);
            const distance = Number(data.distance);

            if (distance > 0 && distance <= detectionRange) {
                document.getElementById("distance").innerText =
                    distance.toFixed(1);

                document.getElementById("status").innerText =
                    "🟢 Hand Detected";

                document.getElementById("sensorStatus").innerText =
                    "Hand Detected";

                document.getElementById("sensorStatus").className =
                    "badge green";

                document.getElementById("servoStatus").innerText =
                    "Dispensing";

                document.getElementById("servoStatus").className =
                    "badge green";

                if (!lastDetected) {
                    dispenseCount++;

                    document.getElementById("dispenseCount").innerText =
                        dispenseCount;

                    saveLogToDatabase(distance, "Dispensed");
                }

                lastDetected = true;

            } else {
                document.getElementById("distance").innerText = "--";

                document.getElementById("status").innerText = "⚪ Idle";

                document.getElementById("sensorStatus").innerText =
                    "No Hand Detected";

                document.getElementById("sensorStatus").className =
                    "badge gray";

                document.getElementById("servoStatus").innerText =
                    "Idle";

                document.getElementById("servoStatus").className =
                    "badge gray";

                lastDetected = false;
            }

        } catch (e) {
            console.error("Message error:", e);
        }
    };

    ws.onclose = function () {
        document.getElementById("status").innerText =
            "⚪ Reconnecting...";

        document.getElementById("connectionStatus").innerText =
            "Disconnected";

        document.getElementById("connectionStatus").className =
            "badge red";

        ws = null;

        if (!isLoggedOut) {
            setTimeout(connectWebSocket, 3000);
        }
    };

    ws.onerror = function () {
        document.getElementById("status").innerText =
            "⚪ Connection Error";
    };
}

/* DATABASE LOGS */
function saveLogToDatabase(distance, status) {
    fetch(SAVE_URL, {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            distance: distance,
            status: status,
            activity: "Hand detected and sanitizer dispensed"
        })
    })
    .then(response => response.text())
    .then(text => {
        console.log("RAW RESPONSE:", text);

        try {
            const data = JSON.parse(text);

            if (data.success) {
                setTimeout(() => {
                    fetchLogsFromDatabase();
                }, 300);
            } else {
                console.error("Save failed:", data.message);
            }

        } catch (e) {
            console.error("JSON Error:", e);
            console.log("Returned:", text);
        }
    })
    .catch(error => {
        console.error("Save error:", error);
    });
}

function fetchLogsFromDatabase() {
    fetch(FETCH_URL)
    .then(response => response.text())
    .then(text => {
        console.log("FETCH RAW:", text);

        try {
            const data = JSON.parse(text);

            if (data.success) {
                activityLogs = data.logs || [];

                dispenseCount = activityLogs.length;

                document.getElementById("dispenseCount").innerText =
                    dispenseCount;

                currentPage = 1;

                renderActivityTable();

            } else {
                console.error("Fetch failed:", data.message);
            }

        } catch (e) {
            console.error("JSON Parse Error:", e);
            console.log("Returned text:", text);
        }
    })
    .catch(error => {
        console.error("Fetch logs error:", error);
    });
}

function renderActivityTable() {
    let table = document.getElementById("activityTable");
    let pagination = document.querySelector(".pagination");

    if (!table || !pagination) return;

    table.innerHTML = "";

    if (activityLogs.length === 0) {
        table.innerHTML =
            `<tr><td colspan="5">No activity yet</td></tr>`;

        pagination.style.display = "none";
        return;
    }

    pagination.style.display =
        activityLogs.length > rowsPerPage ? "flex" : "none";

    let start = (currentPage - 1) * rowsPerPage;
    let end = start + rowsPerPage;
    let pageData = activityLogs.slice(start, end);

    pageData.forEach((log, index) => {
        table.innerHTML += `
            <tr>
                <td>${start + index + 1}</td>
                <td>${log.activity_description ?? log.activity ?? ""}</td>
                <td>${log.distance_cm ?? log.distance ?? ""} cm</td>
                <td>
                    <span class="badge green">
                        ${log.status ?? ""}
                    </span>
                </td>
                <td>
                    ${log.created_at ?? log.dispensed_at ?? ""}
                </td>
            </tr>
        `;
    });

    let totalPages = Math.ceil(activityLogs.length / rowsPerPage);

    document.getElementById("pageInfo").innerText =
        `Page ${currentPage} of ${totalPages}`;
}

function nextPage() {
    let totalPages = Math.ceil(activityLogs.length / rowsPerPage);

    if (currentPage < totalPages) {
        currentPage++;
        renderActivityTable();
    }
}

function prevPage() {
    if (currentPage > 1) {
        currentPage--;
        renderActivityTable();
    }
}