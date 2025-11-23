import { AVAILABLE_MODELS } from "@/lib/types/llm.types";
import { QueryExecutionResult } from "@/lib/types/query.types";

export interface ChatRequest {
  message: string;
  model?: AVAILABLE_MODELS;
  systemPrompt?: string;
}

export interface ChatResponse {
  success: boolean;
  response?: string;
  sql?: string;
  queryResults?: QueryExecutionResult;
  error?: string;
  model: string;
}
