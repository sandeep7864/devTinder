const { rateLimit } = require("express-rate-limit");

const createFeedRateLimiter = () =>
  rateLimit({
    windowMs: 60 * 1000,

    limit: 30,

    keyGenerator: (req) => req.user._id.toString(),

    standardHeaders: "draft-7",

    legacyHeaders: false,

    message: {
      message:
        "Too many recommendation requests. " + "Please try again shortly.",
    },
  });

module.exports = {
  createFeedRateLimiter,
};
