require("dotenv").config();

const test = require("node:test");
const assert = require("node:assert/strict");

const { buildContext, buildRagPrompt } = require("./rag.service");

const developer = {
  _id: "123",
  firstName: "Sameer",
  lastName: "Sharma",
  skills: ["React", "Node.js"],
  about: "MERN developer",
  password: "private",
  emailid: "private@example.com",
  profileEmbedding: [1, 2, 3],
};

test("RAG assigns source references", () => {
  const sources = buildContext([developer]);

  assert.equal(sources[0].sourceId, "S1");
});

test("RAG preserves developer reference", () => {
  const sources = buildContext([developer]);

  assert.equal(sources[0].developerId, "123");
});

test("RAG context excludes private fields", () => {
  const sources = buildContext([developer]);

  assert.equal(sources[0].password, undefined);
  assert.equal(sources[0].emailid, undefined);
  assert.equal(sources[0].profileEmbedding, undefined);
});

test("RAG handles empty retrieval", () => {
  assert.deepEqual(buildContext([]), []);
});

test("RAG prompt contains question and context", () => {
  const prompt = buildRagPrompt(
    "Find React developers",
    buildContext([developer]),
  );

  assert.ok(prompt.includes("Find React developers"));
  assert.ok(prompt.includes("Sameer Sharma"));
  assert.ok(prompt.includes("S1"));
});

test("RAG prompt prohibits invented qualifications", () => {
  const prompt = buildRagPrompt("Find developers", []);

  assert.ok(prompt.includes("Do not invent skills"));
});
