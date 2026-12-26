const express = require("express");

const cookieParser = require("cookie-parser");

const cors = require("cors");

const helmet = require("helmet");

const { rateLimit } = require("express-rate-limit");

const authRouter = require("./routes/auth");
const profileRouter = require("./routes/profile");
const requestRouter = require("./routes/request");
const userRouter = require("./routes/user");
const aiRouter = require("./routes/ai");

const createApp = () => {
  const app = express();

  // Enable only when a trusted local reverse proxy (such as Nginx) overwrites
  // X-Forwarded-For with the real client address. Do not trust arbitrary proxies.
  if (process.env.TRUST_PROXY_LOOPBACK === "true") {
    app.set("trust proxy", "loopback");
  }

  const frontendOrigin = process.env.FRONTEND_URL || "http://localhost:5173";

  app.disable("x-powered-by");

  app.use(helmet());

  app.use(
    cors({
      origin: frontendOrigin,
      credentials: true,
    }),
  );

  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      limit: 120,

      standardHeaders: "draft-7",
      legacyHeaders: false,

      message: {
        message: "Too many requests. Try again later.",
      },
    }),
  );

  app.use(
    express.json({
      limit: "100kb",
    }),
  );

  app.use(cookieParser());

  app.use((req, res, next) => {
    const unsafeMethods = ["POST", "PATCH", "PUT", "DELETE"];

    const origin = req.get("Origin");

    if (
      unsafeMethods.includes(req.method) &&
      origin &&
      origin !== frontendOrigin
    ) {
      return res.status(403).json({
        message: "Request origin not allowed",
      });
    }

    next();
  });

  app.use("/", authRouter);
  app.use("/", profileRouter);
  app.use("/", requestRouter);
  app.use("/", userRouter);
  app.use("/", aiRouter);

  app.use((req, res) => {
    return res.status(404).json({
      message: "Route not found",
    });
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }

    if (error.type === "entity.too.large") {
      return res.status(413).json({
        message: "Request body too large",
      });
    }

    if (error.type === "entity.parse.failed") {
      return res.status(400).json({
        message: "Invalid JSON request",
      });
    }

    console.error("Unhandled request error:", error.name);

    return res.status(500).json({
      message: "Internal server error",
    });
  });

  return app;
};

module.exports = createApp;
