document.getElementById("restaurantLoginForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const username = document.getElementById("restUsername").value;
    const password = document.getElementById("restPassword").value;

    try {
        const res = await fetch("/api/restaurant/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        const data = await res.json();

        if (data.success) {
            localStorage.setItem("restaurantToken", data.token);
            window.location.href = "/restaurant.html";
        } else {
            alert(data.message);
        }
    } catch (err) {
        console.error(err);
        alert("Login failed");
    }
});
