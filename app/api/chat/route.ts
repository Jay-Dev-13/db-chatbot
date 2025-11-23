import { ChatRequest, ChatResponse } from "@/app/types/chat.types";
import { DEFAULT_MODEL } from "@/lib/config/llm.config";
import { getDatabaseService } from "@/lib/services/db.service";
import { createLLMService } from "@/lib/services/llm.service";
import { createQueryGeneratorTool } from "@/lib/tools/query-tool";
import { QueryExecutionResult } from "@/lib/types/query.types";
import { NextRequest, NextResponse } from "next/server";

// TODO: Move all prompts to a single location for better maintainability and quick updates
const SYSTEM_PROMPT = `You are a helpful database assistant. When users ask for database queries or data retrieval:
1. Use the generate_database_query tool to create SQL queries
2. Structure queries using the IR format with:
   - tables: array of table names (first is the base table)
   - select: columns to retrieve (e.g., ["users.id", "users.name"])
   - filters: WHERE conditions (e.g., ["users.age > 18"])
   - joins: JOIN conditions (e.g., ["users.id = orders.user_id"])
   - group_by, order_by, limit: optional clauses
3. After generating the query, explain it to the user in simple terms

For non-database questions, respond normally without using the tool.`;

export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json();

    const { message, model = DEFAULT_MODEL } = body;

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        {
          success: false,
          error: "Message is required and must be a string",
          model,
        } as ChatResponse,
        { status: 400 },
      );
    }

    // Initialize LLM service with requested model
    const llmService = await createLLMService(model);

    // Create query generator tool
    const queryTool = createQueryGeneratorTool();

    // Get response from LLM with tools
    const result = await llmService.chatWithTools(
      message,
      [queryTool],
      SYSTEM_PROMPT,
    );

    // Check if any tool was called and extract SQL
    let generatedSQL: string | undefined;
    let queryResults: QueryExecutionResult | undefined;

    if (result.toolCalls && result.toolCalls.length > 0) {
      for (const toolCall of result.toolCalls) {
        if (toolCall.name === "generate_database_query") {
          // Execute the tool to get the SQL
          const toolResult = await queryTool.invoke(toolCall.args);
          console.log(toolResult);
          const parsed = JSON.parse(
            typeof toolResult === "string" ? toolResult : toolResult.text,
          );
          if (parsed.success && parsed.sql) {
            const sql = parsed.sql as string;
            generatedSQL = sql;

            // Execute the query against the database
            try {
              const dbService = await getDatabaseService();
              queryResults = await dbService.executeQuery(sql);
            } catch (dbError) {
              console.error("Database execution error:", dbError);
              queryResults = {
                success: false,
                error:
                  dbError instanceof Error
                    ? dbError.message
                    : "Failed to execute query",
              };
            }
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      response: result.response,
      sql: generatedSQL,
      queryResults,
      model: llmService.getCurrentModel(),
    } as ChatResponse);
  } catch (error) {
    console.error("Chat API error:", error);

    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    // Check if it's an Ollama connection error
    if (
      errorMessage.includes("Ollama") ||
      errorMessage.includes("ECONNREFUSED")
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Failed to connect to Ollama. Please ensure Ollama is running (ollama serve) and the requested model is available.",
          model: "unknown",
        } as ChatResponse,
        { status: 503 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: `Failed to process chat: ${errorMessage}`,
        model: "unknown",
      } as ChatResponse,
      { status: 500 },
    );
  }
}
