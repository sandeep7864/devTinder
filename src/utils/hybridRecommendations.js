const mergeRecommendations = (vectorResults, fallbackResults, limit) => {
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new Error("Invalid recommendation limit");
  }

  const seenIds = new Set();

  const recommendations = [];

  const sources = [
    {
      results: vectorResults,
      source: "vector-search",
    },
    {
      results: fallbackResults,
      source: "fallback",
    },
  ];

  for (const { results, source } of sources) {
    for (const developer of results) {
      if (!developer?._id) continue;

      const id = String(developer._id);

      if (seenIds.has(id)) continue;

      seenIds.add(id);

      recommendations.push({
        ...developer,
        recommendationSource: source,
      });

      if (recommendations.length === limit) {
        return recommendations;
      }
    }
  }

  return recommendations;
};
const getRecommendationMode = (developers) => {
  const hasVectorResults = developers.some(
    (developer) => developer.recommendationSource === "vector-search",
  );

  const hasFallbackResults = developers.some(
    (developer) => developer.recommendationSource === "fallback",
  );

  if (hasVectorResults && hasFallbackResults) {
    return "hybrid";
  }

  if (hasVectorResults) {
    return "vector-search";
  }

  return "fallback";
};

module.exports = {
  mergeRecommendations,
  getRecommendationMode,
};
