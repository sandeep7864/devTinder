require("dotenv").config();

const test = require("node:test");
const assert = require("node:assert/strict");

const {
  executeTool,
  safeProfile,
  toolDeclarations,
} = require("./aiTools.service");

const user = {
  _id: "123",
  firstName: "Test",
  lastName: "Developer",
  skills: ["React", "Node.js"],
  password: "private",
  emailid: "private@example.com",
};

test("three AI tools are registered", () => {
  assert.equal(toolDeclarations.length, 3);
});

test("profile tool returns authenticated user", async () => {
  const result = await executeTool("getMyProfile", {}, user, []);

  assert.equal(result.profile.developerId, "123");
});

test("profile tool excludes sensitive fields", () => {
  const result = safeProfile(user);

  assert.equal(result.password, undefined);
  assert.equal(result.emailid, undefined);
});

test("unsupported AI tools are rejected", async () => {
  await assert.rejects(
    executeTool("deleteUser", {}, user, []),
    /Unsupported AI tool/,
  );
});

test("invalid search arguments are rejected", async () => {
  await assert.rejects(
    executeTool("searchDevelopers", { query: "" }, user, []),
    /Invalid search query/,
  );
});

test("AI cannot override authenticated user identity", async () => {
  const result = await executeTool("getMyProfile", { userId: "999" }, user, []);

  assert.equal(result.profile.developerId, "123");
});
