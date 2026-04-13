
// ================================
// Student Dashboard JS
// ================================

// Get token from localStorage
const token = localStorage.getItem("studentToken");

if(!token){
   alert("Please login first");
   window.location.href="/student.html";
}

// Load dashboard data for student
async function loadDashboard() {
    try {
        // Fetch student data AND refresh slots automatically
        const res = await fetch("/api/student/refresh-slots", {
            headers: { Authorization: "Bearer " + token }
        });

        const data = await res.json();

        if (data.message) {
            alert(data.message);
            return;
        }

        // Check if account is pending approval
        if (data.status === "pending") {
            alert("Your account is still pending approval. You cannot access the dashboard yet.");
            window.location.href = "/student.html";
            return;
        }

        // Save current student info
        window.currentStudent = data;

        const now = new Date();
        const startDate = new Date(data.startDateTime);

        // If subscription hasn't started yet
        if (startDate > now) {
            document.getElementById("studentInfo").innerHTML = `
                <p><strong>Name:</strong> ${data.name}</p>
                <p><strong>Status:</strong> ${data.status}</p>
                <p><strong>Subscription starts on:</strong> ${startDate.toLocaleString()}</p>
            `;

            document.getElementById("slotsContainer").innerHTML = `
                <p>Your subscription will start on <strong>${startDate.toLocaleString()}</strong>. Slots will be available from that date.</p>
            `;

            document.getElementById("slotInfo").innerHTML = "";
            document.getElementById("slotCountdown").innerText = "";
            return; // stop further processing
        }

        // Subscription started → continue normal dashboard
        startSlotCountdown(new Date(data.lastSlotRefresh));

        // Show student info including slots
        document.getElementById("studentInfo").innerHTML = `
            <p><strong>Name:</strong> ${data.name}</p>
            <p><strong>Status:</strong> ${data.status}</p>
            <p><strong>Start Date:</strong> ${startDate.toLocaleString()}</p>
            <p><strong>Slots Remaining Today:</strong> ${data.slotsRemainingToday}</p>
            <p><strong>Total Slots Remaining:</strong> ${data.totalSlotsRemaining}</p>
        `;

        // Render slot buttons dynamically
        renderSlots(data.slotsRemainingToday);

        // Render last 3 days of history
        renderHistory(data.history);

    } catch (err) {
        console.error("Dashboard load error:", err);
        alert("Failed to load dashboard. Check console.");
    }
}
// Render slot buttons dynamically
async function generateCode(slotNumber) {
    if (!window.currentStudent) return alert("Student not loaded");

    const res = await fetch("/api/student/generate-code", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token
        }
    });

    const data = await res.json();
    if (data.code) {
        alert(`Slot ${slotNumber} code: ${data.code}`);

        // Refresh dashboard after generating a code (includes updated slots)
        loadDashboard();
    } else {
        alert(data.message);
    }
}

function renderSlots(count) {
    const container = document.getElementById("slotsContainer");
    container.innerHTML = "";

    for (let i = 0; i < count; i++) {
        const btn = document.createElement("button");
        btn.innerText = `Generate Slot Code ${i + 1}`;
        btn.onclick = async () => {
    btn.disabled = true;
    await generateCode(i + 1);
    btn.disabled = false;
};
        container.appendChild(btn);
    }

    if (count === 0) {
        container.innerHTML = "<p>No slots remaining today</p>";
    }
}


//history
function renderHistory(history) {
    const container = document.getElementById("history");
    container.innerHTML = "";

    if (!history || history.length === 0) {
        container.innerHTML = "<p>No usage history yet.</p>";
        return;
    }

    // Filter history to last 3 days
    const THREE_DAYS = 3 * 24 * 60 * 60 * 1000; // in milliseconds
    const now = Date.now();

    const recentHistory = history.filter(entry => {
        return now - new Date(entry.date).getTime() <= THREE_DAYS;
    });

    if (recentHistory.length === 0) {
        container.innerHTML = "<p>No usage history in the last 3 days.</p>";
        return;
    }

    // Render newest first
    recentHistory.slice().reverse().forEach(entry => {
        const div = document.createElement("div");

        div.innerHTML = `
            <strong>Date:</strong> ${new Date(entry.date).toLocaleString()} <br>
            <strong>Amount:</strong> ₦${entry.amount} <br>
            <strong>Code:</strong> ${entry.code || "—"} <br>
            <strong>Status:</strong> ${entry.used ? "Redeemed" : "Generated"}
            ${entry.restaurant ? `<br><strong>Restaurant:</strong> ${entry.restaurant}` : ""}
        `;

        container.appendChild(div);
    });
}


// Logout button
document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("studentToken"); // clear token
    window.location.href = "/student.html"; // redirect to login page
});

// Manage dashboard auto-refresh safely
let dashboardInterval;

function initDashboard() {
    loadDashboard();              // initial load
    clearInterval(dashboardInterval);  // clear any existing interval
    dashboardInterval = setInterval(loadDashboard, 10000); // auto-refresh every 10s
}

// Initialize dashboard
initDashboard();

// Countdown for next slot refresh
function startSlotCountdown(lastRefresh) {
    const countdownEl = document.getElementById("slotCountdown");

    // If current student is not loaded, exit
    if (!window.currentStudent) return;

    const now = new Date();
    const startDate = new Date(window.currentStudent.startDateTime);

    // If subscription hasn't started yet
    if (startDate > now) {
        countdownEl.innerText = `Slots available from ${startDate.toLocaleString()}`;
        countdownEl.classList.add("expired");
        return;
    }

    function updateCountdown() {
        const now = new Date();
        const nextRefresh = new Date(lastRefresh);
        nextRefresh.setDate(nextRefresh.getDate() + 1); // next day
        nextRefresh.setHours(0, 0, 0, 0); // midnight

        const diff = nextRefresh - now; // ms remaining

        if (diff <= 0) {
            countdownEl.innerText = "Slots refreshed!";
            countdownEl.classList.remove("expired");
            clearInterval(intervalId);
            loadDashboard(); // refresh dashboard when new day starts
            return;
        }

        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        countdownEl.innerText = `Next slot refresh in ${hours}h ${minutes}m ${seconds}s`;
        countdownEl.classList.remove("expired");
    }

    updateCountdown(); // initial call
    const intervalId = setInterval(updateCountdown, 1000); // update every second
}