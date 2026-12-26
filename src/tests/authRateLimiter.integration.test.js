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

test("authentication routes enforce limits before accessing the database", async (t) => {
  const app = createApp();
  const findUser = t.mock.method(User, "findOne", async ({ emailid }) => {
    if (emailid !== "valid@example.com") return null;
    return {
      _id: "507f1f77bcf86cd799439011",
      validatePassword: async () => true,
      getJWT: async () => "test-session-token",
    };
  });

  for (let i = 0; i < 5; i++) {
    await request(app).post("/login").send({
      emailid: "developer@example.com",
      password: "invalid-test-password",
    }).expect(400);
  }

  const blocked = await request(app).post("/login").send({
    emailid: "developer@example.com",
    password: "invalid-test-password",
  }).expect(429);

  assert.equal(findUser.mock.callCount(), 5);
  assert.ok(Number(blocked.headers["retry-after"]) > 0);

  // An unrelated account still logs in normally. Its successful responses
  // should not exhaust the account-specific failed-attempt quota.
  for (let i = 0; i < 7; i++) {
    const success = await request(app).post("/login").send({
      emailid: "valid@example.com",
      password: "valid-test-password",
    }).expect(200);
    assert.ok(success.headers["set-cookie"].some((cookie) => cookie.startsWith("token=")));
  }
  assert.equal(findUser.mock.callCount(), 12);

  for (let i = 0; i < 5; i++) {
    await request(app).post("/signup").send({}).expect(400);
  }
  await request(app).post("/signup").send({}).expect(429);
  await request(app).post("/logout").expect(200);
});
