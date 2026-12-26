const { Client } = require("@modelcontextprotocol/sdk/client/index.js");

const { InMemoryTransport } = require("@modelcontextprotocol/sdk/inMemory.js");

const { createMcpServer } = require("./server");

const createMcpClient = async (currentUser, excludedUserIds) => {
  const server = createMcpServer(currentUser, excludedUserIds);

  const client = new Client({
    name: "developer-agent-client",
    version: "1.0.0",
  });

  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();

  const close = async () => {
    await Promise.allSettled([client.close(), server.close()]);
  };

  try {
    await server.connect(serverTransport);
    await client.connect(clientTransport);

    return {
      client,
      close,
    };
  } catch (error) {
    await close();
    throw error;
  }
};

module.exports = { createMcpClient };
