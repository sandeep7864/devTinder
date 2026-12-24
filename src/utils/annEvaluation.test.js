const test = require("node:test");

const assert = require("node:assert/strict");

const { calculateANNRecall, percentile } = require("./annEvaluation");

const makeResults = (...ids) => ids.map((_id) => ({ _id }));

test("identical results produce recall of one", () => {
  const exact = makeResults("A", "B", "C");

  const approximate = makeResults("A", "B", "C");

  assert.equal(calculateANNRecall(exact, approximate), 1);
});

test("partial overlap produces recall of 0.6", () => {
  const exact = makeResults("A", "B", "C", "D", "E");

  const approximate = makeResults("A", "B", "C", "F", "G");

  assert.equal(calculateANNRecall(exact, approximate), 0.6);
});

test("no overlap produces zero recall", () => {
  assert.equal(
    calculateANNRecall(makeResults("A", "B"), makeResults("C", "D")),
    0,
  );
});

test("result order does not affect ANN recall", () => {
  assert.equal(
    calculateANNRecall(makeResults("A", "B", "C"), makeResults("C", "A", "B")),
    1,
  );
});

test("duplicate results do not inflate recall", () => {
  assert.equal(
    calculateANNRecall(makeResults("A", "B"), makeResults("A", "A", "A")),
    0.5,
  );
});

test("empty exact results return null", () => {
  assert.equal(calculateANNRecall([], makeResults("A")), null);
});

test("fewer exact neighbors use actual result count", () => {
  assert.equal(
    calculateANNRecall(makeResults("A", "B"), makeResults("A", "B")),
    1,
  );
});

test("P50 uses nearest-rank percentile", () => {
  assert.equal(percentile([10, 20, 30, 40, 50], 50), 30);
});

test("P95 uses nearest-rank percentile", () => {
  assert.equal(percentile([10, 20, 30, 40, 50], 95), 50);
});

test("percentile rejects invalid input", () => {
  assert.throws(() => percentile([], 95));

  assert.throws(() => percentile([10], 0));

  assert.throws(() => percentile([NaN], 50));
});
