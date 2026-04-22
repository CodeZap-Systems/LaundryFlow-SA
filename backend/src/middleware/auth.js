const jwt = require("jsonwebtoken");

function ensureJwtSecret() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET is missing or too weak.");
  }
}

exports.protect = (req, res, next) => {
  try {
    ensureJwtSecret();

    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "No token provided" });
    }

    const token = authHeader.slice(7); // Remove "Bearer " prefix

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user to request
    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

exports.authMiddleware = exports.protect;
exports.authenticateToken = exports.protect;

exports.requireAdmin = (req, res, next) => {
  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Admin access required" });
    }

    next();
  } catch (error) {
    return res.status(403).json({ message: "Access denied" });
  }
};

exports.requireRoles = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      const role = String(req.user?.role || "").toUpperCase();
      const normalizedRoles = allowedRoles.map((allowedRole) =>
        String(allowedRole).toUpperCase(),
      );

      if (!role || !normalizedRoles.includes(role)) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }

      next();
    } catch (error) {
      return res.status(403).json({ message: "Access denied" });
    }
  };
};
