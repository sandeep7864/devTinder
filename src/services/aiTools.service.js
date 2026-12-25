const { Type } = require("@google/genai");

const Connectionrequest = require("../models/connectionRequest");

const { searchDevelopers } = require("./search.service");

const toolDeclarations = [
  {
    name: "searchDevelopers",
    description: "Find eligible developers matching technical requirements.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: "Developer skills or requirements",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "getMyProfile",
    description: "Retrieve the authenticated user's professional profile.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: "getMyConnections",
    description: "Retrieve the authenticated user's accepted connections.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
];

const safeProfile = (user) => ({
  developerId: String(user._id),
  firstName: user.firstName,
  lastName: user.lastName,
  skills: user.skills || [],
  about: user.about || "",
});

const executeTool = async (name, args, currentUser, excludedUserIds) => {
  switch (name) {
    case "searchDevelopers": {
      const query = args?.query;

      if (
        typeof query !== "string" ||
        query.trim().length < 3 ||
        query.length > 300
      ) {
        throw new Error("Invalid search query");
      }

      const result = await searchDevelopers(
        currentUser,
        query.trim(),
        excludedUserIds,
        5,
      );

      if (!result.semanticAvailable && result.data.length === 0) {
        throw new Error("Search unavailable");
      }

      return {
        developers: result.data.map(safeProfile),
        searchMode: result.searchMode,
        semanticAvailable: result.semanticAvailable,
      };
    }

    case "getMyProfile":
      return {
        profile: safeProfile(currentUser),
      };

    case "getMyConnections": {
      const connections = await Connectionrequest.find({
        status: "accepted",
        $or: [{ fromUserId: currentUser._id }, { toUserId: currentUser._id }],
      })
        .limit(20)
        .populate("fromUserId", "firstName lastName skills about")
        .populate("toUserId", "firstName lastName skills about")
        .lean();

      const developers = connections
        .map((connection) =>
          String(connection.fromUserId?._id) === String(currentUser._id)
            ? connection.toUserId
            : connection.fromUserId,
        )
        .filter(Boolean)
        .map(safeProfile);

      return {
        connections: developers,
        returnedCount: developers.length,
        limit: 20,
      };
    }

    default:
      throw new Error("Unsupported AI tool");
  }
};

module.exports = {
  toolDeclarations,
  executeTool,
  safeProfile,
};
