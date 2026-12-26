require("dotenv").config();

const test = require("node:test");
const assert = require("node:assert/strict");

const {
  runDeveloperAgent,
  MAX_ITERATIONS,
  MAX_TOOL_CALLS,
} = require("./agent.service");

const user = {
  _id: "123",
  skills: ["React"],
};

const toolResponse = (name, args = {}) => ({
  functionCalls: [{ name, args }],
  candidates: [
    {
      content: {
        role: "model",
        parts: [
          {
            functionCall: { name, args },
          },
        ],
      },
    },
  ],
});

test("agent execution limits are configured", () => {
  assert.equal(MAX_ITERATIONS, 5);
  assert.equal(MAX_TOOL_CALLS, 6);
});

test("agent returns direct final answer", async () => {
  const result = await runDeveloperAgent(user, "Hello", [], {
    generateContent: async () => ({
      text: "Hello developer",
    }),
  });

  assert.equal(result.answer, "Hello developer");
  assert.equal(result.iterations, 1);
  assert.equal(result.totalToolCalls, 0);
});

test("agent executes multiple sequential tools", async () => {
  const responses = [
    toolResponse("getMyProfile"),

    toolResponse("searchDevelopers", {
      query: "Node.js developers",
    }),

    {
      text: "Recommended backend developers",
    },
  ];

  const result = await runDeveloperAgent(
    user,
    "Find complementary developers",
    [],
    {
      generateContent: async () => responses.shift(),

      executeTool: async () => ({
        success: true,
      }),
    },
  );

  assert.deepEqual(result.toolsUsed, ["getMyProfile", "searchDevelopers"]);

  assert.equal(result.iterations, 3);
  assert.equal(result.totalToolCalls, 2);
  assert.equal(result.status, "completed");
});

test("agent stops at maximum iterations", async () => {
  let requests = 0;

  const result = await runDeveloperAgent(user, "Find developers", [], {
    generateContent: async () => {
      requests++;

      if (requests <= MAX_ITERATIONS) {
        return toolResponse("getMyProfile");
      }

      return {
        text: "Partial answer",
      };
    },

    executeTool: async () => ({
      success: true,
    }),
  });

  assert.equal(result.iterations, MAX_ITERATIONS);
  assert.equal(result.status, "limit_reached");
  assert.equal(requests, MAX_ITERATIONS + 1);
});

test("agent rejects empty model response", async () => {
  await assert.rejects(
    runDeveloperAgent(user, "Find developers", [], {
      generateContent: async () => ({
        text: "",
      }),
    }),
    /Empty agent response/,
  );
});

test("agent enforces total tool call budget", async () => {
  let requests = 0;

  const result = await runDeveloperAgent(user, "Find developers", [], {
    generateContent: async () => {
      requests++;

      if (requests === 1) {
        return {
          functionCalls: Array.from({ length: MAX_TOOL_CALLS + 1 }, () => ({
            name: "getMyProfile",
            args: {},
          })),
        };
      }

      return {
        text: "Execution limit reached",
      };
    },

    executeTool: async () => {
      throw new Error("Should not execute");
    },
  });

  assert.equal(result.totalToolCalls, 0);
  assert.equal(result.status, "limit_reached");
});
