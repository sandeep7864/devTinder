const test = require("node:test");
const assert = require("node:assert/strict");
const { setTimeout: delay } = require("node:timers/promises");
const express = require("express");
const request = require("supertest");
const { createAuthRateLimiters } = require("./authRateLimiter");

// A fresh limiter store per test. Trust loopback only in this test server to
// simulate requests arriving from different client IP addresses.
const createTestApp = (options) => {
  const app = express();
  app.set("trust proxy", "loopback");
  app.use(express.json());
  const { loginIpLimiter, loginAccountLimiter, signupLimiter } =
    createAuthRateLimiters(options);

  let loginCalls = 0;
  let signupCalls = 0;
  app.post("/login", loginIpLimiter, loginAccountLimiter, (req, res) => {
    loginCalls++;
    res.sendStatus(req.body.success === true ? 200 : 400);
  });
  app.post("/signup", signupLimiter, (req, res) => {
    signupCalls++;
    res.sendStatus(400);
  });
  app.post("/logout", (req, res) => res.sendStatus(200));

  return {
    app,
    loginCalls: () => loginCalls,
    signupCalls: () => signupCalls,
  };
};

const login = (app, emailid, ip = "192.0.2.1", success = false) =>
  request(app)
    .post("/login")
    .set("X-Forwarded-For", ip)
    .send({ emailid, success });

const assertRateLimited = (res) => {
  assert.equal(typeof res.body.message, "string");
  assert.ok(Number(res.headers["retry-after"]) > 0);
  assert.ok(res.headers["ratelimit"]);
  assert.ok(res.headers["ratelimit-policy"]);
  assert.equal(res.headers["x-ratelimit-limit"], undefined);
};

test("sixth failed login is blocked and normalized emails share the same budget", async () => {
  const { app, loginCalls } = createTestApp();
  for (let i = 0; i < 5; i++) {
    await login(app, "developer@example.test").expect(400);
  }
  const blocked = await login(app, " Developer@EXAMPLE.test ").expect(429);
  assertRateLimited(blocked);
  assert.equal(loginCalls(), 5);

  // The lock is not shared across unrelated accounts or client IPs.
  await login(app, "another@example.test").expect(400);
  await login(app, "developer@example.test", "192.0.2.2").expect(400);
  assert.equal(loginCalls(), 7);
});

test("successful logins do not consume the failed-attempt budget", async () => {
  const { app, loginCalls } = createTestApp();
  for (let i = 0; i < 7; i++) {
    await login(app, "developer@example.test", "192.0.2.1", true).expect(200);
  }
  for (let i = 0; i < 5; i++) {
    await login(app, "developer@example.test").expect(400);
  }
  await login(app, "developer@example.test").expect(429);
  assert.equal(loginCalls(), 12);
});

test("31st login request from one IP is blocked even when email addresses change", async () => {
  const { app, loginCalls } = createTestApp();
  for (let i = 0; i < 30; i++) {
    await login(app, `developer-${i}@example.test`).expect(400);
  }
  assertRateLimited(await login(app, "new@example.test").expect(429));
  assert.equal(loginCalls(), 30);
  await login(app, "new@example.test", "192.0.2.2").expect(400);
  assert.equal(loginCalls(), 31);
});

test("concurrent login attempts cannot exceed the per-account budget", async () => {
  const { app, loginCalls } = createTestApp();
  const responses = await Promise.all(
    Array.from({ length: 8 }, () => login(app, "developer@example.test")),
  );
  assert.equal(responses.filter((res) => res.status === 400).length, 5);
  assert.equal(responses.filter((res) => res.status === 429).length, 3);
  assert.equal(loginCalls(), 5);
});

test("IPv6 addresses in the same subnet share the failed-attempt budget", async () => {
  const { app } = createTestApp();
  for (let i = 0; i < 5; i++) {
    await login(app, "developer@example.test", "2001:db8:abcd:1200::1").expect(400);
  }
  await login(app, "developer@example.test", "2001:db8:abcd:12ff::2").expect(429);
  await login(app, "developer@example.test", "2001:db8:abcd:1300::1").expect(400);
});

test("malformed and missing email values are safely rate limited", async () => {
  const { app, loginCalls } = createTestApp();
  const invalidEmails = [undefined, null, {}, [], " "];
  for (const email of invalidEmails) {
    await login(app, email).expect(400);
  }
  await login(app, "x".repeat(255)).expect(429);
  assert.equal(loginCalls(), 5);
});

test("login budget becomes available again after the time window", async () => {
  const { app } = createTestApp({ loginWindowMs: 1000 });
  for (let i = 0; i < 5; i++) {
    await login(app, "developer@example.test").expect(400);
  }
  await login(app, "developer@example.test").expect(429);
  await delay(1100);
  await login(app, "developer@example.test").expect(400);
});

test("signup rate limiting is independent of login and logout", async () => {
  const { app, signupCalls } = createTestApp();
  for (let i = 0; i < 5; i++) {
    await request(app).post("/signup").send({}).expect(400);
  }
  const blocked = await request(app).post("/signup").send({}).expect(429);
  assertRateLimited(blocked);
  assert.equal(signupCalls(), 5);
  await request(app).post("/login").send({ emailid: "developer@example.test" }).expect(400);
  await request(app).post("/logout").expect(200);
});
