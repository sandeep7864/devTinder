const { cosineSimilarity } = require("../utils/similarity");

const {
  buildProfileText,
  getProfileHash,
  MODEL,
  DIMENSIONS,
} = require("./embedding.service");

const hasValidEmbedding = (user) => {
  if (!user) {
    return false;
  }

  const vector = user.profileEmbedding;
  const text = buildProfileText(user);

  return (
    Boolean(text) &&
    Array.isArray(vector) &&
    vector.length === DIMENSIONS &&
    vector.every(Number.isFinite) &&
    vector.some((value) => value !== 0) &&
    user.embeddingModel === MODEL &&
    user.embeddingHash === getProfileHash(text)
  );
};

const rankDevelopers = (currentUser, candidates) => {
  const currentUserHasEmbedding = hasValidEmbedding(currentUser);

  const rankedDevelopers = candidates.map((candidate) => {
    let similarityScore = null;

    if (currentUserHasEmbedding && hasValidEmbedding(candidate)) {
      similarityScore = cosineSimilarity(
        currentUser.profileEmbedding,
        candidate.profileEmbedding,
      );
    }

    return {
      _id: candidate._id,
      firstName: candidate.firstName,
      lastName: candidate.lastName,
      photoUrl: candidate.photoUrl,
      age: candidate.age,
      gender: candidate.gender,
      about: candidate.about,
      skills: candidate.skills,
      similarityScore,
    };
  });

  rankedDevelopers.sort((a, b) => {
    const scoreA = a.similarityScore ?? -2;
    const scoreB = b.similarityScore ?? -2;

    return scoreB - scoreA;
  });

  return rankedDevelopers.map((developer) => ({
    ...developer,

    similarityScore:
      developer.similarityScore === null
        ? null
        : Number(developer.similarityScore.toFixed(4)),
  }));
};

module.exports = {
  hasValidEmbedding,
  rankDevelopers,
};
