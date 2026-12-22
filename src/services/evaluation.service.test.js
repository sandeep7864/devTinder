const test = require("node:test");
const assert = require("node:assert/strict");

const {
  precisionAtK,
  recallAtK,
  f1Score,
  reciprocalRank,
  ndcgAtK,
} = require("./evaluation.service");

const ranked = ["A", "B", "C", "D", "E"];
const relevant = ["A", "B", "D", "F", "G", "H"];

test("precision at five is 0.6", () => {
  assert.equal(precisionAtK(ranked, relevant, 5), 0.6);
});

test("recall at five is 0.5", () => {
  assert.equal(recallAtK(ranked, relevant, 5), 0.5);
});

test("F1 combines precision and recall", () => {
  assert.ok(Math.abs(f1Score(0.6, 0.5) - 0.5454545454) < 1e-9);
});

test("reciprocal rank of second result is 0.5", () => {
  assert.equal(reciprocalRank(["X", "A", "B"], relevant), 0.5);
});

test("missing relevant results return zero", () => {
  assert.equal(reciprocalRank(["X", "Y"], relevant), 0);
});

test("ideal ranking has NDCG of one", () => {
  const relevance = {
    A: 3,
    B: 2,
    C: 1,
  };

  assert.equal(ndcgAtK(["A", "B", "C"], relevance, 3), 1);
});

test("poor ranking has lower NDCG", () => {
  const relevance = {
    A: 3,
    B: 2,
    C: 1,
  };

  assert.ok(ndcgAtK(["C", "B", "A"], relevance, 3) < 1);
});

test("invalid K is rejected", () => {
  assert.throws(() => precisionAtK(ranked, relevant, 0), /positive integer/);
});
