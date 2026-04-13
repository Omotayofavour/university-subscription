const jwt = require("jsonwebtoken");
module.exports = function(req, res, next) {
    const authHeader = req.headers["authorization"];
    if (!authHeader) {
        console.log("No auth header");
        return res.status(401).json({ message: "No auth token" });
    }

    const token = authHeader.replace("Bearer ", "");
    try {
        const decoded = jwt.verify(token, "SECRET123");
        req.user = decoded;
        next();
    } catch (err) {
        console.log("Invalid token:", err.message);
        return res.status(401).json({ message: "Invalid token" });
    }
};
