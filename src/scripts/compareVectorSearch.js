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

const ITERATIONS = 10;

const CANDIDATE_BUDGETS = [5, 10, 20, 50, 100, 200];

const measureSearch = async (currentUser, options) => {
  const start = performance.now();

  const results = await searchSimilarDevelopers(currentUser, K, options);

  const latency = performance.now() - start;

  return {
    results,
    latency,
  };
};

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
        "firstName lastName skills about " +
          "+profileEmbedding +embeddingModel " +
          "+embeddingHash",
      )
      .sort({ _id: 1 })
      .limit(100)
      .lean();

    const currentUser = users.find(hasValidEmbedding);

    if (!currentUser) {
      throw new Error("No valid query embedding found");
    }

    console.log("Query developer:", currentUser.firstName);

    console.log("Embedding dimensions:", currentUser.profileEmbedding.length);

    console.log("Top K:", K);

    // Warm-up query
    await measureSearch(currentUser, { exact: true });

    const exactLatencies = [];

    let exactResults = [];

    for (let i = 0; i < ITERATIONS; i++) {
      const measurement = await measureSearch(currentUser, { exact: true });

      exactResults = measurement.results;

      exactLatencies.push(measurement.latency);
    }

    if (exactResults.length === 0) {
      throw new Error("Exact search returned no developers");
    }

    const benchmarkRows = [
      {
        mode: "ENN",
        numCandidates: "N/A",
        recall: "100.0%",
        p50Ms: Number(percentile(exactLatencies, 50).toFixed(2)),
        p95Ms: Number(percentile(exactLatencies, 95).toFixed(2)),
      },
    ];

    for (const budget of CANDIDATE_BUDGETS) {
      const options = {
        exact: false,
        numCandidates: budget,
      };

      // Warm-up query for this budget
      await measureSearch(currentUser, options);

      const latencies = [];

      const recalls = [];

      for (let i = 0; i < ITERATIONS; i++) {
        const measurement = await measureSearch(currentUser, options);

        latencies.push(measurement.latency);

        const recall = calculateANNRecall(exactResults, measurement.results);

        recalls.push(recall);
      }

      const averageRecall =
        recalls.reduce((sum, value) => sum + value, 0) / recalls.length;

      benchmarkRows.push({
        mode: "ANN",
        numCandidates: budget,
        recall: (averageRecall * 100).toFixed(1) + "%",
        p50Ms: Number(percentile(latencies, 50).toFixed(2)),
        p95Ms: Number(percentile(latencies, 95).toFixed(2)),
      });
    }

    console.log("Exact nearest neighbors:");

    console.table(
      exactResults.map((developer) => ({
        name: developer.firstName + " " + (developer.lastName || ""),

        score: Number(developer.vectorSearchScore.toFixed(4)),
      })),
    );

    console.log("ENN vs ANN benchmark:");

    console.table(benchmarkRows);
  } catch (error) {
    console.error(
      "Vector benchmark failed:",
      error.name,
      error.codeName || error.code || "",
    );

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
