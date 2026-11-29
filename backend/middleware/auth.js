import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Protect routes: requires a valid JWT
export const protect = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Not authorized, no token",
      statusCode: 401,
    });
  }

  try {
    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = await User.findById(decoded.id).select("-password");

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, user not found",
        statusCode: 401,
      });
    }

    if (req.user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended. Please contact an administrator.",
        statusCode: 403,
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message:
        error.name === "TokenExpiredError"
          ? "Session expired, please log in again"
          : "Not authorized, token failed",
      statusCode: 401,
    });
  }
};

// Role-based authorization: use after `protect`
export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Access denied: insufficient permissions",
      statusCode: 403,
    });
  }

  next();
};

export default protect;
