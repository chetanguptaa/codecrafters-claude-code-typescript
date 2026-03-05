import fs from "fs";
import type { ChatCompletionMessageParam } from "openai/resources.js";
import { prompt } from "./config";
import getAIClient from "./aiClient";
import { AVAILABLE_TOOLS } from "./constant";
import { IToolCallEnum } from "./types";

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
          if (tool_call.function.name === IToolCallEnum.READ_FILE) {
            const args = tool_call.function.arguments;
            let argsJSON: Record<string, string> = {};
            try {
              argsJSON = JSON.parse(args);
            } catch (e) {
              console.log("Invalid JSON!!");
            }
            if (argsJSON["file_path"]) {
              const data = fs.readFileSync(argsJSON["file_path"]);
              const tool_call_result: ChatCompletionMessageParam = {
                role: "tool",
                tool_call_id: tool_call.id,
                content: data.toString(),
              };
              messages.push(tool_call_result);
            }
          } else if (tool_call.function.name === IToolCallEnum.WRITE_FILE) {
            const args = tool_call.function.arguments;
            let argsJSON: Record<string, string> = {};
            try {
              argsJSON = JSON.parse(args);
            } catch (e) {
              console.log("Invalid JSON!!");
            }
            console.log("args json is what ", args);
            // if (argsJSON["file_path"]) {
            //   const data = fs.readFileSync(argsJSON["file_path"]);
            //   const tool_call_result: ChatCompletionMessageParam = {
            //     role: "tool",
            //     tool_call_id: tool_call.id,
            //     content: data.toString(),
            //   };
            //   messages.push(tool_call_result);
            // }
          }
        }
      }
    } else {
      console.log(response.choices[0].message.content);
    }
  }
}

main();
