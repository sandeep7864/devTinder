const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");

const { z } = require("zod");

const { executeTool } = require("../services/aiTools.service");

const createMcpServer = (currentUser, excludedUserIds) => {
  const server = new McpServer({
    name: "developer-network-mcp",
    version: "1.0.0",
  });

  const runTool = async (name, args) => {
    const result = await executeTool(name, args, currentUser, excludedUserIds);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result),
        },
      ],
    };
  };

  server.registerTool(
    "getMyProfile",
    {
      description: "Retrieve the authenticated developer profile",
      inputSchema: {},
    },
    async () => runTool("getMyProfile", {}),
  );

  server.registerTool(
    "getMyConnections",
    {
      description: "Retrieve accepted developer connections",
      inputSchema: {},
    },
    async () => runTool("getMyConnections", {}),
  );

  server.registerTool(
    "searchDevelopers",
    {
      description: "Search developers using technical requirements",
      inputSchema: {
        query: z.string().trim().min(3).max(300),
      },
    },
    async ({ query }) => runTool("searchDevelopers", { query }),
  );

  return server;
};

module.exports = { createMcpServer };
