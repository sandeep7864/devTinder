process.env.GEMINI_API_KEY = "test-only-key";
process.env.GEMINI_MODEL = "gemini-3.5-flash-lite";
process.env.GEMINI_EMBEDDING_MODEL = "gemini-embedding-2";
process.env.EMBEDDING_DIMENSIONS = "768";
process.env.JWT_SECRET = "test-only-jwt-secret";
process.env.VECTOR_SEARCH_INDEX = "vector_index";
const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const jwt = require("jsonwebtoken");

const createApp = require("../createApp");
const User = require("../models/user");
const Connectionrequest = require("../models/connectionRequest");

const {
  buildProfileText,
  getProfileHash,
  MODEL,
  DIMENSIONS,
} = require("../services/embedding.service");

const app = createApp();

const currentUserId = "507f1f77bcf86cd799439011";

const makeVector = (x, y) => [x, y, ...Array(DIMENSIONS - 2).fill(0)];

const makeUser = (id, name, vector) => {
  const user = {
    _id: id,
    firstName: name,
    skills: ["React", "Node.js"],
    about: "Full stack developer",
    profileEmbedding: vector,
    embeddingModel: MODEL,
    password: "private-test-value",
  };

  user.embeddingHash = getProfileHash(buildProfileText(user));

  return user;
};

const currentUser = makeUser(currentUserId, "Current", makeVector(1, 0));

const candidates = [
  makeUser("507f1f77bcf86cd799439012", "Lower", makeVector(0, 1)),
  makeUser("507f1f77bcf86cd799439013", "Higher", makeVector(1, 0)),
];

const token = jwt.sign({ _id: currentUserId }, process.env.JWT_SECRET);

const cookie = `token=${token}`;

const mockQuery = (data) => ({
  select() {
    return this;
  },

  sort() {
    return this;
  },

  limit() {
    return this;
  },

  lean: async () => data,

  then(resolve, reject) {
    return Promise.resolve(data).then(resolve, reject);
  },
});

const mockDatabase = (t, users = candidates) => {
  t.mock.method(User, "findById", () => mockQuery(currentUser));

  t.mock.method(Connectionrequest, "find", () => mockQuery([]));

  t.mock.method(User, "find", () => mockQuery(users));

  t.mock.method(User, "aggregate", () => ({
    option: async () => [],
  }));
};

test("unauthenticated feed returns 401", async () => {
  await request(app).get("/feed").expect(401);
});

test("invalid pagination returns 400", async (t) => {
  mockDatabase(t);

  await request(app).get("/feed?page=0").set("Cookie", cookie).expect(400);
});

test("feed returns ranked developers", async (t) => {
  mockDatabase(t);

  const response = await request(app)
    .get("/feed")
    .set("Cookie", cookie)
    .expect(200);

  assert.equal(response.body.data.length, 2);

  assert.equal(response.body.data[0].firstName, "Higher");

  assert.equal(response.body.data[0].similarityScore, 1);
});

// test("pagination happens after ranking", async (t) => {
//   mockDatabase(t);

//   const response = await request(app)
//     .get("/feed?page=2&limit=1")
//     .set("Cookie", cookie)
//     .expect(200);

//   assert.equal(response.body.data.length, 1);

//   assert.equal(response.body.data[0].firstName, "Lower");

//   assert.equal(response.body.pagination.totalPages, 2);

//   assert.equal(response.body.pagination.hasMore, false);
// });

test("feed does not expose internal fields", async (t) => {
  mockDatabase(t);

  const response = await request(app)
    .get("/feed")
    .set("Cookie", cookie)
    .expect(200);

  const protectedFields = [
    "password",
    "emailid",
    "profileEmbedding",
    "embeddingHash",
    "embeddingModel",
    "__v",
  ];

  for (const user of response.body.data) {
    for (const field of protectedFields) {
      assert.equal(Object.hasOwn(user, field), false);
    }
  }
});

// test("empty candidate pool returns empty feed", async (t) => {
//   mockDatabase(t, []);

//   const response = await request(app)
//     .get("/feed")
//     .set("Cookie", cookie)
//     .expect(200);

//   assert.deepEqual(response.body.data, []);

//   assert.equal(response.body.pagination.totalCandidates, 0);
// });
test("feed uses vector search and converts scores", async (t) => {
  t.mock.method(User, "findById", () => mockQuery(currentUser));

  t.mock.method(Connectionrequest, "find", () => mockQuery([]));

  t.mock.method(User, "find", () => {
    assert.fail("Fallback should not be called");
  });

  t.mock.method(User, "aggregate", (pipeline) => {
    assert.equal(pipeline[0].$vectorSearch.index, "vector_index");

    assert.equal(pipeline[0].$vectorSearch.path, "profileEmbedding");

    return {
      option: async () => [
        {
          ...candidates[1],

          // Mimic aggregation projection
          password: undefined,

          vectorSearchScore: 1,
        },
        {
          ...candidates[0],

          password: undefined,

          vectorSearchScore: 0.5,
        },
      ],
    };
  });

  const response = await request(app)
    .get("/feed?page=1&limit=1")
    .set("Cookie", cookie)
    .expect(200);

  assert.equal(response.body.recommendationMode, "vector-search");

  assert.equal(response.body.data.length, 1);

  assert.equal(response.body.data[0].firstName, "Higher");

  assert.equal(response.body.data[0].similarityScore, 1);

  assert.equal(Object.hasOwn(response.body.data[0], "profileEmbedding"), false);

  assert.equal(response.body.pagination.hasMore, true);
});
test("feed falls back when vector search fails", async (t) => {
  mockDatabase(t);

  // Override the existing aggregate mock.
  User.aggregate.mock.mockImplementation(() => ({
    option: async () => {
      throw new Error("Simulated vector search failure");
    },
  }));

  const response = await request(app)
    .get("/feed")
    .set("Cookie", cookie)
    .expect(200);

  assert.equal(response.body.recommendationMode, "fallback");

  assert.equal(response.body.data.length, 2);

  assert.equal(response.body.data[0].firstName, "Higher");
});
