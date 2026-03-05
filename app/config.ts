const [, , flag, prompt] = process.argv;
const apiKey = process.env.OPENROUTER_API_KEY;
const baseURL =
  process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1";

export { flag, prompt, apiKey, baseURL };
