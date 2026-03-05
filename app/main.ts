import OpenAI from "openai";
import type { ChatCompletionTool } from "openai/resources";
import fs from "fs";

async function main() {
  const data = fs.readFileSync("./app.py");
  console.log(data.toString());
  const [, , flag, prompt] = process.argv;
  const apiKey = process.env.OPENROUTER_API_KEY;
  const baseURL =
    process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1";

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }
  if (flag !== "-p" || !prompt) {
    throw new Error("error: -p flag is required");
  }

  const client = new OpenAI({
    apiKey: apiKey,
    baseURL: baseURL,
  });

  const AVAILABLE_TOOLS: ChatCompletionTool[] = [
    {
      type: "function",
      function: {
        name: "Read",
        description: "Read and return the contents of a file",
        parameters: {
          type: "object",
          properties: {
            file_path: {
              type: "string",
              description: "The path to the file to read",
            },
          },
          required: ["file_path"],
        },
      },
    },
  ];

  const response = await client.chat.completions.create({
    model: "anthropic/claude-haiku-4.5",
    messages: [{ role: "user", content: prompt }],
    tools: AVAILABLE_TOOLS,
  });

  if (!response.choices || response.choices.length === 0) {
    throw new Error("no choices in response");
  }

  // You can use print statements as follows for debugging, they'll be visible when running tests.
  console.error("Logs from your program will appear here!");

  if (
    response.choices[0].message.tool_calls &&
    response.choices[0].message.tool_calls.length > 0
  ) {
    const first_tool_call = response.choices[0].message.tool_calls[0];
    if (first_tool_call.type === "function") {
      const args = first_tool_call.function.arguments;
      let argsJSON: Record<string, string> | null = null;
      try {
        argsJSON = JSON.parse(args);
      } catch (e) {
        console.log("Invalid JSON!!");
      }
      if (argsJSON && argsJSON["file_path"]) {
        const data = fs.readFileSync(argsJSON["file_path"]);
        console.log(data.toString().trim());
      }
    }
  } else {
    console.log(response.choices[0].message.content);
  }
}

main();
