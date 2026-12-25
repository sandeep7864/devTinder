const test = require("node:test");

const assert = require("node:assert/strict");

const { evaluateHybridBatch } = require("./hybridEvaluation");

const developers = [
  {
    _id: "1",
    recommendationSource: "vector-search",
    similarityScore: 0.95,
  },
  {
    _id: "2",
    recommendationSource: "vector-search",
    similarityScore: 0.85,
  },
  {
    _id: "3",
    recommendationSource: "fallback",
    similarityScore: null,
  },
  {
    _id: "4",
    recommendationSource: "fallback",
    similarityScore: null,
  },
];

test("complete batch has full fulfillment", () => {
  const result = evaluateHybridBatch(developers, 4);

  assert.equal(result.fulfillmentRate, 1);
});

test("partial batch has partial fulfillment", () => {
  const result = evaluateHybridBatch(developers, 8);

  assert.equal(result.fulfillmentRate, 0.5);
});

test("vector coverage is calculated correctly", () => {
  const result = evaluateHybridBatch(developers, 4);

  assert.equal(result.vectorCoverage, 0.5);
});

test("fallback contribution is calculated correctly", () => {
  const result = evaluateHybridBatch(developers, 4);

  assert.equal(result.fallbackContribution, 0.5);
});

test("duplicate developers are detected", () => {
  const result = evaluateHybridBatch([developers[0], developers[0]], 2);

  assert.equal(result.duplicateCount, 1);
});

test("zero similarity is a valid score", () => {
  const result = evaluateHybridBatch(
    [
      {
        _id: "1",
        similarityScore: 0,
      },
    ],
    1,
  );

  assert.equal(result.scoreCoverage, 1);
});

test("null similarity is not a valid score", () => {
  const result = evaluateHybridBatch(
    [
      {
        _id: "1",
        similarityScore: null,
      },
    ],
    1,
  );

  assert.equal(result.scoreCoverage, 0);
});

test("empty batch returns zero coverage", () => {
  const result = evaluateHybridBatch([], 10);

  assert.equal(result.vectorCoverage, 0);

  assert.equal(result.fulfillmentRate, 0);
});

test("unknown recommendation sources are detected", () => {
  const result = evaluateHybridBatch([{ _id: "1" }], 1);

  assert.equal(result.unknownSourceCount, 1);
});

test("invalid evaluation input is rejected", () => {
  assert.throws(() => evaluateHybridBatch([], 0), /Invalid evaluation input/);
});
