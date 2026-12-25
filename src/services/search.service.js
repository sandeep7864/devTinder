const User = require("../models/user");

const { generateEmbedding } = require("./embedding.service");

const { searchSimilarDevelopers } = require("./vectorSearch.service");

const { vectorScoreToCosine } = require("../utils/vectorScore");

const STOP_WORDS = new Set([
  "find",
  "developer",
  "developers",
  "with",
  "and",
  "the",
  "for",
  "experience",
  "skills",
  "in",
  "a",
  "looking",
  "who",
  "have",
  "has",
]);

const extractKeywords = (query) => {
  const words = query.toLowerCase().match(/[a-z0-9+#.]+/g) || [];

  return [
    ...new Set(
      words.filter((word) => /[a-z0-9]/.test(word) && !STOP_WORDS.has(word)),
    ),
  ].slice(0, 10);
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const mergeSearchResults = (semanticResults, keywordResults, limit) => {
  const results = new Map();

  const addResults = (developers, source) => {
    developers.forEach((developer, index) => {
      const id = String(developer._id);

      const existing = results.get(id) || {
        ...developer,
        searchScore: 0,
        searchSources: [],
      };

      existing.searchScore += 1 / (60 + index + 1);

      existing.searchSources.push(source);

      results.set(id, existing);
    });
  };

  addResults(semanticResults, "semantic");
  addResults(keywordResults, "keyword");

  return [...results.values()]
    .sort((a, b) => b.searchScore - a.searchScore)
    .slice(0, limit);
};

const searchDevelopers = async (
  currentUser,
  query,
  excludedUserIds,
  limit = 10,
) => {
  const keywords = extractKeywords(query);

  const hiddenIds = [
    ...new Set([String(currentUser._id), ...excludedUserIds.map(String)]),
  ];

  let semanticResults = [];
  let keywordResults = [];
  let semanticAvailable = true;

  try {
    const queryVector = await generateEmbedding(query);

    const developers = await searchSimilarDevelopers(currentUser, 30, {
      queryVector,
      excludedUserIds: hiddenIds,
      numCandidates: 600,
    });

    semanticResults = developers.map(({ vectorSearchScore, ...developer }) => ({
      ...developer,
      similarityScore: vectorScoreToCosine(vectorSearchScore),
    }));
  } catch (error) {
    semanticAvailable = false;

    console.error("Semantic search unavailable:", error.name);
  }

  if (keywords.length > 0) {
    const patterns = keywords.map((word) => new RegExp(escapeRegex(word), "i"));

    keywordResults = await User.find({
      _id: { $nin: hiddenIds },

      $or: [{ skills: { $in: patterns } }, { about: { $in: patterns } }],
    })
      .select("firstName lastName photoUrl skills about age gender")
      .sort({ _id: 1 })
      .limit(100)
      .maxTimeMS(5000)
      .lean();

    const keywordScore = (developer) => {
      const text = [...(developer.skills || []), developer.about || ""]
        .join(" ")
        .toLowerCase();

      return keywords.filter((keyword) => text.includes(keyword)).length;
    };

    keywordResults.sort((a, b) => keywordScore(b) - keywordScore(a));

    keywordResults = keywordResults.slice(0, 30);
  }

  const data = mergeSearchResults(semanticResults, keywordResults, limit);

  return {
    data,
    semanticAvailable,
    searchMode:
      semanticResults.length && keywordResults.length
        ? "hybrid"
        : semanticResults.length
          ? "semantic"
          : keywordResults.length
            ? "keyword"
            : "none",
  };
};

module.exports = {
  searchDevelopers,
  extractKeywords,
  mergeSearchResults,
};
