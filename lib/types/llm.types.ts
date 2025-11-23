export type AVAILABLE_MODELS = "qwen3" | "gemma3" | "llama3";

export interface OllamaConfig {
  baseUrl: string;
  models: {
    [key in AVAILABLE_MODELS]: ModelConfig;
  };
}

export interface ModelConfig {
  name: string;
  displayName: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
}
