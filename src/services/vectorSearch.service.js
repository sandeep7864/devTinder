const mongoose = require("mongoose");

const User = require("../models/user");

const { MODEL } = require("./embedding.service");

const { hasValidEmbedding } = require("./recommendation.service");

const VECTOR_INDEX = process.env.VECTOR_SEARCH_INDEX || "vector_index";
const { DIMENSIONS } = require("./embedding.service");
const searchSimilarDevelopers = async (
  currentUser,
  limit = 5,
  options = {},
) => {
  const queryVector = options.queryVector ?? currentUser.profileEmbedding;

  if (options.queryVector === undefined && !hasValidEmbedding(currentUser)) {
    throw new Error("Current user has no valid embedding");
  }

  if (
    !Array.isArray(queryVector) ||
    queryVector.length !== DIMENSIONS ||
    !queryVector.every(Number.isFinite) ||
    !queryVector.some((value) => value !== 0)
  ) {
    throw new Error("Invalid query embedding");
  }

  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Invalid search limit");
  }

  const {
    exact = false,
    numCandidates = limit * 20,
    excludedUserIds = [],
  } = options;

  if (typeof exact !== "boolean") {
    throw new Error("Invalid search mode");
  }

  if (
    !exact &&
    (!Number.isSafeInteger(numCandidates) ||
      numCandidates < limit ||
      numCandidates > 10000)
  ) {
    throw new Error("Invalid candidate budget");
  }

  const hiddenIds = [
    ...new Set([String(currentUser._id), ...excludedUserIds.map(String)]),
  ].map((id) => new mongoose.Types.ObjectId(id));

  const vectorSearchConfig = {
    index: VECTOR_INDEX,

    path: "profileEmbedding",

    queryVector: queryVector,

    limit,

    filter: {
      embeddingModel: MODEL,

      _id: {
        $nin: hiddenIds,
      },
    },
  };

  if (exact) {
    vectorSearchConfig.exact = true;
  } else {
    vectorSearchConfig.numCandidates = numCandidates;
  }

  const developers = await User.aggregate([
    {
      $vectorSearch: vectorSearchConfig,
    },

    {
      $project: {
        firstName: 1,
        lastName: 1,
        photoUrl: 1,
        skills: 1,
        about: 1,
        age: 1,
        gender: 1,

        profileEmbedding: 1,
        embeddingModel: 1,
        embeddingHash: 1,

        vectorSearchScore: {
          $meta: "vectorSearchScore",
        },
      },
    },
  ]).option({
    maxTimeMS: 5000,
  });

  const hiddenIdSet = new Set(hiddenIds.map(String));

  return developers
    .filter(
      (developer) =>
        !hiddenIdSet.has(String(developer._id)) && hasValidEmbedding(developer),
    )
    .map((developer) => {
      const {
        profileEmbedding,
        embeddingModel,
        embeddingHash,
        ...safeDeveloper
      } = developer;

      return safeDeveloper;
    });
};

module.exports = {
  searchSimilarDevelopers,
};
