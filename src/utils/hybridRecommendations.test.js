const test = require("node:test");

const assert = require("node:assert/strict");

const {
  mergeRecommendations,
  getRecommendationMode,
} = require("./hybridRecommendations");

const vectorResults = [
  { _id: "1", similarityScore: 0.95 },
  { _id: "2", similarityScore: 0.9 },
];

const fallbackResults = [
  { _id: "2", similarityScore: 0.9 },
  { _id: "3", similarityScore: 0.75 },
  { _id: "4", similarityScore: null },
];

test("vector recommendations receive priority", () => {
  const result = mergeRecommendations(vectorResults, fallbackResults, 4);

  assert.deepEqual(
    result.map((developer) => developer._id),
    ["1", "2", "3", "4"],
  );
});

test("duplicate developers are removed", () => {
  const result = mergeRecommendations(vectorResults, fallbackResults, 10);

  const ids = result.map((developer) => developer._id);

  assert.equal(new Set(ids).size, result.length);

  assert.equal(result.length, 4);
});

test("recommendations respect the limit", () => {
  const result = mergeRecommendations(vectorResults, fallbackResults, 2);

  assert.equal(result.length, 2);
});

test("fallback fills missing positions", () => {
  const result = mergeRecommendations(vectorResults, fallbackResults, 3);

  assert.equal(result[2].recommendationSource, "fallback");
});

test("empty vector results use fallback", () => {
  const result = mergeRecommendations([], fallbackResults, 3);

  assert.equal(getRecommendationMode(result), "fallback");
});

test("sufficient vector results use vector mode", () => {
  const result = mergeRecommendations(vectorResults, fallbackResults, 2);

  assert.equal(getRecommendationMode(result), "vector-search");
});

test("mixed results use hybrid mode", () => {
  const result = mergeRecommendations(vectorResults, fallbackResults, 4);

  assert.equal(getRecommendationMode(result), "hybrid");
});

test("empty candidates return an empty array", () => {
  assert.deepEqual(mergeRecommendations([], [], 10), []);
});

test("invalid recommendation limit is rejected", () => {
  assert.throws(
    () => mergeRecommendations([], [], 0),
    /Invalid recommendation limit/,
  );
});

test("developers without IDs are skipped", () => {
  const result = mergeRecommendations(
    [{ firstName: "Invalid" }],
    [{ _id: "5" }],
    10,
  );

  assert.equal(result.length, 1);
  assert.equal(result[0]._id, "5");
});
