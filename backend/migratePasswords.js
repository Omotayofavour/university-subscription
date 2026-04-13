// migratePasswords.js
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcrypt");

const studentsFile = path.join(__dirname, "data", "students.json");

// Helper
function readStudents() {
    if (!fs.existsSync(studentsFile)) return [];
    return JSON.parse(fs.readFileSync(studentsFile, "utf-8"));
}

function writeStudents(data) {
    fs.writeFileSync(studentsFile, JSON.stringify(data, null, 2));
}

// Migrate plain passwords
(async () => {
    const students = readStudents();
    let count = 0;

    for (let s of students) {
        if (!s.password.startsWith("$2b$")) { // bcrypt hashes start with $2b$
            s.password = await bcrypt.hash(s.password, 10);
            count++;
        }
    }

    writeStudents(students);
    console.log(`Migrated ${count} plain-text passwords to bcrypt!`);
})();