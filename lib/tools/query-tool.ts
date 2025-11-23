import { QueryIR } from "@/lib/types/query.types";
import { generateSQLFromIR } from "@/lib/utils/queryGenerator";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * Zod schema for QueryIR validation
 */
const QueryIRSchema = z.object({
  tables: z
    .array(z.string())
    .min(1)
    .describe("Array of table names to query from"),
  select: z
    .array(z.string())
    .min(1)
    .describe("Columns to select in table.column format"),
  filters: z.array(z.string()).optional().describe("WHERE clause conditions"),
  joins: z
    .array(z.string())
    .optional()
    .describe("JOIN conditions between tables"),
  group_by: z.array(z.string()).optional().describe("Columns to group by"),
  order_by: z
    .array(z.string())
    .optional()
    .describe("ORDER BY specifications with direction"),
  limit: z.number().optional().describe("Maximum number of rows to return"),
});

/**
 * LangChain tool for generating SQL queries from natural language
 */
export const createQueryGeneratorTool = () => {
  return new DynamicStructuredTool({
    name: "generate_database_query",
    description: `Generate a SQL query for database operations. Use this tool when the user asks for database queries, data retrieval, or SQL generation.

Examples of when to use:
- "Show me all users"
- "Get orders from last month"
- "Find top customers by revenue"

The tool expects an IR (Intermediate Representation) format with:
- tables: array of table names (first is base table)
- select: columns to retrieve (e.g., ["users.id", "users.name"])
- filters: WHERE conditions (e.g., ["users.age > 18"])
- joins: JOIN conditions (e.g., ["users.id = orders.user_id"])
- group_by, order_by, limit: optional clauses`,

    schema: QueryIRSchema,

    func: async (input: z.infer<typeof QueryIRSchema>) => {
      try {
        // Convert input to QueryIR
        const queryIR: QueryIR = {
          tables: input.tables,
          select: input.select,
          filters: input.filters || [],
          joins: input.joins || [],
          group_by: input.group_by,
          order_by: input.order_by,
          limit: input.limit,
        };

        // Generate SQL from IR
        const result = generateSQLFromIR(queryIR);

        if (result.success) {
          return JSON.stringify({
            success: true,
            sql: result.sql,
            message: "SQL query generated successfully",
          });
        } else {
          return JSON.stringify({
            success: false,
            error: result.error,
            message: "Failed to generate SQL query",
          });
        }
      } catch (error) {
        return JSON.stringify({
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
          message: "Error generating SQL query",
        });
      }
    },
  });
};
