require("dotenv").config();

const test = require("node:test");
const assert = require("node:assert/strict");

const { extractKeywords, mergeSearchResults } = require("./search.service");

test("search removes common stop words", () => {
  assert.deepEqual(extractKeywords("Find React developers with Node.js"), [
    "react",
    "node.js",
  ]);
});

test("duplicate search keywords are removed", () => {
  assert.deepEqual(extractKeywords("React React"), ["react"]);
});

test("hybrid search removes duplicate developers", () => {
  const result = mergeSearchResults([{ _id: "1" }], [{ _id: "1" }], 10);

  assert.equal(result.length, 1);
});

test("developers found by both methods rank higher", () => {
  const result = mergeSearchResults(
    [{ _id: "1" }, { _id: "2" }],
    [{ _id: "2" }],
    10,
  );

  assert.equal(result[0]._id, "2");

  assert.deepEqual(result[0].searchSources, ["semantic", "keyword"]);
});

test("search respects result limit", () => {
  const result = mergeSearchResults([{ _id: "1" }, { _id: "2" }], [], 1);

  assert.equal(result.length, 1);
});

test("empty search results return empty array", () => {
  assert.deepEqual(mergeSearchResults([], [], 10), []);
});
