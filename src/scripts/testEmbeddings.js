require("dotenv").config();

const assert = require("node:assert/strict");

const {
  buildProfileText,
  generateEmbedding,
  MODEL,
  DIMENSIONS,
} = require("../services/embedding.service");

const { cosineSimilarity } = require("../utils/similarity");

const main = async () => {
  const developerA = {
    skills: ["React", "Node.js", "MongoDB"],
    about: "I build full-stack web applications.",
  };

  const developerB = {
    skills: ["Next.js", "JavaScript", "Express"],
    about: "I develop frontend and backend web applications.",
  };

  const developerC = {
    skills: ["Python", "Pandas", "NumPy"],
    about: "I specialize in data science and machine learning.",
  };

  const textA = buildProfileText(developerA);
  const textB = buildProfileText(developerB);
  const textC = buildProfileText(developerC);

  console.log("Embedding model:", MODEL);
  console.log("Expected dimensions:", DIMENSIONS);

  console.log("\nGenerating embeddings...");

  const vectorA = await generateEmbedding(textA);
  const vectorB = await generateEmbedding(textB);
  const vectorC = await generateEmbedding(textC);

  console.log("\nActual dimensions:", vectorA.length);

  console.log("First 5 values:", vectorA.slice(0, 5));

  const similarityAA = cosineSimilarity(vectorA, vectorA);

  const similarityAB = cosineSimilarity(vectorA, vectorB);

  const similarityAC = cosineSimilarity(vectorA, vectorC);

  const similarityBC = cosineSimilarity(vectorB, vectorC);

  console.table([
    {
      comparison: "Developer A vs A",
      similarity: similarityAA,
    },
    {
      comparison: "Developer A vs B",
      similarity: similarityAB,
    },
    {
      comparison: "Developer A vs C",
      similarity: similarityAC,
    },
    {
      comparison: "Developer B vs C",
      similarity: similarityBC,
    },
  ]);

  for (const vector of [vectorA, vectorB, vectorC]) {
    assert.equal(vector.length, DIMENSIONS);
  }

  assert.ok(
    Number.isFinite(similarityAA) && Math.abs(similarityAA - 1) < 1e-10,
  );

  for (const score of [similarityAB, similarityAC, similarityBC]) {
    assert.ok(Number.isFinite(score) && score >= -1 && score <= 1);
  }

  console.log("\nTechnical validation passed.");

  if (similarityAB > similarityAC) {
    console.log("Semantic ranking matches our expectation.");
  } else {
    console.warn("Semantic ranking needs further evaluation.");
  }
};

main().catch((error) => {
  console.error("Embedding test failed:", error.status || error.name);

  process.exitCode = 1;
});
