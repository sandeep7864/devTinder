require("dotenv").config();

const mongoose = require("mongoose");

const { performance } = require("node:perf_hooks");

const connectDB = require("../config/database");

const User = require("../models/user");

const { MODEL } = require("../services/embedding.service");

const { hasValidEmbedding } = require("../services/recommendation.service");

const { searchSimilarDevelopers } = require("../services/vectorSearch.service");

const { calculateANNRecall, percentile } = require("../utils/annEvaluation");

const K = 5;

const MAX_QUERY_USERS = 5;

const ITERATIONS = 10;

const CANDIDATE_BUDGETS = [10, 25, 50, 100, 200, 500];

const average = (values) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const measureSearch = async (currentUser, options) => {
  const start = performance.now();

  const results = await searchSimilarDevelopers(currentUser, K, options);

  return {
    results,
    latency: performance.now() - start,
  };
};

const createSummary = (mode, budget, latencies, recalls, resultCounts) => ({
  mode,

  numCandidates: budget,

  requests: latencies.length,

  averageRecall: (average(recalls) * 100).toFixed(2) + "%",

  minimumRecall: (Math.min(...recalls) * 100).toFixed(2) + "%",

  averageResults: Number(average(resultCounts).toFixed(2)),

  averageMs: Number(average(latencies).toFixed(2)),

  p50Ms: Number(percentile(latencies, 50).toFixed(2)),

  p95Ms: Number(percentile(latencies, 95).toFixed(2)),

  p99Ms: Number(percentile(latencies, 99).toFixed(2)),

  maxMs: Number(Math.max(...latencies).toFixed(2)),
});

const run = async () => {
  try {
    await connectDB();

    console.log("Database connected");

    const users = await User.find({
      embeddingModel: MODEL,

      "profileEmbedding.0": {
        $exists: true,
      },
    })
      .select(
        "skills about " +
          "+profileEmbedding " +
          "+embeddingModel " +
          "+embeddingHash",
      )
      .sort({ _id: 1 })
      .limit(100)
      .lean();

    const validUsers = users.filter(hasValidEmbedding);

    const queryUsers = validUsers.slice(0, MAX_QUERY_USERS);

    if (queryUsers.length < 2) {
      throw new Error("At least two valid profiles are required");
    }

    console.log("Valid sampled profiles:", validUsers.length);

    console.log("Query profiles:", queryUsers.length);

    console.log("Top K:", K);

    const exactGroundTruth = new Map();

    const exactLatencies = [];

    const exactResultCounts = [];

    // Stage 1: Establish exact ground truth

    for (const user of queryUsers) {
      await measureSearch(user, {
        exact: true,
      });

      let exactResults = [];

      for (let i = 0; i < ITERATIONS; i++) {
        const measurement = await measureSearch(user, {
          exact: true,
        });

        exactResults = measurement.results;

        exactLatencies.push(measurement.latency);

        exactResultCounts.push(exactResults.length);
      }

      if (exactResults.length === 0) {
        throw new Error("Exact search returned no candidates");
      }

      exactGroundTruth.set(String(user._id), exactResults);
    }

    const benchmarkRows = [
      createSummary(
        "ENN",
        "N/A",
        exactLatencies,
        exactLatencies.map(() => 1),
        exactResultCounts,
      ),
    ];

    // Stage 2: Evaluate ANN candidate budgets

    for (const budget of CANDIDATE_BUDGETS) {
      const latencies = [];

      const recalls = [];

      const resultCounts = [];

      for (const user of queryUsers) {
        const options = {
          exact: false,
          numCandidates: budget,
        };

        await measureSearch(user, options);

        const exactResults = exactGroundTruth.get(String(user._id));

        for (let i = 0; i < ITERATIONS; i++) {
          const measurement = await measureSearch(user, options);

          const recall = calculateANNRecall(exactResults, measurement.results);

          latencies.push(measurement.latency);

          recalls.push(recall);

          resultCounts.push(measurement.results.length);
        }
      }

      benchmarkRows.push(
        createSummary("ANN", budget, latencies, recalls, resultCounts),
      );
    }

    console.log("\nAdvanced vector search benchmark");

    console.table(benchmarkRows);
  } catch (error) {
    console.error("Benchmark failed:", error.name, error.message);

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
