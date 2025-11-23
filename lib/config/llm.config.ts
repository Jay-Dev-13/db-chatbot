import { AVAILABLE_MODELS, OllamaConfig } from "../types/llm.types";

export const DEFAULT_MODEL: AVAILABLE_MODELS = "llama3";

//  TODO: Move the baseUrl to environment variables
export const OLLAMA_CONFIG: OllamaConfig = {
  baseUrl: "http://localhost:11434",
  models: {
    qwen3: {
      name: "qwen3:8b",
      displayName: "Qwen 3 (8B)",
      temperature: 0.7,
      maxTokens: 2048,
    },
    gemma3: {
      name: "gemma3:latest",
      displayName: "Gemma 3",
      temperature: 0.7,
      maxTokens: 2048,
    },
    llama3: {
      name: "llama3.1:8b",
      displayName: "Llama 3.1 (8B)",
      temperature: 0.7,
      maxTokens: 2048,
    },
  },
};

export const LLM_SETTINGS = {
  streaming: true,
  timeout: 30000, // 30 seconds
  retries: 3,
};
