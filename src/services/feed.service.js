const User = require("../models/user");

const {
  hasValidEmbedding,
  rankDevelopers,
} = require("./recommendation.service");

const { searchSimilarDevelopers } = require("./vectorSearch.service");

const { vectorScoreToCosine } = require("../utils/vectorScore");

const MAX_FALLBACK_CANDIDATES = 200;

const MAX_VECTOR_RESULTS = 100;

const USER_SAFE_DATA = "firstName lastName photoUrl age gender about skills";

const getDeveloperFeed = async (currentUser, hiddenUsers, page, limit) => {
  const skip = (page - 1) * limit;

  const excludedUserIds = [
    ...new Set([String(currentUser._id), ...hiddenUsers.map(String)]),
  ];

  if (hasValidEmbedding(currentUser) && skip + limit < MAX_VECTOR_RESULTS) {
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

      const rankedDevelopers = vectorResults
        .map((developer) => {
          const { vectorSearchScore, ...safeDeveloper } = developer;

          return {
            ...safeDeveloper,

            similarityScore: vectorScoreToCosine(vectorSearchScore),
          };
        })
        .filter((developer) => developer.similarityScore !== null);

      if (rankedDevelopers.length >= skip + limit + 1) {
        return {
          data: rankedDevelopers.slice(skip, skip + limit),

          recommendationMode: "vector-search",

          pagination: {
            page,
            limit,

            totalCandidates: null,
            totalPages: null,

            hasMore: true,

            candidatePoolTruncated: true,
          },
        };
      }
    } catch (error) {
      console.error("Vector search unavailable:", error.name);
    }
  }

  const candidates = await User.find({
    _id: {
      $nin: excludedUserIds,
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

  const candidatePoolTruncated = candidates.length > MAX_FALLBACK_CANDIDATES;

  const candidatePool = candidates.slice(0, MAX_FALLBACK_CANDIDATES);

  const rankedDevelopers = rankDevelopers(currentUser, candidatePool);

  return {
    data: rankedDevelopers.slice(skip, skip + limit),

    recommendationMode: "fallback",

    pagination: {
      page,
      limit,

      totalCandidates: candidatePool.length,

      totalPages: Math.ceil(candidatePool.length / limit),

      hasMore: skip + limit < candidatePool.length,

      candidatePoolTruncated,
    },
  };
};

module.exports = {
  getDeveloperFeed,
};
