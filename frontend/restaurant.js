// Check login
const token = localStorage.getItem("restaurantToken");
if (!token) {
    alert("Please login");
    window.location.href = "/restaurant-login.html";
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("restaurantToken");
    window.location.href = "/restaurant-login.html";
});

// Redeem slot
document.getElementById("redeemBtn").addEventListener("click", async () => {
    const studentName = document.getElementById("studentName").value.trim();
    const slotCode = document.getElementById("slotCode").value.trim();

    if (!studentName || !slotCode) return alert("Enter student name and code");

    try {
        const res = await fetch("/api/restaurant/redeem", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify({ studentName, code: slotCode })
        });

        const data = await res.json();
        alert(data.message);

        loadHistory();
    } catch (err) {
        console.error(err);
        alert("Redemption failed");
    }
});

// Load redemption history
async function loadHistory() {
    const res = await fetch("/api/restaurant/history", {
        headers: { "Authorization": "Bearer " + token }
    });

    const data = await res.json();
    const tbody = document.querySelector("#redemptionTable tbody");
    tbody.innerHTML = "";

    data.forEach(r => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${r.student}</td>
            <td>${r.code}</td>
            <td>${new Date(r.date).toLocaleString()}</td>
            <td>${r.amount}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Initial load
loadHistory();
