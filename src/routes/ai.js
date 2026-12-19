const express = require("express");
const { userAuth } = require("../middleware/auth");
const { generateBio, analyzeResume } = require("../services/ai.service");

const { uploadResume } = require("../middleware/upload");
const User = require("../models/user");
const { aiRateLimiter } = require("../middleware/aiRateLimiter");
const { updateProfileEmbedding } = require("../services/embedding.service");
const aiRouter = express.Router();

aiRouter.post("/ai/generate-bio", userAuth, aiRateLimiter, async (req, res) => {
  try {
    const { skills = [], about = "", tone = "professional" } = req.body || {};

    const allowedTones = ["professional", "friendly", "concise"];

    if (
      !Array.isArray(skills) ||
      skills.length > 20 ||
      !skills.every(
        (skill) =>
          typeof skill === "string" &&
          skill.trim().length > 0 &&
          skill.length <= 50,
      ) ||
      typeof about !== "string" ||
      about.length > 1000 ||
      !allowedTones.includes(tone)
    ) {
      return res.status(400).json({
        message: "Invalid profile information",
      });
    }

    if (!skills.length && !about.trim()) {
      return res.status(400).json({
        message: "Provide skills or profile information",
      });
    }

    const bio = await generateBio({
      skills,
      about,
      tone,
    });

    return res.status(200).json({
      message: "Bio generated successfully",
      data: { bio },
    });
  } catch (error) {
    console.error(error);

    return res.status(502).json({
      message: "Unable to generate bio. Please try again.",
    });
  }
});

aiRouter.post(
  "/ai/analyze-resume",
  userAuth,
  aiRateLimiter,
  uploadResume,

  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "Please upload a PDF resume",
        });
      }

      const isPdf =
        req.file.buffer.subarray(0, 5).toString("ascii") === "%PDF-";

      if (!isPdf) {
        return res.status(400).json({
          message: "Invalid PDF file",
        });
      }
      console.log(req.file.buffer);
      const profileData = await analyzeResume(req.file.buffer);
      console.log(profileData);

      return res.status(200).json({
        message: "Resume analyzed successfully",
        data: profileData,
      });
    } catch (error) {
      console.error("Resume analysis failed:", error.name);

      return res.status(502).json({
        message: "Unable to analyze resume. Please try again.",
      });
    }
  },
);

aiRouter.post(
  "/ai/refresh-embedding",
  userAuth,
  aiRateLimiter,
  async (req, res) => {
    try {
      const user = await User.findById(req.user._id).select(
        "+profileEmbedding +embeddingModel +embeddingHash",
      );

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      const updated = await updateProfileEmbedding(user);

      if (user.isModified()) {
        await user.save();
      }

      return res.status(200).json({
        message: updated
          ? "Embedding generated successfully"
          : "No embedding update required",

        data: {
          hasEmbedding: Boolean(user.profileEmbedding?.length),

          dimensions: user.profileEmbedding?.length || 0,
        },
      });
    } catch (error) {
      console.error("Embedding refresh failed:", error);

      return res.status(502).json({
        message: "Unable to refresh embedding",
      });
    }
  },
);

module.exports = aiRouter;
