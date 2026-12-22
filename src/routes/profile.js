const express = require("express");
const User = require("../models/user");
const { updateProfileEmbedding } = require("../services/embedding.service");
const profileRouter = express.Router();
const { userAuth } = require("../middleware/auth.js");
const { validateEditProfileData } = require("../utils/validation.js");
profileRouter.get("/Profile/view", userAuth, async (req, res) => {
  try {
    const user = req.user;
    res.send(user);
  } catch (err) {
    res.status(400).send("Error.-" + err.message);
  }
});

profileRouter.patch("/profile/edit", userAuth, async (req, res) => {
  try {
    if (!validateEditProfileData(req)) {
      return res.status(400).send("Invalid edit request");
    }
    const loggedInUser = req.user;
    console.log(loggedInUser);
    Object.keys(req.body).forEach((key) => (loggedInUser[key] = req.body[key]));
    await loggedInUser.save();
    console.log(loggedInUser);
    res.send({
      message: `${loggedInUser.firstName}, Your profile updated successfully`,

      data: loggedInUser.toJSON(),
    });
  } catch (error) {
    console.error("Profile update failed:", error.name);

    return res
      .status(error.name === "ValidationError" ? 400 : 500)
      .send("Unable to update profile");
  }
});

module.exports = profileRouter;
