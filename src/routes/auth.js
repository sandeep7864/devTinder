const express = require("express");
const authRouter = express.Router();
const { validateSignUpData } = require("../utils/validation");
const User = require("../models/user");
const bcrypt = require("bcrypt");
const validator = require("validator");
//const jwt = require("jsonwebtoken");
const { setAuthCookie, clearAuthCookie } = require("../utils/authCookie");
const jwt = require("jsonwebtoken");

const { revokeToken } = require("../services/token.service");
const { createAuthRateLimiters } = require("../middleware/authRateLimiter");
const { loginIpLimiter, loginAccountLimiter, signupLimiter } =
  createAuthRateLimiters();

authRouter.post("/signup", signupLimiter, async (req, res) => {
  //console.log(req.body);
  try {
    // //creating a new instance of User model or moongoose model
    //const user = new User(req.body);
    const { firstName, lastName, emailid, password } = req.body;
    //validation of data
    validateSignUpData(req);
    //password encryption
    const passwordHash = await bcrypt.hash(password, 10);
    const user = new User({
      firstName,
      lastName,
      emailid,
      password: passwordHash,
      //   gender,
    });
    // console.log("after signup");
    const saveduser = await user.save();
    const token = await saveduser.getJWT();
    // console.log(token);
    // res.cookie("token", token, {
    //   expires: new Date(Date.now() + 8 * 3600000),
    // });
    setAuthCookie(res, token);
    res.json({ message: "user added successfully", data: saveduser });
  } catch (err) {
    res.status(400).send("Error." + err);
  }
});
authRouter.post("/login", loginIpLimiter, loginAccountLimiter, async (req, res) => {
  try {
    // console.log(req.body);
    const { emailid, password } = req.body;
    const CheckValidEmailid = validator.isEmail(emailid);
    if (!CheckValidEmailid) {
      throw new Error("Invalid Credentials");
    }
    const user = await User.findOne({ emailid: emailid });
    if (!user) {
      throw new Error("Invalid Credentials");
    }
    const isPasswordValid = await user.validatePassword(password);
    if (isPasswordValid) {
      // const token = await jwt.sign({ _id: user._id }, "DEV@TINDER$790", {
      //   expiresIn: "1d",
      // });
      const token = await user.getJWT();
      // console.log(token);
      // res.cookie("token", token, {
      //   expires: new Date(Date.now() + 8 * 3600000),
      // });
      setAuthCookie(res, token);
      res.send(user);
    } else {
      throw new Error("Invalid Credentials");
    }
  } catch (err) {
    res.status(400).send("Error.jj-" + err);
  }
});
authRouter.post("/logout", async (req, res) => {
  const token = req.cookies?.token;

  if (!token) {
    clearAuthCookie(res);

    return res.send("Logout successful");
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      message: "Authentication unavailable",
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    clearAuthCookie(res);

    return res.send("Logout successful");
  }

  try {
    if (!Number.isFinite(decoded.exp)) {
      return res.status(401).json({
        message: "Invalid session",
      });
    }

    await revokeToken(token, new Date(decoded.exp * 1000));

    clearAuthCookie(res);

    return res.send("Logout successful");
  } catch (error) {
    console.error("Logout failed:", error.name);

    return res.status(500).json({
      message: "Unable to revoke session",
    });
  }
});
module.exports = authRouter;
