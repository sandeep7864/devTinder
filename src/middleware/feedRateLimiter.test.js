const test = require("node:test");

const assert = require("node:assert/strict");

const express = require("express");

const request = require("supertest");

const { createFeedRateLimiter } = require("./feedRateLimiter");

test("feed limiter rejects request 31", async () => {
  const app = express();

  app.get(
    "/feed",

    (req, res, next) => {
      req.user = {
        _id: "test-user",
      };

      next();
    },

    createFeedRateLimiter(),

    (req, res) => {
      res.json({
        message: "Success",
      });
    },
  );

  for (let i = 0; i < 30; i++) {
    await request(app).get("/feed").expect(200);
  }

  const response = await request(app).get("/feed").expect(429);

  assert.equal(typeof response.body.message, "string");
});
