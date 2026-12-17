const { rateLimit } = require("express-rate-limit");

const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 10,

  keyGenerator: (req) => {
    return req.user._id.toString();
  },

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    message: "Too many AI requests. Please try again later.",
  },
});

module.exports = { aiRateLimiter };
