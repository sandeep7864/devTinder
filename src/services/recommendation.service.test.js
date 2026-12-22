require("dotenv").config();

const test = require("node:test");
const assert = require("node:assert/strict");

const {
  hasValidEmbedding,
  rankDevelopers,
} = require("./recommendation.service");

const {
  buildProfileText,
  getProfileHash,
  MODEL,
  DIMENSIONS,
} = require("./embedding.service");

const makeVector = (x, y) => {
  const vector = Array(DIMENSIONS).fill(0);

  vector[0] = x;
  vector[1] = y;

  return vector;
};

const makeUser = (name, x, y) => {
  const user = {
    _id: name,
    firstName: name,
    skills: ["React"],
    about: "Software developer",
    profileEmbedding: makeVector(x, y),
    embeddingModel: MODEL,
  };

  user.embeddingHash = getProfileHash(buildProfileText(user));

  return user;
};

test("valid embedding is accepted", () => {
  const user = makeUser("Rahul", 1, 0);

  assert.equal(hasValidEmbedding(user), true);
});

test("missing embedding is rejected", () => {
  const user = makeUser("Rahul", 1, 0);

  delete user.profileEmbedding;

  assert.equal(hasValidEmbedding(user), false);
});

test("different embedding model is rejected", () => {
  const user = makeUser("Rahul", 1, 0);

  user.embeddingModel = "old-model";

  assert.equal(hasValidEmbedding(user), false);
});

test("incorrect dimensions are rejected", () => {
  const user = makeUser("Rahul", 1, 0);

  user.profileEmbedding = [1];

  assert.equal(hasValidEmbedding(user), false);
});

test("stale profile hash is rejected", () => {
  const user = makeUser("Rahul", 1, 0);

  user.skills = ["Python"];

  assert.equal(hasValidEmbedding(user), false);
});

test("zero vector is rejected", () => {
  const user = makeUser("Rahul", 0, 0);

  assert.equal(hasValidEmbedding(user), false);
});

test("non-finite vector is rejected", () => {
  const user = makeUser("Rahul", 1, 0);

  user.profileEmbedding[0] = NaN;

  assert.equal(hasValidEmbedding(user), false);
});

test("developers are ranked by similarity", () => {
  const currentUser = makeUser("Current", 1, 0);

  const candidates = [
    makeUser("Amit", 0, 1),
    makeUser("Rahul", 1, 0),
    makeUser("Priya", 1, 1),
  ];

  const result = rankDevelopers(currentUser, candidates);

  assert.deepEqual(
    result.map((user) => user.firstName),
    ["Rahul", "Priya", "Amit"],
  );

  assert.deepEqual(
    result.map((user) => user.similarityScore),
    [1, 0.7071, 0],
  );
});

test("missing scores appear after negative scores", () => {
  const currentUser = makeUser("Current", 1, 0);

  const missingUser = makeUser("Amit", 1, 0);

  delete missingUser.profileEmbedding;

  const candidates = [
    missingUser,
    makeUser("Rahul", -1, 0),
    makeUser("Priya", 0, 1),
  ];

  const result = rankDevelopers(currentUser, candidates);

  assert.deepEqual(
    result.map((user) => user.similarityScore),
    [0, -1, null],
  );
});

test("missing current embedding preserves candidates", () => {
  const currentUser = makeUser("Current", 1, 0);

  delete currentUser.profileEmbedding;

  const candidates = [makeUser("Rahul", 1, 0), makeUser("Priya", 0, 1)];

  const result = rankDevelopers(currentUser, candidates);

  assert.deepEqual(
    result.map((user) => user.similarityScore),
    [null, null],
  );
});

test("internal fields are not returned", () => {
  const currentUser = makeUser("Current", 1, 0);
  const candidate = makeUser("Rahul", 1, 0);

  candidate.password = "test-password-hash";
  candidate.emailid = "test@example.com";

  const [result] = rankDevelopers(currentUser, [candidate]);

  const protectedFields = [
    "password",
    "emailid",
    "profileEmbedding",
    "embeddingModel",
    "embeddingHash",
  ];

  protectedFields.forEach((field) => {
    assert.equal(Object.hasOwn(result, field), false);
  });
});

test("empty candidate array returns empty results", () => {
  const currentUser = makeUser("Current", 1, 0);

  assert.deepEqual(rankDevelopers(currentUser, []), []);
});
