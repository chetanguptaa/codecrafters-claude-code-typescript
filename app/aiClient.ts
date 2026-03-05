import OpenAI from "openai";
import { apiKey, baseURL, flag, prompt } from "./config";

const getAIClient = () => {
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
  return client;
};

export default getAIClient;
