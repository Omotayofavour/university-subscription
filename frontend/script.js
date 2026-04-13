let currentStudent = null;
// Buttons
const registerBtn = document.getElementById("showRegister");
const loginBtn = document.getElementById("showLogin");

//auto fill
window.addEventListener("load", () => {
    document.querySelectorAll("input").forEach(input => {
        input.value = "";
    });
});

// Reuse your showForm function
function showForm(formId){
    const forms = ["registerForm","loginForm","resetPasswordForm"];
    forms.forEach(id=>{
        document.getElementById(id).style.display = (id === formId) ? "block" : "none";
    });
}

// Navbar buttons
document.getElementById("showLogin").addEventListener("click", () => {
    showForm("loginForm");
});

document.getElementById("showRegister").addEventListener("click", () => {
    showForm("registerForm");
});

// Links inside forms
document.getElementById("switchToRegister").addEventListener("click", e=>{
    e.preventDefault();
    showForm("registerForm");
});

document.getElementById("switchToLogin").addEventListener("click", e=>{
    e.preventDefault();
    showForm("loginForm");
});

// Forgot password
document.getElementById("forgotPasswordLink").addEventListener("click", e=>{
    e.preventDefault();
    showForm("resetPasswordForm");
});

// Back to login from reset form
document.getElementById("backToLogin").addEventListener("click", e=>{
    e.preventDefault();
    showForm("loginForm");
});
// Show/hide forms
registerBtn.addEventListener("click", () => {
    document.getElementById("registerForm").style.display = "block";
    document.getElementById("loginForm").style.display = "none";
    registerBtn.classList.add("active");
    loginBtn.classList.remove("active");
});

loginBtn.addEventListener("click", () => {
    document.getElementById("loginForm").style.display = "block";
    document.getElementById("registerForm").style.display = "none";
    loginBtn.classList.add("active");
    registerBtn.classList.remove("active");
});

// Registration
document.getElementById("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();

    if (password.length < 5 || password.length > 8) {
        return alert("Password must be between 5 and 8 characters");
    }    const dailyBudget = parseFloat(document.getElementById("dailyBudget").value);
    const slotsPerDay = parseInt(document.getElementById("slotsPerDay").value);
    const durationDays = parseInt(document.getElementById("durationDays").value);
    const startDateTime = document.getElementById("startDateTime").value; // ⭐ ADDED

    if (!name || !password || !dailyBudget || !slotsPerDay || !durationDays || !startDateTime) {
        return alert("All fields are required");
    }

    console.log("Submitting registration...", {
        name,
        dailyBudget,
        slotsPerDay,
        durationDays,
        startDateTime
    });

    try {
        const res = await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name,
                email,
                password,
                dailyBudget,
                slotsPerDay,
                durationDays,
                startDateTime // ⭐ FIXED
            })
        });

        const data = await res.json();

        if (!res.ok) {
            console.error("Server error:", data);
            return alert(data.message || "Registration failed");
        }

        console.log("Response:", data);
        alert(data.message);

        if (data.student) {
            // Hide form
            document.getElementById("registerForm").style.display = "none";
            registerBtn.classList.remove("active");

            // Redirect to WhatsApp for payment
            const adminNumber = "2349130663348";
            const message = encodeURIComponent(
                `Hi, I just registered for the subscription platform.
Name: ${name}
Daily Budget: ${dailyBudget}
Slots per Day: ${slotsPerDay}
Duration: ${durationDays} days
Start: ${startDateTime}
Please confirm payment.`
            );

            window.open(`https://wa.me/${adminNumber}?text=${message}`, "_blank");
        }

    } catch (err) {
        console.error("Fetch error:", err);
        alert("Something went wrong. Check console.");
    }
});


// Login
document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const identifier = document.getElementById("identifier").value.trim();
    const password = document.getElementById("loginPassword").value.trim();

    if (!identifier || !password)
        return alert("Enter email/username and password");

    try {
        const res = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ identifier, password })
        });

        const data = await res.json();

        if (!res.ok)
            return alert(data.message || "Login failed");

        if (data.student.status === "pending")
            return alert("Your account is pending approval.");

        if (data.student.status === "declined")
            return alert("Your account has been declined.");

        localStorage.setItem("studentToken", data.token);
        window.location.href = "/dashboard.html";

    } catch (err) {
        console.error("LOGIN ERROR:", err);
        alert("Login system error. Check console.");
    }
});


//2️⃣ Helper function for daily refresh + rollover
function refreshSlots(student) {
    const now = new Date();
    const last = new Date(student.lastSlotRefresh);

    // Only refresh if a new day started
    if (now.toDateString() !== last.toDateString()) {
        const unused = student.slotsRemainingToday; // leftover from yesterday
        student.slotsRemainingToday = student.slotsPerDay + unused; // add rollover
        student.lastSlotRefresh = now.toISOString();
    }
}



// Use slot
// Use slot (SECURE VERSION)
document.getElementById("useSlotBtn").addEventListener("click", async () => {
    const token = localStorage.getItem("studentToken");
    if (!token) return alert("Please login first");

    try {
        const res = await fetch("/api/use-slot", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            }
        });

        const data = await res.json();
        if (!res.ok) return alert(data.message);

        document.getElementById("slotInfo").innerText =
            `Slots Remaining Today: ${data.slotsRemainingToday}`;

        alert(data.message);
    } catch (err) {
        console.error("Fetch error:", err);
        alert("Something went wrong while using slot.");
    }
});

