const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const authMiddleware = (req, res, next) => {
  const authorization = req.get("authorization");
  const parts = authorization ? authorization.trim().split(/\s+/) : [];
  const [scheme, token] = parts;

  if (parts.length !== 2 || scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: "Authentication is not configured" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    if (
      !decoded ||
      typeof decoded !== "object" ||
      !decoded.id ||
      !mongoose.isValidObjectId(decoded.id)
    ) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    req.user = { id: decoded.id };
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
    throw error;
  }
};

module.exports = authMiddleware;
