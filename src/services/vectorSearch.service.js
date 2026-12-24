const User = require("../models/user");

const { MODEL } = require("./embedding.service");

const { hasValidEmbedding } = require("./recommendation.service");

const VECTOR_INDEX = process.env.VECTOR_SEARCH_INDEX || "vector_index";

const searchSimilarDevelopers = async (
  currentUser,
  limit = 5,
  options = {},
) => {
  if (!hasValidEmbedding(currentUser)) {
    throw new Error("Current user has no valid embedding");
  }

  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
    throw new Error("Invalid search limit");
  }

  const { exact = false, numCandidates = limit * 20 } = options;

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

  const vectorSearchConfig = {
    index: VECTOR_INDEX,
    path: "profileEmbedding",
    queryVector: currentUser.profileEmbedding,
    limit,
    filter: {
      embeddingModel: MODEL,
      _id: {
        $ne: currentUser._id,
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
        vectorSearchScore: {
          $meta: "vectorSearchScore",
        },
      },
    },
  ]);

  return developers;
};

module.exports = {
  searchSimilarDevelopers,
};
