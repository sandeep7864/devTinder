const vectorScoreToCosine = (score) => {
  if (!Number.isFinite(score) || score < 0 || score > 1) {
    return null;
  }

  return Number((2 * score - 1).toFixed(4));
};

module.exports = {
  vectorScoreToCosine,
};
