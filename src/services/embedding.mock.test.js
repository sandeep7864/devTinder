process.env.GEMINI_API_KEY = "test-only-key";
process.env.GEMINI_EMBEDDING_MODEL = "gemini-embedding-2";
process.env.EMBEDDING_DIMENSIONS = "768";

const test = require("node:test");
const assert = require("node:assert/strict");

const {
  updateProfileEmbedding,
  DIMENSIONS,
  MODEL,
} = require("./embedding.service");

const createUser = () => ({
  skills: ["React", "Node.js"],
  about: "MERN developer",
});

const vector = Array(DIMENSIONS).fill(0.1);

test("cache miss generates and stores embedding", async (t) => {
  const user = createUser();

  const generator = t.mock.fn(async () => vector);

  const updated = await updateProfileEmbedding(user, generator);

  assert.equal(updated, true);
  assert.equal(generator.mock.callCount(), 1);
  assert.deepEqual(user.profileEmbedding, vector);
  assert.equal(user.embeddingModel, MODEL);
  assert.equal(user.embeddingHash.length, 64);
});

test("cache hit avoids AI provider call", async (t) => {
  const user = createUser();

  const generator = t.mock.fn(async () => vector);

  await updateProfileEmbedding(user, generator);

  const updated = await updateProfileEmbedding(user, generator);

  assert.equal(updated, false);
  assert.equal(generator.mock.callCount(), 1);
});

test("changed profile regenerates embedding", async (t) => {
  const user = createUser();

  const generator = t.mock.fn(async () => vector);

  await updateProfileEmbedding(user, generator);

  const originalHash = user.embeddingHash;

  user.about = "Python machine learning developer";

  await updateProfileEmbedding(user, generator);

  assert.equal(generator.mock.callCount(), 2);
  assert.notEqual(user.embeddingHash, originalHash);
});

test("provider failure is propagated", async () => {
  const user = createUser();

  const generator = async () => {
    throw new Error("Provider unavailable");
  };

  await assert.rejects(
    () => updateProfileEmbedding(user, generator),
    /Provider unavailable/,
  );

  assert.equal(user.profileEmbedding, undefined);
});

test("invalid provider vector is rejected", async () => {
  const user = createUser();

  const generator = async () => [1, 2];

  await assert.rejects(
    () => updateProfileEmbedding(user, generator),
    /Invalid embedding response/,
  );

  assert.equal(user.profileEmbedding, undefined);
});
