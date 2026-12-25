const test = require("node:test");

const assert = require("node:assert/strict");

const { vectorScoreToCosine } = require("./vectorScore");

test("score one converts to cosine one", () => {
  assert.equal(vectorScoreToCosine(1), 1);
});

test("score 0.5 converts to cosine zero", () => {
  assert.equal(vectorScoreToCosine(0.5), 0);
});

test("score zero converts to cosine minus one", () => {
  assert.equal(vectorScoreToCosine(0), -1);
});

test("actual benchmark score converts correctly", () => {
  assert.equal(vectorScoreToCosine(0.9314), 0.8628);
});

test("negative vector search score is rejected", () => {
  assert.equal(vectorScoreToCosine(-0.1), null);
});

test("score above one is rejected", () => {
  assert.equal(vectorScoreToCosine(1.1), null);
});

test("invalid numerical scores are rejected", () => {
  assert.equal(vectorScoreToCosine(NaN), null);

  assert.equal(vectorScoreToCosine(Infinity), null);

  assert.equal(vectorScoreToCosine("0.9"), null);
});
