const express = require("express");
const { userAuth } = require("../middleware/auth");
const Connectionrequest = require("../models/connectionRequest");
const User = require("../models/user");
const userRouter = express.Router();
const USER_SAFE_DATA = "firstName lastName photoUrl age gender about skills";
// const { rankDevelopers } = require("../services/recommendation.service");
// const MAX_CANDIDATES = 200;
const { getDeveloperFeed } = require("../services/feed.service");
const { runDeveloperAgent } = require("../services/agent.service");
const { createFeedRateLimiter } = require("../middleware/feedRateLimiter");
const { searchDevelopers } = require("../services/search.service");

const { aiRateLimiter } = require("../middleware/aiRateLimiter");
const feedRateLimiter = createFeedRateLimiter();
const { askDeveloperAssistant } = require("../services/rag.service");
const { askWithTools } = require("../services/functionCalling.service");
const { runMcpAgent } = require("../services/mcpAgent.service");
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

userRouter.get("/feed", userAuth, feedRateLimiter, async (req, res) => {
  try {
    const rawPage = req.query.page ?? "1";

    const rawLimit = req.query.limit ?? "10";

    const isPositiveInteger = (value) =>
      typeof value === "string" &&
      /^[1-9]\d*$/.test(value) &&
      Number.isSafeInteger(Number(value));

    if (!isPositiveInteger(rawPage) || !isPositiveInteger(rawLimit)) {
      return res.status(400).json({
        message: "Invalid pagination parameters",
      });
    }

    const page = Number(rawPage);

    const limit = Math.min(Number(rawLimit), 50);

    const skip = (page - 1) * limit;

    if (!Number.isSafeInteger(skip) || skip >= 200) {
      return res.status(400).json({
        message: "Requested page exceeds feed window",
      });
    }

    const loggedInUser = await User.findById(req.user._id)
      .select(
        "skills about" +
          " +profileEmbedding" +
          " +embeddingModel" +
          " +embeddingHash",
      )
      .lean();

    if (!loggedInUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const connectionRequests = await Connectionrequest.find({
      $or: [
        {
          fromUserId: loggedInUser._id,
        },
        {
          toUserId: loggedInUser._id,
        },
      ],
    })
      .select("fromUserId toUserId")
      .lean();

    const hiddenUsers = new Set([String(loggedInUser._id)]);

    connectionRequests.forEach((connection) => {
      hiddenUsers.add(String(connection.fromUserId));

      hiddenUsers.add(String(connection.toUserId));
    });

    const result = await getDeveloperFeed(
      loggedInUser,
      Array.from(hiddenUsers),
      page,
      limit,
    );

    return res.status(200).json(result);
  } catch (error) {
    console.error("Feed retrieval failed:", error.name);

    return res.status(500).json({
      message: "Unable to load developer feed",
    });
  }
});

userRouter.post(
  "/developers/search",
  userAuth,
  aiRateLimiter,
  async (req, res) => {
    try {
      const query = req.body?.query;

      if (
        typeof query !== "string" ||
        query.trim().length < 3 ||
        query.length > 300
      ) {
        return res.status(400).json({
          message: "Search query must contain 3 to 300 characters",
        });
      }

      const currentUser = req.user;

      const connections = await Connectionrequest.find({
        $or: [{ fromUserId: currentUser._id }, { toUserId: currentUser._id }],
      })
        .select("fromUserId toUserId")
        .lean();

      const hiddenUsers = new Set([String(currentUser._id)]);

      connections.forEach((connection) => {
        hiddenUsers.add(String(connection.fromUserId));

        hiddenUsers.add(String(connection.toUserId));
      });

      const result = await searchDevelopers(
        currentUser,
        query.trim(),
        [...hiddenUsers],
        10,
      );

      if (!result.semanticAvailable && result.data.length === 0) {
        return res.status(503).json({
          message: "Semantic search is temporarily unavailable",
        });
      }

      return res.status(200).json(result);
    } catch (error) {
      console.error("Developer search failed:", error.name);

      return res.status(500).json({
        message: "Unable to search developers",
      });
    }
  },
);
userRouter.post("/ai/assistant", userAuth, aiRateLimiter, async (req, res) => {
  try {
    const question = req.body?.question;

    if (
      typeof question !== "string" ||
      question.trim().length < 3 ||
      question.length > 300
    ) {
      return res.status(400).json({
        message: "Question must contain 3 to 300 characters",
      });
    }

    const currentUser = req.user;

    const connections = await Connectionrequest.find({
      $or: [{ fromUserId: currentUser._id }, { toUserId: currentUser._id }],
    })
      .select("fromUserId toUserId")
      .lean();

    const hiddenUsers = new Set([String(currentUser._id)]);

    connections.forEach((connection) => {
      hiddenUsers.add(String(connection.fromUserId));

      hiddenUsers.add(String(connection.toUserId));
    });

    const result = await askDeveloperAssistant(currentUser, question.trim(), [
      ...hiddenUsers,
    ]);

    return res.status(200).json(result);
  } catch (error) {
    console.error("AI assistant failed:", error.name);

    return res.status(502).json({
      message: "AI assistant is temporarily unavailable",
    });
  }
});
userRouter.post("/ai/tools", userAuth, aiRateLimiter, async (req, res) => {
  try {
    const question = req.body?.question;

    if (
      typeof question !== "string" ||
      question.trim().length < 3 ||
      question.length > 300
    ) {
      return res.status(400).json({
        message: "Invalid question",
      });
    }

    const currentUser = req.user;

    const connections = await Connectionrequest.find({
      $or: [{ fromUserId: currentUser._id }, { toUserId: currentUser._id }],
    })
      .select("fromUserId toUserId")
      .lean();

    const hiddenUsers = new Set([String(currentUser._id)]);

    connections.forEach((connection) => {
      hiddenUsers.add(String(connection.fromUserId));

      hiddenUsers.add(String(connection.toUserId));
    });

    const result = await askWithTools(currentUser, question.trim(), [
      ...hiddenUsers,
    ]);

    return res.status(200).json(result);
  } catch (error) {
    console.error("AI tool execution failed:", error.name);

    return res.status(502).json({
      message: "AI tools temporarily unavailable",
    });
  }
});
userRouter.post("/ai/agent", userAuth, aiRateLimiter, async (req, res) => {
  try {
    const question = req.body?.question;

    if (
      typeof question !== "string" ||
      question.trim().length < 3 ||
      question.length > 300
    ) {
      return res.status(400).json({
        message: "Invalid agent question",
      });
    }

    const currentUser = req.user;

    const connections = await Connectionrequest.find({
      $or: [{ fromUserId: currentUser._id }, { toUserId: currentUser._id }],
    })
      .select("fromUserId toUserId")
      .lean();

    const hiddenUsers = new Set([String(currentUser._id)]);

    connections.forEach((connection) => {
      hiddenUsers.add(String(connection.fromUserId));

      hiddenUsers.add(String(connection.toUserId));
    });

    const result = await runDeveloperAgent(currentUser, question.trim(), [
      ...hiddenUsers,
    ]);

    return res.status(200).json(result);
  } catch (error) {
    console.error("AI agent failed:", error.name);

    return res.status(502).json({
      message: "AI agent temporarily unavailable",
    });
  }
});
userRouter.post("/ai/mcp", userAuth, aiRateLimiter, async (req, res) => {
  try {
    const question = req.body?.question;

    if (
      typeof question !== "string" ||
      question.trim().length < 3 ||
      question.length > 300
    ) {
      return res.status(400).json({
        message: "Invalid MCP question",
      });
    }

    const currentUser = req.user;

    const connections = await Connectionrequest.find({
      $or: [{ fromUserId: currentUser._id }, { toUserId: currentUser._id }],
    })
      .select("fromUserId toUserId")
      .lean();

    const hiddenUsers = new Set([String(currentUser._id)]);

    connections.forEach((connection) => {
      hiddenUsers.add(String(connection.fromUserId));

      hiddenUsers.add(String(connection.toUserId));
    });

    const result = await runMcpAgent(currentUser, question.trim(), [
      ...hiddenUsers,
    ]);

    return res.status(200).json(result);
  } catch (error) {
    console.error("MCP agent failed:", error.name);

    return res.status(502).json({
      message: "MCP assistant temporarily unavailable",
    });
  }
});
module.exports = userRouter;
