const { createHash } = require("node:crypto");
const { GoogleGenAI } = require("@google/genai");

const MODEL = process.env.GEMINI_EMBEDDING_MODEL;

const DIMENSIONS = Number(process.env.EMBEDDING_DIMENSIONS || 768);
const EMBEDDING_VERSION = "profile-similarity-v1";
if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing");
}

if (!MODEL) {
  throw new Error("GEMINI_EMBEDDING_MODEL is missing");
}

if (!Number.isInteger(DIMENSIONS) || DIMENSIONS <= 0 || DIMENSIONS > 3072) {
  throw new Error("Invalid embedding dimensions");
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});
// console.log(ai);

const buildProfileText = (user) => {
  const skills = Array.isArray(user.skills) ? user.skills : [];

  const normalizedSkills = skills
    .filter((skill) => typeof skill === "string")
    .map((skill) => skill.trim().toLowerCase())
    .filter(Boolean);

  const uniqueSkills = [...new Set(normalizedSkills)].sort();

  const about = typeof user.about === "string" ? user.about.trim() : "";

  if (!uniqueSkills.length && !about) {
    return "";
  }

  return `Skills: ${uniqueSkills.join(", ")}
About: ${about}`;
};

const generateEmbedding = async (text) => {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Embedding text is required");
  }
  // console.log(text);
  const response = await ai.models.embedContent({
    model: MODEL,

    contents: `task: sentence similarity | query: ${text.trim()}`,

    config: {
      outputDimensionality: DIMENSIONS,
    },
  });

  const vector = response.embeddings?.[0]?.values;

  if (
    !Array.isArray(vector) ||
    vector.length !== DIMENSIONS ||
    !vector.every(Number.isFinite) ||
    !vector.some((value) => value !== 0)
  ) {
    throw new Error("Invalid embedding response");
  }

  return vector;
};

const getProfileHash = (text) => {
  const hashInput = JSON.stringify([
    MODEL,
    DIMENSIONS,
    EMBEDDING_VERSION,
    text,
  ]);

  return createHash("sha256").update(hashInput).digest("hex");
};

const updateProfileEmbedding = async (
  user,
  embeddingGenerator = generateEmbedding,
) => {
  const text = buildProfileText(user);

  if (!text) {
    user.profileEmbedding = undefined;
    user.embeddingModel = undefined;
    user.embeddingHash = undefined;

    return false;
  }

  const newHash = getProfileHash(text);

  const existingVector = user.profileEmbedding;

  const hasValidVector =
    Array.isArray(existingVector) &&
    existingVector.length === DIMENSIONS &&
    existingVector.every(Number.isFinite) &&
    existingVector.some((value) => value !== 0);

  const isCacheValid =
    hasValidVector &&
    user.embeddingModel === MODEL &&
    user.embeddingHash === newHash;

  if (isCacheValid) {
    return false;
  }

  const vector = await embeddingGenerator(text);
  if (
    !Array.isArray(vector) ||
    vector.length !== DIMENSIONS ||
    !vector.every(Number.isFinite) ||
    !vector.some((value) => value !== 0)
  ) {
    throw new Error("Invalid embedding response");
  }
  user.profileEmbedding = vector;
  user.embeddingModel = MODEL;
  user.embeddingHash = newHash;

  return true;
};

module.exports = {
  buildProfileText,
  generateEmbedding,
  getProfileHash,
  updateProfileEmbedding,
  MODEL,
  DIMENSIONS,
  EMBEDDING_VERSION,
};
