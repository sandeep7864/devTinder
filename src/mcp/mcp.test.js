require("dotenv").config();

const test = require("node:test");
const assert = require("node:assert/strict");

const { createMcpClient } = require("./client");

const user = {
  _id: "123",
  firstName: "Test",
  lastName: "Developer",
  skills: ["React", "Node.js"],
  password: "private",
  emailid: "private@example.com",
};

const withClient = async (callback) => {
  const { client, close } = await createMcpClient(user, []);

  try {
    await callback(client);
  } finally {
    await close();
  }
};

test("MCP discovers three registered tools", async () => {
  await withClient(async (client) => {
    const result = await client.listTools();

    assert.equal(result.tools.length, 3);

    assert.deepEqual(result.tools.map((tool) => tool.name).sort(), [
      "getMyConnections",
      "getMyProfile",
      "searchDevelopers",
    ]);
  });
});

test("MCP retrieves authenticated profile", async () => {
  await withClient(async (client) => {
    const result = await client.callTool({
      name: "getMyProfile",
      arguments: {},
    });

    assert.notEqual(result.isError, true);

    const data = JSON.parse(result.content[0].text);

    assert.equal(data.profile.developerId, "123");
    assert.deepEqual(data.profile.skills, ["React", "Node.js"]);
  });
});

test("MCP excludes private profile fields", async () => {
  await withClient(async (client) => {
    const result = await client.callTool({
      name: "getMyProfile",
      arguments: {},
    });

    const data = JSON.parse(result.content[0].text);

    assert.equal(data.profile.password, undefined);
    assert.equal(data.profile.emailid, undefined);
  });
});

test("MCP rejects invalid search arguments", async () => {
  await withClient(async (client) => {
    const result = await client.callTool({
      name: "searchDevelopers",
      arguments: {
        query: "",
      },
    });

    assert.equal(result.isError, true);
  });
});

test("MCP rejects unsupported tools", async () => {
  await withClient(async (client) => {
    const result = await client.callTool({
      name: "deleteUser",
      arguments: {},
    });

    assert.equal(result.isError, true);
  });
});
