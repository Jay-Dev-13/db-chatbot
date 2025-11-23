import { LLMService } from "./llm.service";

// Mock the entire  @langchain/ollama module
jest.mock("@langchain/ollama", () => {
  return {
    ChatOllama: jest.fn().mockImplementation(() => ({
      invoke: jest.fn().mockResolvedValue({ content: "Mocked response" }),
      stream: jest.fn().mockImplementation(async function* () {
        yield { content: "Mocked " };
        yield { content: "stream " };
        yield { content: "response" };
      }),
    })),
  };
});

// Mock @langchain/core/messages
jest.mock("@langchain/core/messages", () => {
  return {
    HumanMessage: jest.fn((content) => ({ content, type: "human" })),
    SystemMessage: jest.fn((content) => ({ content, type: "system" })),
    AIMessage: jest.fn((content) => ({ content, type: "ai" })),
  };
});

describe("LLMService", () => {
  let llmService: LLMService;

  beforeEach(() => {
    llmService = new LLMService("qwen3");
  });

  describe("initialization", () => {
    it("should create service with default model", () => {
      expect(llmService.getCurrentModel()).toBe("qwen3");
    });

    it("should create service with custom model", () => {
      const customService = new LLMService("gemma3");
      expect(customService.getCurrentModel()).toBe("gemma3");
    });

    it("should initialize successfully", async () => {
      await expect(llmService.initialize()).resolves.not.toThrow();
      expect(llmService.isInitialized()).toBe(true);
    });
  });

  describe("chat functionality", () => {
    beforeEach(async () => {
      await llmService.initialize();
    });

    it("should send a chat message and get response", async () => {
      const response = await llmService.chat("Hello, LLM!");
      expect(response).toBe("Mocked response");
    });

    it("should send chat with system prompt", async () => {
      const response = await llmService.chat(
        "What is AI?",
        "You are a helpful assistant.",
      );
      expect(response).toBe("Mocked response");
    });

    it("should throw error when not initialized", async () => {
      const uninitializedService = new LLMService("qwen3");
      await expect(uninitializedService.chat("Hello")).rejects.toThrow(
        "LLM Service not initialized",
      );
    });
  });

  describe("streaming functionality", () => {
    beforeEach(async () => {
      await llmService.initialize();
    });

    it("should stream chat response", async () => {
      const chunks: string[] = [];
      const onChunk = (chunk: string) => chunks.push(chunk);

      const fullResponse = await llmService.streamChat(
        "Tell me a story",
        onChunk,
      );

      expect(fullResponse).toBe("Mocked stream response");
      expect(chunks).toEqual(["Mocked ", "stream ", "response"]);
    });

    it("should stream with system prompt", async () => {
      const chunks: string[] = [];
      const fullResponse = await llmService.streamChat(
        "Hello",
        (chunk) => chunks.push(chunk),
        "You are helpful",
      );

      expect(fullResponse).toBe("Mocked stream response");
      expect(chunks.length).toBeGreaterThan(0);
    });
  });

  describe("model management", () => {
    beforeEach(async () => {
      await llmService.initialize();
    });

    it("should switch models", async () => {
      expect(llmService.getCurrentModel()).toBe("qwen3");

      await llmService.switchModel("gemma3");

      expect(llmService.getCurrentModel()).toBe("gemma3");
    });

    it("should throw error for invalid model", async () => {
      await expect(llmService.switchModel("invalid-model")).rejects.toThrow(
        "Model 'invalid-model' not found",
      );
    });

    it("should get available models", () => {
      const models = llmService.getAvailableModels();

      expect(models).toHaveLength(2);
      expect(models[0].key).toBe("qwen3");
      expect(models[1].key).toBe("gemma3");
    });
  });

  describe("batch operations", () => {
    beforeEach(async () => {
      await llmService.initialize();
    });

    it("should handle batch chat", async () => {
      const messages = ["Hello", "How are you?", "Goodbye"];
      const responses = await llmService.batchChat(messages);

      expect(responses).toHaveLength(3);
      expect(responses.every((r) => r === "Mocked response")).toBe(true);
    });

    it("should handle batch chat with system prompt", async () => {
      const messages = ["Question 1", "Question 2"];
      const responses = await llmService.batchChat(
        messages,
        "You are an expert",
      );

      expect(responses).toHaveLength(2);
    });
  });

  describe("utility methods", () => {
    it("should check initialization status", async () => {
      expect(llmService.isInitialized()).toBe(false);

      await llmService.initialize();

      expect(llmService.isInitialized()).toBe(true);
    });
  });
});
