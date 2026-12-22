const test = require("node:test");
const assert = require("node:assert/strict");

const { cosineSimilarity } = require("./similarity");

test("similar vectors return 0.96", () => {
  assert.ok(Math.abs(cosineSimilarity([3, 4], [4, 3]) - 0.96) < 1e-10);
});

test("identical vectors return approximately 1", () => {
  assert.ok(Math.abs(cosineSimilarity([1, 2, 3], [1, 2, 3]) - 1) < 1e-10);
});

test("perpendicular vectors return 0", () => {
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
});

test("opposite vectors return -1", () => {
  assert.equal(cosineSimilarity([1, 0], [-1, 0]), -1);
});

test("zero vectors return null", () => {
  assert.equal(cosineSimilarity([0, 0], [1, 2]), null);
});

test("different dimensions return null", () => {
  assert.equal(cosineSimilarity([1, 2], [1, 2, 3]), null);
});

test("empty vectors return null", () => {
  assert.equal(cosineSimilarity([], []), null);
});

test("invalid numerical values return null", () => {
  assert.equal(cosineSimilarity([1, NaN], [1, 2]), null);
});
