const express = require("express");
const User = require("../models/user");
// const { updateProfileEmbedding } = require("../services/embedding.service");
const profileRouter = express.Router();
const { userAuth } = require("../middleware/auth.js");
const { validateEditProfileData } = require("../utils/validation.js");
const { aiRateLimiter } = require("../middleware/aiRateLimiter");
profileRouter.get("/Profile/view", userAuth, async (req, res) => {
  try {
    const user = req.user;
    res.send(user);
  } catch (err) {
    res.status(400).send("Error.-" + err.message);
  }
});

profileRouter.patch(
  "/profile/edit",
  userAuth,
  aiRateLimiter,
  async (req, res) => {
    try {
      if (!validateEditProfileData(req)) {
        return res.status(400).json({
          message: "Invalid edit request",
        });
      }

      const loggedInUser = await User.findById(req.user._id).select(
        "+profileEmbedding +embeddingModel +embeddingHash",
      );

      if (!loggedInUser) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      Object.keys(req.body).forEach((key) => {
        loggedInUser[key] = req.body[key];
      });

      await loggedInUser.validate();

      let embeddingAvailable = false;

      try {
        await updateProfileEmbedding(loggedInUser);

        embeddingAvailable = Boolean(loggedInUser.profileEmbedding?.length);
      } catch (error) {
        console.error("Embedding update failed:", error.name);

        loggedInUser.profileEmbedding = undefined;
        loggedInUser.embeddingModel = undefined;
        loggedInUser.embeddingHash = undefined;
      }

      await loggedInUser.save();

      return res.status(200).json({
        message:
          `${loggedInUser.firstName}, ` + "Your profile updated successfully",

        data: loggedInUser.toJSON(),

        ai: {
          embeddingAvailable,
        },
      });
    } catch (error) {
      console.error("Profile update failed:", error.name);

      return res.status(error.name === "ValidationError" ? 400 : 500).json({
        message: "Unable to update profile",
      });
    }
  },
);

module.exports = profileRouter;
