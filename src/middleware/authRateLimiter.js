const { createHash } = require("node:crypto");
const { rateLimit, ipKeyGenerator } = require("express-rate-limit");

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const SIGNUP_WINDOW_MS = 60 * 60 * 1000;
const LOGIN_IP_LIMIT = 30;
const LOGIN_ACCOUNT_IP_LIMIT = 5;
const SIGNUP_IP_LIMIT = 5;

// Match the user schema's lowercase/trim behavior without storing raw email
// addresses in limiter keys. Missing or oversized emails share a bounded key.
const loginAccountKey = (req) => {
  const rawEmail = req.body?.emailid;
  const email =
    typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  const account =
    email.length > 0 && email.length <= 254
      ? `email:${createHash("sha256").update(email).digest("hex")}`
      : "invalid-email";

  // Normalize IPv6 addresses to the library's default subnet as well as IPv4.
  return `${ipKeyGenerator(req.ip)}:${account}`;
};

const createAuthRateLimiters = ({ loginWindowMs = LOGIN_WINDOW_MS } = {}) => {
  const options = {
    // Match the existing global and feed limiter's header format. On a 429,
    // the limiter that rejected the request supplies its own retry information.
    standardHeaders: "draft-7",
    legacyHeaders: false,
    statusCode: 429,
    message: {
      message: "Too many authentication attempts. Please try again later.",
    },
  };

  return {
    // Count all login requests so rotating email addresses cannot bypass the IP limit.
    loginIpLimiter: rateLimit({
      ...options,
      windowMs: loginWindowMs,
      limit: LOGIN_IP_LIMIT,
    }),

    // Count failed login requests for the same email and IP. Successful responses
    // are excluded, but all requests still count towards the overall IP limit.
    loginAccountLimiter: rateLimit({
      ...options,
      windowMs: loginWindowMs,
      limit: LOGIN_ACCOUNT_IP_LIMIT,
      keyGenerator: loginAccountKey,
      skipSuccessfulRequests: true,
    }),

    // Separate budget for signup to protect account creation and password hashing.
    signupLimiter: rateLimit({
      ...options,
      windowMs: SIGNUP_WINDOW_MS,
      limit: SIGNUP_IP_LIMIT,
      message: { message: "Too many signup attempts. Please try again later." },
    }),
  };
};

module.exports = { createAuthRateLimiters };
