// Check if admin is logged in
if(localStorage.getItem("adminToken") !== "secureAdminToken123"){
    alert("Please login as admin first");
    window.location.href = "/admin-login.html";
}

document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("adminToken");
    window.location.href = "/admin-login.html";
});

//download excell
document.getElementById("downloadBtn").addEventListener("click", async () => {
    const res = await fetch("/api/students");
    const students = await res.json();

    let csvContent = "Name,Daily Budget,Slots/Day,Duration,Slots Remaining Today,Total Slots,Status\n";

    students.forEach(s => {
        csvContent += `${s.name},${s.dailyBudget},${s.slotsPerDay},${s.durationDays},${s.slotsRemainingToday},${s.totalSlotsRemaining},${s.status}\n`;
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "students_data.csv";
    link.click();
});


// Fetch all students and display
async function loadStudents() {
    const res = await fetch("/api/students");
    const students = await res.json();

    const tbody = document.querySelector("#studentsTable tbody");
    tbody.innerHTML = "";

    students.forEach(student => {
        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td>${student.name}</td>
            <td>${student.dailyBudget}</td>
            <td>${student.slotsPerDay}</td>
            <td>${student.durationDays}</td>
            <td>${student.slotsRemainingToday}</td>
            <td>${student.totalSlotsRemaining}</td>
            <td>${new Date(student.startDateTime).toLocaleString()}</td>
            <td class="status-${student.status}">${student.status}</td>
            <td>
                ${
                    student.status === "pending" ? `
                        <button class="approve" onclick="updateStatus(${student.id}, 'active')">Approve</button>
                        <button class="decline" onclick="updateStatus(${student.id}, 'declined')">Decline</button>
                    ` : student.status === "active" ? `
                        <button class="decline" onclick="updateStatus(${student.id}, 'declined')">Decline</button>
                    ` : `
                        <button class="approve" onclick="updateStatus(${student.id}, 'active')">Approve</button>
                    `
                }
            </td>
        `;

        tbody.appendChild(tr);
    });
}

// Update student status dynamically
async function updateStatus(id, status) {
    const confirmMsg = status === "active" ? 
        "Are you sure you want to approve this student?" :
        "Are you sure you want to decline this student?";

    if (!confirm(confirmMsg)) return; // confirmation dialog

    const res = await fetch(`/api/students/${id}/${status === "active" ? "approve" : "decline"}`, {
        method: "POST"
    });

    const data = await res.json();
    alert(data.message);

    loadStudents(); // refresh table
}

// Initial load
loadStudents();



// --------------------
// Load Redemptions
// --------------------
async function loadRedemptions() {
    const res = await fetch("/api/admin/redemptions");
    const redemptions = await res.json();

    const tbody = document.querySelector("#redemptionsTable tbody");
    tbody.innerHTML = "";

    redemptions.forEach(r => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${r.student}</td>
            <td>${r.code}</td>
            <td>${r.restaurant}</td>
            <td>${new Date(r.date).toLocaleString()}</td>
            <td>${r.amount}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Call after loading students
loadRedemptions();


// --------------------
// Download Redemptions CSV
// --------------------
document.getElementById("downloadRedemptionsBtn").addEventListener("click", async () => {
    try {
        const res = await fetch("/api/admin/redemptions");
        const redemptions = await res.json();

        if (!redemptions.length) return alert("No redemptions to download.");

        let csvContent = "Student,Code,Restaurant,Date,Amount\n";

        redemptions.forEach(r => {
            csvContent += `${r.student},${r.code},${r.restaurant},${new Date(r.date).toLocaleString()},${r.amount}\n`;
        });

        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "redemptions_data.csv";
        link.click();

    } catch (err) {
        console.error("Error downloading redemptions:", err);
        alert("Something went wrong while downloading redemptions.");
    }
});
