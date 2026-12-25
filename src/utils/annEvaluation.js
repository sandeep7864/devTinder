const calculateANNRecall = (exactResults, approximateResults) => {
  const exactIds = new Set(
    exactResults.map((developer) => String(developer._id)),
  );

  const approximateIds = new Set(
    approximateResults.map((developer) => String(developer._id)),
  );

  if (exactIds.size === 0) {
    return null;
  }

  let matches = 0;

  for (const id of exactIds) {
    if (approximateIds.has(id)) {
      matches++;
    }
  }

  return matches / exactIds.size;
};

const percentile = (values, p) => {
  if (
    !Array.isArray(values) ||
    values.length === 0 ||
    !values.every(Number.isFinite) ||
    !Number.isFinite(p) ||
    p <= 0 ||
    p > 100
  ) {
    throw new Error("Invalid percentile input");
  }

  const sorted = [...values].sort((a, b) => a - b);

  const index = Math.ceil((p / 100) * sorted.length) - 1;

  return sorted[index];
};

module.exports = {
  calculateANNRecall,
  percentile,
};
