require("dotenv").config();

const test = require("node:test");
const assert = require("node:assert/strict");

const {
  buildProfileText,
  getProfileHash,
  updateProfileEmbedding,
  MODEL,
  DIMENSIONS,
} = require("./embedding.service");

test("same profile produces same hash", () => {
  const text = "Skills: react";

  assert.equal(getProfileHash(text), getProfileHash(text));
});

test("SHA-256 hash contains 64 hex characters", () => {
  const hash = getProfileHash("Skills: react");

  assert.match(hash, /^[a-f0-9]{64}$/);
});

test("changed profile produces different hash", () => {
  assert.notEqual(
    getProfileHash("Skills: react"),
    getProfileHash("Skills: python"),
  );
});

test("skill order does not affect profile hash", () => {
  const userA = {
    skills: ["React", "Node.js"],
    about: "Full-stack developer",
  };

  const userB = {
    skills: ["Node.js", "React"],
    about: "Full-stack developer",
  };

  assert.equal(
    getProfileHash(buildProfileText(userA)),
    getProfileHash(buildProfileText(userB)),
  );
});

test("skill normalization produces consistent hash", () => {
  const userA = {
    skills: [" React ", "REACT", "Node.js"],
    about: "Developer",
  };

  const userB = {
    skills: ["react", "node.js"],
    about: "Developer",
  };

  assert.equal(
    getProfileHash(buildProfileText(userA)),
    getProfileHash(buildProfileText(userB)),
  );
});

test("changing photo does not affect hash", () => {
  const userA = {
    skills: ["React"],
    about: "Developer",
    photoUrl: "photo1.jpg",
  };

  const userB = {
    ...userA,
    photoUrl: "photo2.jpg",
  };

  assert.equal(
    getProfileHash(buildProfileText(userA)),
    getProfileHash(buildProfileText(userB)),
  );
});

test("changing bio invalidates hash", () => {
  const userA = {
    skills: ["React"],
    about: "Frontend developer",
  };

  const userB = {
    ...userA,
    about: "Full-stack developer",
  };

  assert.notEqual(
    getProfileHash(buildProfileText(userA)),
    getProfileHash(buildProfileText(userB)),
  );
});

test("valid cached embedding is reused", async () => {
  const user = {
    skills: ["React"],
    about: "Developer",
    profileEmbedding: Array(DIMENSIONS).fill(0.1),
    embeddingModel: MODEL,
  };

  user.embeddingHash = getProfileHash(buildProfileText(user));

  const originalVector = user.profileEmbedding;

  const updated = await updateProfileEmbedding(user);

  assert.equal(updated, false);

  assert.equal(user.profileEmbedding, originalVector);
});

test("empty profile clears existing embedding", async () => {
  const user = {
    skills: [],
    about: "",
    profileEmbedding: [0.1, 0.2],
    embeddingModel: MODEL,
    embeddingHash: "old-hash",
  };

  const updated = await updateProfileEmbedding(user);

  assert.equal(updated, false);
  assert.equal(user.profileEmbedding, undefined);
  assert.equal(user.embeddingModel, undefined);
  assert.equal(user.embeddingHash, undefined);
});
