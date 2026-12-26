const jwt = require("jsonwebtoken");

const User = require("../models/user");
const { isTokenRevoked } = require("../services/token.service");
const userAuth = async (req, res, next) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({
      message: "Please log in",
    });
  }

  if (!process.env.JWT_SECRET) {
    console.error("JWT configuration is missing");

    return res.status(500).json({
      message: "Authentication unavailable",
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired session",
    });
  }

  if (
    typeof decoded?._id !== "string" ||
    !/^[a-fA-F0-9]{24}$/.test(decoded._id)
  ) {
    return res.status(401).json({
      message: "Invalid session",
    });
  }

  try {
    const revoked = await isTokenRevoked(token);

    if (revoked) {
      return res.status(401).json({
        message: "Session has been revoked. Please log in again.",
      });
    }

    const user = await User.findById(decoded._id);
    if (!user) {
      return res.status(401).json({
        message: "Invalid session",
      });
    }

    req.user = user;

    next();
  } catch (error) {
    console.error("Authentication failed:", error.name);

    return res.status(500).json({
      message: "Authentication unavailable",
    });
  }
};

module.exports = {
  userAuth,
};
