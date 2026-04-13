document.getElementById("adminLoginForm").addEventListener("submit", function(e){
    e.preventDefault();

    const username = document.getElementById("adminUsername").value;
    const password = document.getElementById("adminPassword").value;

    fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
    })
    .then(res => res.json())
    .then(data => {
        if(data.success){
            // Store token in localStorage (or sessionStorage)
            localStorage.setItem("adminToken", data.token);
            window.location.href = "/admin.html";
        } else {
            alert(data.message);
        }
    })
    .catch(err => console.error(err));
});

//see password
// Toggle admin password visibility
const togglePassword = document.querySelector(".togglePassword");
const passwordInput = document.getElementById("adminPassword");
const icon = togglePassword.querySelector("i");

togglePassword.addEventListener("click", () => {
    const type = passwordInput.getAttribute("type") === "password" ? "text" : "password";
    passwordInput.setAttribute("type", type);

    if (type === "password") {
        icon.classList.remove("fa-eye-slash");
        icon.classList.add("fa-eye");
    } else {
        icon.classList.remove("fa-eye");
        icon.classList.add("fa-eye-slash");
    }
});