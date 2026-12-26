process.env.GEMINI_API_KEY = "test-only-key";
process.env.GEMINI_MODEL = "gemini-3.5-flash-lite";
process.env.GEMINI_EMBEDDING_MODEL = "gemini-embedding-2";
process.env.EMBEDDING_DIMENSIONS = "768";
process.env.JWT_SECRET = "test-only-jwt-secret";
process.env.VECTOR_SEARCH_INDEX = "vector_index";

const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const User = require("../models/user");
const createApp = require("../createApp");

const setProxyOption = (t, value) => {
  const previous = process.env.TRUST_PROXY_LOOPBACK;
  if (value === undefined) {
    delete process.env.TRUST_PROXY_LOOPBACK;
  } else {
    process.env.TRUST_PROXY_LOOPBACK = value;
  }
  t.after(() => {
    if (previous === undefined) {
      delete process.env.TRUST_PROXY_LOOPBACK;
    } else {
      process.env.TRUST_PROXY_LOOPBACK = previous;
    }
  });
};

test("trust proxy is disabled by default", (t) => {
  setProxyOption(t, undefined);
  assert.equal(createApp().get("trust proxy"), false);
});

test("opt-in trusts only loopback proxies", (t) => {
  setProxyOption(t, "true");
  const app = createApp();
  assert.equal(app.get("trust proxy"), "loopback");
  const isTrusted = app.get("trust proxy fn");
  assert.equal(isTrusted("127.0.0.1", 0), true);
  assert.equal(isTrusted("::1", 0), true);
  assert.equal(isTrusted("192.0.2.10", 0), false);
  assert.equal(isTrusted("10.1.2.3", 0), false);
});

test("behind a trusted loopback proxy, login rate limits are isolated by client IP", async (t) => {
  setProxyOption(t, "true");
  const app = createApp();
  const findUser = t.mock.method(User, "findOne", async () => null);
  const login = (forwardedFor) =>
    request(app)
      .post("/login")
      .set("X-Forwarded-For", forwardedFor)
      .send({ emailid: "proxy-test@example.com", password: "invalid-test-password" });

  for (let i = 0; i < 5; i++) {
    await login("192.0.2.10").expect(400);
  }
  await login("192.0.2.10").expect(429);
  // If an untrusted value were prepended in a forwarded chain, Express should
  // still use the nearest untrusted address, not the spoofable leftmost entry.
  await login("198.51.100.7, 192.0.2.10").expect(429);
  await login("192.0.2.11").expect(400);
  assert.equal(findUser.mock.callCount(), 6);
});
