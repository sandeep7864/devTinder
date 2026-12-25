const User = require("../models/user");

const {
  hasValidEmbedding,
  rankDevelopers,
} = require("./recommendation.service");

const { searchSimilarDevelopers } = require("./vectorSearch.service");

const { vectorScoreToCosine } = require("../utils/vectorScore");

const {
  mergeRecommendations,
  getRecommendationMode,
} = require("../utils/hybridRecommendations");

const MAX_FALLBACK_CANDIDATES = 200;

const MAX_VECTOR_RESULTS = 100;

const USER_SAFE_DATA = "firstName lastName photoUrl age gender about skills";

const getDeveloperFeed = async (currentUser, hiddenUsers, page, limit) => {
  const skip = (page - 1) * limit;

  const requiredResults = skip + limit + 1;

  const excludedUserIds = [
    ...new Set([String(currentUser._id), ...hiddenUsers.map(String)]),
  ];

  let vectorDevelopers = [];

  let fallbackDevelopers = [];

  let fallbackPoolTruncated = false;

  let fallbackExecuted = false;

  let vectorSearchExecuted = false;

  // Step 1: Retrieve vector recommendations

  if (hasValidEmbedding(currentUser) && requiredResults <= MAX_VECTOR_RESULTS) {
    try {
      const retrievalLimit = Math.min(
        MAX_VECTOR_RESULTS,
        (skip + limit) * 2 + 1,
      );

      const vectorResults = await searchSimilarDevelopers(
        currentUser,
        retrievalLimit,
        {
          excludedUserIds,

          numCandidates: retrievalLimit * 20,
        },
      );

      vectorSearchExecuted = true;

      vectorDevelopers = vectorResults
        .map((developer) => {
          const { vectorSearchScore, ...safeDeveloper } = developer;

          return {
            ...safeDeveloper,

            similarityScore: vectorScoreToCosine(vectorSearchScore),
          };
        })
        .filter((developer) => developer.similarityScore !== null);

      vectorDevelopers = mergeRecommendations(
        vectorDevelopers,
        [],
        MAX_VECTOR_RESULTS,
      );
    } catch (error) {
      console.error("Vector search unavailable:", error.name);
    }
  }

  // Step 2: Retrieve additional candidates

  if (vectorDevelopers.length < requiredResults) {
    fallbackExecuted = true;

    const fallbackExcludedIds = [
      ...new Set([
        ...excludedUserIds,

        ...vectorDevelopers.map((developer) => String(developer._id)),
      ]),
    ];

    const candidates = await User.find({
      _id: {
        $nin: fallbackExcludedIds,
      },
    })
      .select(
        USER_SAFE_DATA +
          " +profileEmbedding" +
          " +embeddingModel" +
          " +embeddingHash",
      )
      .sort({ _id: 1 })
      .limit(MAX_FALLBACK_CANDIDATES + 1)
      .lean();

    fallbackPoolTruncated = candidates.length > MAX_FALLBACK_CANDIDATES;

    const candidatePool = candidates.slice(0, MAX_FALLBACK_CANDIDATES);

    fallbackDevelopers = rankDevelopers(currentUser, candidatePool);
  }

  // Step 3: Merge and deduplicate

  const mergedDevelopers = mergeRecommendations(
    vectorDevelopers,
    fallbackDevelopers,
    requiredResults,
  );

  // Step 4: Apply pagination

  const paginatedDevelopers = mergedDevelopers.slice(skip, skip + limit);

  // Step 5: Determine recommendation mode

  const recommendationMode = getRecommendationMode(paginatedDevelopers);

  const hasMore = mergedDevelopers.length > skip + limit;

  const knownTotal =
    !vectorSearchExecuted && fallbackExecuted
      ? fallbackDevelopers.length
      : null;

  // Step 6: Return API response

  return {
    data: paginatedDevelopers,

    recommendationMode,

    pagination: {
      page,

      limit,

      totalCandidates: knownTotal,

      totalPages: knownTotal === null ? null : Math.ceil(knownTotal / limit),

      hasMore,

      candidatePoolTruncated: vectorSearchExecuted || fallbackPoolTruncated,
    },
  };
};

module.exports = {
  getDeveloperFeed,
};
