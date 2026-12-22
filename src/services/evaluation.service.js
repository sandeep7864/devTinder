const validateK = (k) => {
  if (!Number.isSafeInteger(k) || k < 1) {
    throw new Error("K must be a positive integer");
  }
};

const precisionAtK = (rankedIds, relevantIds, k) => {
  validateK(k);

  const relevantSet = new Set(relevantIds);

  const topK = [...new Set(rankedIds)].slice(0, k);

  const hits = topK.filter((id) => relevantSet.has(id)).length;

  return hits / k;
};

const recallAtK = (rankedIds, relevantIds, k) => {
  validateK(k);

  const relevantSet = new Set(relevantIds);

  if (relevantSet.size === 0) {
    return 0;
  }

  const topK = [...new Set(rankedIds)].slice(0, k);

  const hits = topK.filter((id) => relevantSet.has(id)).length;

  return hits / relevantSet.size;
};

const f1Score = (precision, recall) => {
  if (precision + recall === 0) {
    return 0;
  }

  return (2 * precision * recall) / (precision + recall);
};

const reciprocalRank = (rankedIds, relevantIds) => {
  const relevantSet = new Set(relevantIds);

  const uniqueRankedIds = [...new Set(rankedIds)];

  const index = uniqueRankedIds.findIndex((id) => relevantSet.has(id));

  return index === -1 ? 0 : 1 / (index + 1);
};

const dcgAtK = (grades, k) => {
  validateK(k);

  return grades.slice(0, k).reduce((total, grade, index) => {
    const gain = 2 ** grade - 1;

    const discount = Math.log2(index + 2);

    return total + gain / discount;
  }, 0);
};

const ndcgAtK = (rankedIds, relevance, k) => {
  validateK(k);

  const grades = [...new Set(rankedIds)].map((id) => relevance[id] ?? 0);

  const idealGrades = Object.values(relevance).sort((a, b) => b - a);

  const dcg = dcgAtK(grades, k);

  const idcg = dcgAtK(idealGrades, k);

  return idcg === 0 ? 0 : dcg / idcg;
};

module.exports = {
  precisionAtK,
  recallAtK,
  f1Score,
  reciprocalRank,
  dcgAtK,
  ndcgAtK,
};
