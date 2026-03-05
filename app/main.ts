import fs from "fs";
import type { ChatCompletionMessageParam } from "openai/resources.js";
import { prompt } from "./config";
import getAIClient from "./aiClient";
import { AVAILABLE_TOOLS } from "./constant";
import { IToolCallEnum } from "./types";
import { execSync } from "child_process";

async function main() {
  const client = getAIClient();
  const messages: ChatCompletionMessageParam[] = [
    {
      role: "user",
      content: prompt,
    },
  ];
  while (true) {
    const response = await client.chat.completions.create({
      model: "anthropic/claude-haiku-4.5",
      messages,
      tools: AVAILABLE_TOOLS,
    });
    if (!response.choices || response.choices.length === 0) {
      throw new Error("no choices in response");
    }
    if (response.choices[0].finish_reason === "stop") {
      console.log(response.choices[0].message.content);
      break;
    }
    const llmResponse = response.choices[0].message;
    messages.push(llmResponse);
    if (
      response.choices[0].message.tool_calls &&
      response.choices[0].message.tool_calls.length > 0
    ) {
      const tool_calls = response.choices[0].message.tool_calls;
      for (let i = 0; i < tool_calls.length; i++) {
        const tool_call = tool_calls[i];
        if (tool_call.type === "function") {
          const args = tool_call.function.arguments;
          let argsJSON: Record<string, string> = {};
          try {
            argsJSON = JSON.parse(args);
          } catch (e) {
            console.log("Invalid JSON!!");
          }
          const functionName = tool_call.function.name;
          let content: string = "";
          try {
            if (functionName === IToolCallEnum.READ_FILE) {
              if (argsJSON["file_path"]) {
                content = fs.readFileSync(argsJSON["file_path"], "utf-8");
              }
            } else if (functionName === IToolCallEnum.WRITE_FILE) {
              if (argsJSON["file_path"] && argsJSON["content"]) {
                fs.writeFileSync(
                  argsJSON["file_path"],
                  argsJSON["content"],
                  "utf-8",
                );
                content = "Successfully wrote file";
              }
            } else if (functionName === IToolCallEnum.BASH) {
              if (argsJSON["command"]) {
                content = execSync(argsJSON["command"], {
                  encoding: "utf-8",
                });
              }
            } else {
              content = `Unknown tool: ${functionName}`;
            }
          } catch (e) {
            messages.push({
              role: "tool",
              tool_call_id: tool_call.id,
              content: `Error executing ${functionName}: ${e instanceof Error ? e.message : String(e)}`,
            });
          }
          const toolCallResult: ChatCompletionMessageParam = {
            role: "tool",
            tool_call_id: tool_call.id,
            content,
          };
          messages.push(toolCallResult);
        }
      }
    } else {
      console.log(response.choices[0].message.content);
    }
  }
}

main();
