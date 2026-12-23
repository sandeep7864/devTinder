const User = require("../models/user");

const { MODEL } = require("./embedding.service");

const { hasValidEmbedding } = require("./recommendation.service");

const VECTOR_INDEX = process.env.VECTOR_SEARCH_INDEX || "vector_index";

const searchSimilarDevelopers = async (currentUser, limit = 5) => {
  if (!hasValidEmbedding(currentUser)) {
    throw new Error("Current user has no valid embedding");
  }

  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
    throw new Error("Invalid search limit");
  }

  const numCandidates = limit * 20;

  const developers = await User.aggregate([
    {
      $vectorSearch: {
        index: VECTOR_INDEX,
        path: "profileEmbedding",
        queryVector: currentUser.profileEmbedding,
        numCandidates,
        limit,
        filter: {
          embeddingModel: MODEL,
          _id: {
            $ne: currentUser._id,
          },
        },
      },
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
