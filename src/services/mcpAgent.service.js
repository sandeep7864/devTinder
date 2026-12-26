const { createMcpClient } = require("../mcp/client");

const { runDeveloperAgent } = require("./agent.service");

const runMcpAgent = async (currentUser, question, excludedUserIds) => {
  const { client, close } = await createMcpClient(currentUser, excludedUserIds);

  try {
    // Discover available MCP tools
    const discovery = await client.listTools();

    const availableTools = new Set(discovery.tools.map((tool) => tool.name));

    // Execute agent tools through MCP
    const result = await runDeveloperAgent(
      currentUser,
      question,
      excludedUserIds,
      {
        executeTool: async (name, args) => {
          if (!availableTools.has(name)) {
            throw new Error("Unsupported MCP tool");
          }

          const response = await client.callTool({
            name,
            arguments: args || {},
          });

          if (response.isError) {
            throw new Error("MCP tool failed");
          }

          const content = response.content?.find(
            (item) => item.type === "text",
          );

          if (!content) {
            throw new Error("Invalid MCP tool response");
          }

          return JSON.parse(content.text);
        },
      },
    );

    return {
      ...result,
      transport: "mcp",
      discoveredTools: [...availableTools],
    };
  } finally {
    await close();
  }
};

module.exports = { runMcpAgent };
