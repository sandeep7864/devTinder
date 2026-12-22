require("dotenv").config();

const { performance } = require("node:perf_hooks");

const {
  MODEL,
  DIMENSIONS,
  buildProfileText,
  getProfileHash,
} = require("../services/embedding.service");

const { rankDevelopers } = require("../services/recommendation.service");

const createDeveloper = (id) => {
  const developer = {
    _id: String(id),
    skills: ["React", "Node.js"],
    about: "Software developer",
    embeddingModel: MODEL,

    profileEmbedding: Array.from(
      { length: DIMENSIONS },
      () => Math.random() * 2 - 1,
    ),
  };

  developer.embeddingHash = getProfileHash(buildProfileText(developer));

  return developer;
};

const percentile = (values, p) => {
  const sorted = [...values].sort((a, b) => a - b);

  const index = Math.ceil(p * sorted.length) - 1;

  return sorted[Math.max(0, index)];
};

const currentUser = createDeveloper("current");

const sizes = [100, 200, 1000, 5000, 10000];

const results = [];

for (const size of sizes) {
  const candidates = Array.from({ length: size }, (_, index) =>
    createDeveloper(index),
  );

  // Warm-up runs
  for (let i = 0; i < 3; i++) {
    rankDevelopers(currentUser, candidates);
  }

  const durations = [];

  for (let i = 0; i < 20; i++) {
    const start = performance.now();

    rankDevelopers(currentUser, candidates);

    durations.push(performance.now() - start);
  }

  results.push({
    candidates: size,

    p50Ms: Number(percentile(durations, 0.5).toFixed(2)),

    p95Ms: Number(percentile(durations, 0.95).toFixed(2)),
  });
}

console.table(results);
