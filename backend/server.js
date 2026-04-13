// backend/server.js
const express = require("express");
const cors = require("cors"); // require cors AFTER express is loaded
const fs = require("fs");
const path = require("path");
const bodyParser = require("body-parser");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const bcrypt = require("bcrypt");

const app = express(); // ← initialize app first

app.use(cors()); // now this works
app.use(bodyParser.json());
const PORT = process.env.PORT || 5000;

const authenticateStudent = require("./middleware/authStudent");

// Parse JSON body
app.use(bodyParser.json());

// Serve frontend files
app.use(express.static(path.join(__dirname, "../frontend")));

// JSON file storage
const studentsFile = path.join(__dirname, "data", "students.json");

// Helper to read/write JSON
function readStudents() {
    if (!fs.existsSync(studentsFile)) return [];
    return JSON.parse(fs.readFileSync(studentsFile, "utf-8"));
}

function writeStudents(data) {
    fs.writeFileSync(studentsFile, JSON.stringify(data, null, 2));
}


// --------------------
// Refresh daily slots for a student (rollover included)
// --------------------
function refreshSlots(student) {
    const now = new Date();
    const lastRefresh = student.lastSlotRefresh ? new Date(student.lastSlotRefresh) : null;

    // Only refresh if last refresh is not today
    if (!lastRefresh || lastRefresh.toDateString() !== now.toDateString()) {
        const unusedSlots = student.slotsRemainingToday || 0;
        const newSlots = student.slotsPerDay + unusedSlots;

        student.slotsRemainingToday = newSlots > 0 ? newSlots : student.slotsPerDay;
        student.lastSlotRefresh = now.toISOString();
    }
}

// Refresh daily slots and return updated student info
app.get("/api/student/refresh-slots", authenticateStudent, (req, res) => {
    const students = readStudents();
    const student = students.find(s => s.id === req.user.id);

    if (!student) return res.status(404).json({ message: "Student not found" });

    // Refresh daily slots
    refreshSlots(student);

    writeStudents(students);

    res.json(student);
});

// --------------------
// Student routes
// --------------------

// Register student
app.post("/api/register", async (req, res) => {
    const { name, email, password, dailyBudget, slotsPerDay, durationDays, startDateTime } = req.body;

    if (!name || !password || !dailyBudget || !slotsPerDay || !durationDays || !startDateTime) {
        return res.status(400).json({ message: "All fields required" });
    }

    if (password.length < 5 || password.length > 8) {
    return res.status(400).json({ message: "Password must be between 5 and 8 characters" });
}

    const students = readStudents();

    // Check for duplicate username
    if (students.find(s => s.name && s.name.toLowerCase() === name.toLowerCase())) {
        return res.status(400).json({ message: "Username already exists" });
    }

    // ✅ Check for duplicate email
    if (students.find(s => s.email && s.email.toLowerCase() === email.toLowerCase())) {
        return res.status(400).json({ message: "Email already registered" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const newStudent = {
        id: Date.now(),
        name,
        email,
        password: hashedPassword, // ✅ hashed password
        dailyBudget: parseFloat(dailyBudget),
        slotsPerDay: parseInt(slotsPerDay),
        perSlotAmount: parseFloat(dailyBudget) / parseInt(slotsPerDay),
        durationDays: parseInt(durationDays),
        slotsRemainingToday: parseInt(slotsPerDay),
        totalSlotsRemaining: parseInt(slotsPerDay) * parseInt(durationDays),
        history: [],
        status: "pending",
        startDateTime: new Date(startDateTime),
        lastSlotRefresh: new Date().toISOString()
    };

    students.push(newStudent);
    writeStudents(students);

    const { password: _, ...studentWithoutPassword } = newStudent;

    res.json({
        message: "Registered successfully! Please contact admin for payment.",
        student: studentWithoutPassword
    });
});

///Registered successfully! Please contact admin for payment.

app.post("/api/login", async (req, res) => {
    const { identifier, password } = req.body;
    const students = readStudents();

    // Find student by username OR email
    const student = students.find(s =>
        (s.name && s.name.toLowerCase() === identifier.toLowerCase()) ||
        (s.email && s.email.toLowerCase() === identifier.toLowerCase())
    );

    if (!student)
        return res.status(400).json({ message: "Invalid credentials" });

    try {
        const match = await bcrypt.compare(password, student.password);
        if (!match)
            return res.status(400).json({ message: "Invalid credentials" });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server error" });
    }

    if (student.status !== "active")
        return res.status(403).json({
            message: "Your account is not yet approved by admin."
        });

    const token = jwt.sign(
        { id: student.id, name: student.name },
        "SECRET123",
        { expiresIn: "7d" }
    );

    res.json({ student, token });
});

app.get("/api/student/me", authenticateStudent, (req, res) => {
    const students = readStudents();
    const student = students.find(s => s.id === req.user.id);

    if (!student)
        return res.status(404).json({ message: "Student not found" });

    res.json(student);
});


// ⭐ GET CURRENT LOGGED-IN STUDENT INFO
// Generate a unique slot code for a student



// Use a meal slot
// Use a meal slot (SECURE VERSION)
// Use a meal slot
app.post("/api/use-slot", (req, res) => {
    res.status(410).json({
        message: "Deprecated endpoint. Slots are now deducted only when generating a code."
    });
});

// Generate random slot code
app.post("/api/student/generate-code", authenticateStudent, (req, res) => {
    const students = readStudents();
    const student = students.find(s => s.id === req.user.id);

    if (!student)
        return res.status(404).json({ message: "Student not found" });

    refreshSlots(student); // ⭐ REFRESH BEFORE GENERATING CODE

    if (student.status !== "active")
        return res.status(403).json({ message: "Not active" });

    if (student.slotsRemainingToday <= 0)
        return res.status(400).json({ message: "No slots left" });

    // Generate random code (6 characters)
    const code = Math.random().toString(36).slice(2, 6).padEnd(4, "X").toUpperCase();

    // Save code in student's history with "used: false"
    student.history.push({
        date: new Date().toISOString(),
        code,
        used: false,
        amount: student.perSlotAmount
    });

    // Deduct a slot
    student.slotsRemainingToday -= 1;
    student.totalSlotsRemaining -= 1;

    writeStudents(students);

    res.json({ code, message: "Slot code generated successfully" });
});


// --------------------
// Admin routes
// --------------------

// Get all students
app.get("/api/students", (req, res) => {
    res.json(readStudents());
});


// Approve student
app.post("/api/students/:id/approve", (req, res) => {
    const students = readStudents();
    const student = students.find(s => s.id == req.params.id);

    if (!student)
        return res.status(400).json({ message: "Student not found" });

    student.status = "active";
    writeStudents(students);

    res.json({ message: `${student.name} approved.` });
});


// Decline student
app.post("/api/students/:id/decline", (req, res) => {
    const students = readStudents();
    const student = students.find(s => s.id == req.params.id);

    if (!student)
        return res.status(400).json({ message: "Student not found" });

    student.status = "declined";
    writeStudents(students);

    res.json({ message: `${student.name} declined.` });
});


// Change status anytime
app.post("/api/update-status", (req, res) => {
    const { id, status } = req.body;
    const students = readStudents();

    const student = students.find(s => s.id == id);
    if (!student)
        return res.status(404).json({ message: "Student not found" });

    student.status = status;
    writeStudents(students);

    res.json({ message: "Status updated successfully" });
});


// --------------------
// Admin login
// --------------------

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "password123";

app.post("/api/admin/login", (req, res) => {
    const { username, password } = req.body;

    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        return res.json({ success: true, token: "secureAdminToken123" });
    }

    res.json({ success: false, message: "Invalid username or password" });
});


// --------------------
// Root route
// --------------------
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend/index.html"));
});


// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});



// --- Restaurants=============================================================================================================================== ---
const restaurants = [
    { id: 1, name: "Restaurant A", username: "restA", password: "passA" },
    { id: 2, name: "Restaurant B", username: "restB", password: "passB" },
    { id: 3, name: "Restaurant C", username: "restC", password: "passC" },
    // ... up to 10 restaurants
];

// Restaurant login
app.post("/api/restaurant/login", (req, res) => {
    const { username, password } = req.body;
    const restaurant = restaurants.find(r => r.username === username && r.password === password);

    if (!restaurant) return res.status(400).json({ message: "Invalid credentials" });

    // For simplicity, use a token (could be JWT)
    const token = `restToken-${restaurant.id}`;
    res.json({ success: true, restaurant, token });
});

// Middleware to authenticate restaurant
function authenticateRestaurant(req, res, next) {
    const auth = req.headers["authorization"];
    if (!auth) return res.status(401).json({ message: "No auth token" });

    const token = auth.replace("Bearer ", "");
    const restaurant = restaurants.find(r => token === `restToken-${r.id}`);
    if (!restaurant) return res.status(401).json({ message: "Invalid token" });

    req.restaurant = restaurant;
    next();
}

// Redeem student slot
app.post("/api/restaurant/redeem", authenticateRestaurant, (req, res) => {
    const { studentName, code } = req.body;

    if (!studentName || !code) return res.status(400).json({ message: "Student name and code required" });

    const students = readStudents();
    const student = students.find(s => s.name.toLowerCase() === studentName.toLowerCase());
    if (!student) return res.status(404).json({ message: "Student not found" });

    const slot = student.history.find(h => h.code === code);
    if (!slot) return res.status(400).json({ message: "Invalid code" });
    if (slot.used) return res.status(400).json({ message: "Code already redeemed" });

    // Mark slot as used and assign restaurant
    slot.used = true;
    slot.restaurant = req.restaurant.name;


    writeStudents(students);

    res.json({ message: `Slot redeemed for ${student.name} at ${req.restaurant.name}` });
});

// Optional: get all redemptions for this restaurant
app.get("/api/restaurant/history", authenticateRestaurant, (req, res) => {
    const students = readStudents();
    const redemptions = [];

    students.forEach(s => {
        s.history.forEach(h => {
            if (h.used && h.restaurant === req.restaurant.name) {
                redemptions.push({
                    student: s.name,
                    code: h.code,
                    date: h.date,
                    amount: h.amount
                });
            }
        });
    });

    res.json(redemptions);
});


//admin=============================================================================================================
// Get all redemptions (for admin)
app.get("/api/admin/redemptions", (req, res) => {
    const students = readStudents();
    const allRedemptions = [];

    students.forEach(student => {
        student.history.forEach(slot => {
            if (slot.used && slot.restaurant) {
                allRedemptions.push({
                    student: student.name,
                    code: slot.code,
                    restaurant: slot.restaurant,
                    date: slot.date,
                    amount: slot.amount
                });
            }
        });
    });

    res.json(allRedemptions);
});


// --------------------
// Request Password Reset
// --------------------
app.post("/api/student/request-reset", (req, res) => {
    const { email } = req.body;
    const students = readStudents();
    const student = students.find(s => s.email === email);

    if (!student) return res.status(404).json({ message: "Email not found" });

    // Generate token
    const token = crypto.randomBytes(20).toString("hex");
    const expiry = Date.now() + 1000 * 60 * 30; // 30 minutes

    student.resetToken = token;
    student.resetTokenExpiry = expiry;
    writeStudents(students);

    // In production, send token by email
    // For testing, we return the token
    res.json({ message: "Password reset token generated", token });
});

// --------------------
// Reset Password
// --------------------
app.post("/api/student/reset-password", async (req, res) => {
    const { token, newPassword } = req.body;
    const students = readStudents();
    const student = students.find(s => s.resetToken === token);

    if (!student || student.resetTokenExpiry < Date.now()) {
        return res.status(400).json({ message: "Invalid or expired token" });
    }

    // Hash new password
    const hashed = await bcrypt.hash(newPassword, 10);
    student.password = hashed;

    // Clear token
    student.resetToken = null;
    student.resetTokenExpiry = null;

    writeStudents(students);

    res.json({ message: "Password has been reset successfully" });
});