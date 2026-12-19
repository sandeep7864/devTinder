const cosineSimilarity = (vectorA, vectorB) => {
  if (
    !Array.isArray(vectorA) ||
    !Array.isArray(vectorB) ||
    vectorA.length === 0 ||
    vectorA.length !== vectorB.length ||
    !vectorA.every(Number.isFinite) ||
    !vectorB.every(Number.isFinite)
  ) {
    return null;
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i];

    magnitudeA += vectorA[i] ** 2;

    magnitudeB += vectorB[i] ** 2;
  }

  const denominator = Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB);

  if (denominator === 0 || !Number.isFinite(denominator)) {
    return null;
  }

  const similarity = dotProduct / denominator;

  if (!Number.isFinite(similarity)) {
    return null;
  }

  return Math.max(-1, Math.min(1, similarity));
};

module.exports = { cosineSimilarity };
