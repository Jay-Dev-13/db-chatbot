import { DEFAULT_MODEL, OLLAMA_CONFIG } from "@/lib/config/llm.config";
import {
  AIMessage,
  HumanMessage,
  SystemMessage,
} from "@langchain/core/messages";
import { ChatOllama } from "@langchain/ollama";
import { AVAILABLE_MODELS, ModelConfig } from "../types/llm.types";

// TODO: Support model caching so that we don't have to initialize the model on each request
/**
 * LLM Service for managing interactions with Ollama models
 */
export class LLMService {
  private model: ChatOllama | null = null;
  private currentModelName: AVAILABLE_MODELS;
  private baseUrl: string;

  constructor(modelName: AVAILABLE_MODELS = DEFAULT_MODEL, baseUrl?: string) {
    this.currentModelName = modelName;
    this.baseUrl = baseUrl || OLLAMA_CONFIG.baseUrl;
  }

  /**
   * Initialize the LLM service with a specific model
   */
  async initialize(): Promise<void> {
    try {
      const modelConfig = this.getModelConfig(this.currentModelName);

      this.model = new ChatOllama({
        baseUrl: this.baseUrl,
        model: modelConfig.name,
        temperature: modelConfig.temperature,
        numPredict: modelConfig.maxTokens,
      });

      // Test connection by invoking with a simple message
      await this.model.invoke([new HumanMessage("Hello")]);

      console.log(
        `✅ LLM Service initialized with model: ${modelConfig.displayName}`,
      );
    } catch (error) {
      console.error("❌ Failed to initialize LLM service:", error);
      throw new Error(
        `Failed to initialize Ollama model. Make sure Ollama is running and the model '${
          this.getModelConfig(this.currentModelName).name
        }' is available.`,
      );
    }
  }

  /**
   * Send a message and get a response
   * @param message - User's message
   * @param systemPrompt - Optional system prompt to guide the AI
   * @returns AI's response
   */
  async chat(message: string, systemPrompt?: string): Promise<string> {
    if (!this.model) {
      throw new Error("LLM Service not initialized. Call initialize() first.");
    }

    try {
      const messages = [];

      if (systemPrompt) {
        messages.push(new SystemMessage(systemPrompt));
      }

      messages.push(new HumanMessage(message));

      const response = await this.model.invoke(messages);
      return response.content as string;
    } catch (error) {
      console.error("❌ Chat error:", error);
      throw new Error(
        `Failed to get response from LLM: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  }

  /**
   * Send a message with tool support
   * @param message - User's message
   * @param tools - Array of LangChain tools
   * @param systemPrompt - Optional system prompt
   * @returns AI's response and any tool calls
   */
  async chatWithTools(
    message: string,
    tools: any[],
    systemPrompt?: string,
    maxRetries: number = 3,
  ): Promise<{ response: string; toolCalls?: any[] }> {
    if (!this.model) {
      throw new Error("LLM Service not initialized. Call initialize() first.");
    }

    try {
      // Bind tools to the model
      const modelWithTools = this.model.bind({ tools });

      const messages: (HumanMessage | SystemMessage | AIMessage)[] = [];

      if (systemPrompt) {
        messages.push(new SystemMessage(systemPrompt));
      }

      messages.push(new HumanMessage(message));

      let lastError: any;

      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const response = await modelWithTools.invoke(messages);

          // Extract tool calls if any
          const toolCalls = (response as any).tool_calls || [];

          return {
            response: response.content as string,
            toolCalls,
          };
        } catch (error: any) {
          lastError = error;
          console.warn(`Attempt ${attempt + 1} failed:`, error.message);

          // Check if it's a schema validation error or similar
          // The error often contains the raw output in 'output' property if parsing failed
          if (attempt < maxRetries) {
            const errorMessage = error.message || "Unknown error";

            // If we have the raw output that failed parsing, add it to history so the model knows what it did
            if (error.output) {
              messages.push(new AIMessage(error.output));
            }

            // Add feedback message
            messages.push(
              new HumanMessage(
                `The previous tool call failed with error: "${errorMessage}". \n` +
                  `Please correct your output and ensure it strictly follows the tool schema.`,
              ),
            );

            continue;
          }

          throw error;
        }
      }

      throw lastError;
    } catch (error) {
      console.error("❌ Chat with tools error:", error);
      throw new Error(
        `Failed to get response from LLM: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  }

  /**
   * Stream a chat response (for real-time output)
   * @param message - User's message
   * @param systemPrompt - Optional system prompt
   * @param onChunk - Callback for each chunk of the response
   */
  async streamChat(
    message: string,
    onChunk: (chunk: string) => void,
    systemPrompt?: string,
  ): Promise<string> {
    if (!this.model) {
      throw new Error("LLM Service not initialized. Call initialize() first.");
    }

    try {
      const messages = [];

      if (systemPrompt) {
        messages.push(new SystemMessage(systemPrompt));
      }

      messages.push(new HumanMessage(message));

      let fullResponse = "";

      const stream = await this.model.stream(messages);

      for await (const chunk of stream) {
        const content = chunk.content as string;
        fullResponse += content;
        onChunk(content);
      }

      return fullResponse;
    } catch (error) {
      console.error("❌ Stream chat error:", error);
      throw new Error(
        `Failed to stream response from LLM: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  }

  /**
   * Switch to a different model
   * @param modelName - Name of the model to switch to
   */
  async switchModel(modelName: AVAILABLE_MODELS): Promise<void> {
    const modelConfig = this.getModelConfig(modelName);

    this.currentModelName = modelName;
    this.model = new ChatOllama({
      baseUrl: this.baseUrl,
      model: modelConfig.name,
      temperature: modelConfig.temperature,
      numPredict: modelConfig.maxTokens,
    });

    // Test the new model
    await this.model.invoke([new HumanMessage("Hello")]);

    console.log(`✅ Switched to model: ${modelConfig.displayName}`);
  }

  /**
   * Get the current model name
   */
  getCurrentModel(): string {
    return this.currentModelName;
  }

  /**
   * Get available models
   */
  getAvailableModels(): Array<{ key: string; config: ModelConfig }> {
    return Object.entries(OLLAMA_CONFIG.models).map(([key, config]) => ({
      key,
      config,
    }));
  }

  /**
   * Get model configuration by name
   */
  private getModelConfig(modelName: AVAILABLE_MODELS): ModelConfig {
    const config = OLLAMA_CONFIG.models[modelName];

    if (!config) {
      throw new Error(
        `Model '${modelName}' not found in configuration. Available models: ${Object.keys(
          OLLAMA_CONFIG.models,
        ).join(", ")}`,
      );
    }

    return config;
  }

  /**
   * Batch chat - send multiple messages in sequence
   * @param messages - Array of messages to send
   * @param systemPrompt - Optional system prompt
   */
  async batchChat(
    messages: string[],
    systemPrompt?: string,
  ): Promise<string[]> {
    const responses: string[] = [];

    for (const message of messages) {
      const response = await this.chat(message, systemPrompt);
      responses.push(response);
    }

    return responses;
  }

  /**
   * Check if service is initialized
   */
  isInitialized(): boolean {
    return this.model !== null;
  }
}

/**
 * Create and initialize an LLM service instance
 * @param modelName - Optional model name (defaults to qwen3)
 * @returns Initialized LLM service
 */
export async function createLLMService(
  modelName?: AVAILABLE_MODELS,
): Promise<LLMService> {
  const service = new LLMService(modelName);
  await service.initialize();
  return service;
}
