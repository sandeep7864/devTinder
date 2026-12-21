const express = require("express");
const { userAuth } = require("../middleware/auth");
const Connectionrequest = require("../models/connectionRequest");
const User = require("../models/user");
const userRouter = express.Router();
const USER_SAFE_DATA = "firstName lastName photoUrl age gender about skills";
const { rankDevelopers } = require("../services/recommendation.service");
const MAX_CANDIDATES = 200;
userRouter.get("/user/requests/received", userAuth, async (req, res) => {
  try {
    const loggendInUser = req.user;
    const connectionRequests = await Connectionrequest.find({
      toUserId: loggendInUser._id,
      status: "interested",
    })
      //   .populate("fromUserId", ["firstName", "lastName"]); //filter using array
      .populate("fromUserId", USER_SAFE_DATA); //filter using string
    res.json({
      message: "Data fetched successfully.",
      data: connectionRequests,
    });
  } catch (err) {
    res.status(400).send("ERROR: " + err.message);
  }
});
userRouter.get("/user/connections", userAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const connectionRequest = await Connectionrequest.find({
      $or: [
        { toUserId: loggedInUser._id, status: "accepted" },
        { fromUserId: loggedInUser._id, status: "accepted" },
      ],
    })
      .populate("fromUserId", USER_SAFE_DATA)
      .populate("toUserId", USER_SAFE_DATA);
    const data = connectionRequest.map((row) => {
      if (row.fromUserId._id.toString() === loggedInUser._id.toString()) {
        return row.toUserId;
      }
      return row.fromUserId;
    });
    res.json({
      // message: "Accepted request fetched",
      data: data,
    });
  } catch (err) {
    res.status(400).json({
      message: err.message,
    });
  }
});

userRouter.get("/feed", userAuth, async (req, res) => {
  try {
    const requestedPage = Number(req.query.page ?? 1);
    const requestedLimit = Number(req.query.limit ?? 10);

    if (
      !Number.isSafeInteger(requestedPage) ||
      requestedPage < 1 ||
      !Number.isSafeInteger(requestedLimit) ||
      requestedLimit < 1
    ) {
      return res.status(400).json({
        message: "Invalid pagination parameters",
      });
    }

    const page = requestedPage;
    const limit = Math.min(requestedLimit, 50);
    const skip = (page - 1) * limit;

    if (!Number.isSafeInteger(skip)) {
      return res.status(400).json({
        message: "Invalid page number",
      });
    }

    const loggedInUser = await User.findById(req.user._id)
      .select(
        "skills about +profileEmbedding " + "+embeddingModel +embeddingHash",
      )
      .lean();

    if (!loggedInUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const connectionRequests = await Connectionrequest.find({
      $or: [{ fromUserId: loggedInUser._id }, { toUserId: loggedInUser._id }],
    })
      .select("fromUserId toUserId")
      .lean();

    const hiddenUsers = new Set([loggedInUser._id.toString()]);

    connectionRequests.forEach((request) => {
      hiddenUsers.add(request.fromUserId.toString());

      hiddenUsers.add(request.toUserId.toString());
    });

    const candidates = await User.find({
      _id: {
        $nin: Array.from(hiddenUsers),
      },
    })
      .select(
        USER_SAFE_DATA + " +profileEmbedding +embeddingModel +embeddingHash",
      )
      .sort({ _id: 1 })
      .limit(MAX_CANDIDATES + 1)
      .lean();

    const candidatePoolTruncated = candidates.length > MAX_CANDIDATES;

    const candidatePool = candidates.slice(0, MAX_CANDIDATES);

    const rankedDevelopers = rankDevelopers(loggedInUser, candidatePool);

    const paginatedDevelopers = rankedDevelopers.slice(skip, skip + limit);

    return res.status(200).json({
      data: paginatedDevelopers,

      pagination: {
        page,
        limit,
        totalCandidates: candidatePool.length,
        totalPages: Math.ceil(candidatePool.length / limit),
        hasMore: skip + limit < candidatePool.length,
        candidatePoolTruncated,
      },
    });
  } catch (error) {
    console.error("Feed ranking failed:", error.name);

    return res.status(500).json({
      message: "Unable to load developer feed",
    });
  }
});

module.exports = userRouter;
