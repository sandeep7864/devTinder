const evaluateHybridBatch = (developers, requestedLimit) => {
  if (
    !Array.isArray(developers) ||
    !Number.isSafeInteger(requestedLimit) ||
    requestedLimit < 1
  ) {
    throw new Error("Invalid evaluation input");
  }

  const total = developers.length;

  const uniqueIds = new Set(
    developers.map((developer) => String(developer._id)),
  );

  const vectorCount = developers.filter(
    (developer) => developer.recommendationSource === "vector-search",
  ).length;

  const fallbackCount = developers.filter(
    (developer) => developer.recommendationSource === "fallback",
  ).length;

  const scoredCount = developers.filter(
    (developer) =>
      Number.isFinite(developer.similarityScore) &&
      developer.similarityScore >= -1 &&
      developer.similarityScore <= 1,
  ).length;

  return {
    requested: requestedLimit,

    returned: total,

    uniqueDevelopers: uniqueIds.size,

    duplicateCount: total - uniqueIds.size,

    vectorCount,

    fallbackCount,

    unknownSourceCount: total - vectorCount - fallbackCount,

    fulfillmentRate: total / requestedLimit,

    vectorCoverage: total === 0 ? 0 : vectorCount / total,

    fallbackContribution: total === 0 ? 0 : fallbackCount / total,

    scoreCoverage: total === 0 ? 0 : scoredCount / total,
  };
};

module.exports = {
  evaluateHybridBatch,
};
