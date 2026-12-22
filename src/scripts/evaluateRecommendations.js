require("dotenv").config();

const { developers, queries } = require("../evaluation/developers");

const {
  buildProfileText,
  updateProfileEmbedding,
} = require("../services/embedding.service");

const { rankDevelopers } = require("../services/recommendation.service");

const {
  precisionAtK,
  recallAtK,
  f1Score,
  reciprocalRank,
  ndcgAtK,
} = require("../services/evaluation.service");

const K = 5;

const average = (values) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const main = async () => {
  const candidates = developers.map((developer) => ({ ...developer }));

  console.log("Generating candidate embeddings...");

  for (const candidate of candidates) {
    await updateProfileEmbedding(candidate);
  }

  const results = [];

  for (const query of queries) {
    const currentUser = { ...query.profile };

    await updateProfileEmbedding(currentUser);

    const ranked = rankDevelopers(currentUser, candidates);

    const rankedIds = ranked.map((developer) => developer._id);

    const relevantIds = Object.entries(query.relevance)
      .filter(([, grade]) => grade >= 2)
      .map(([id]) => id);

    const precision = precisionAtK(rankedIds, relevantIds, K);

    const recall = recallAtK(rankedIds, relevantIds, K);

    results.push({
      query: query.name,
      precision,
      recall,
      f1: f1Score(precision, recall),
      rr: reciprocalRank(rankedIds, relevantIds),
      ndcg: ndcgAtK(rankedIds, query.relevance, K),
    });

    console.log(`\nQuery: ${query.name}`);

    console.table(
      ranked.slice(0, K).map((developer, index) => ({
        rank: index + 1,
        id: developer._id,
        similarity: developer.similarityScore,
        relevance: query.relevance[developer._id] ?? 0,
      })),
    );
  }

  console.log("\nEvaluation results:");

  console.table(results);

  console.log("\nAverage metrics:");

  console.table({
    precisionAt5: average(results.map((r) => r.precision)),
    recallAt5: average(results.map((r) => r.recall)),
    meanF1: average(results.map((r) => r.f1)),
    MRR: average(results.map((r) => r.rr)),
    ndcgAt5: average(results.map((r) => r.ndcg)),
  });
};

main().catch((error) => {
  console.error("Evaluation failed:", error.name);
  process.exitCode = 1;
});
