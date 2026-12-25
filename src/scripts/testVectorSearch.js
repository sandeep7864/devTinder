require("dotenv").config();

const mongoose = require("mongoose");

const connectDB = require("../config/database");

const User = require("../models/user");

const { MODEL } = require("../services/embedding.service");

const { hasValidEmbedding } = require("../services/recommendation.service");

const { searchSimilarDevelopers } = require("../services/vectorSearch.service");

const run = async () => {
  try {
    await connectDB();

    console.log("Database connected");

    const users = await User.find({
      embeddingModel: MODEL,
      "profileEmbedding.0": {
        $exists: true,
      },
    })
      .select(
        "firstName lastName skills about " +
          "+profileEmbedding +embeddingModel " +
          "+embeddingHash",
      )
      .limit(100)
      .lean();
    // console.log("users");
    // console.log(users);
    const currentUser = users.find(hasValidEmbedding);
    // console.log("currentUser");
    // console.log(currentUser);
    if (!currentUser) {
      throw new Error("No valid developer embedding found");
    }

    console.log("Query developer:", currentUser.firstName);

    console.log("Embedding dimensions:", currentUser.profileEmbedding.length);

    const results = await searchSimilarDevelopers(currentUser, 5);

    console.table(
      results.map((developer) => ({
        name: developer.firstName + " " + (developer.lastName || ""),

        vectorSearchScore: Number(developer.vectorSearchScore.toFixed(4)),

        cosineSimilarity: Number(
          (2 * developer.vectorSearchScore - 1).toFixed(4),
        ),
      })),
    );

    console.log("Developers retrieved:", results.length);
  } catch (error) {
    console.error(
      "Vector search test failed:",
      error.name,
      error.codeName || error.code || "",
    );

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
