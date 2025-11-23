/**
 * Intermediate Representation (IR) for database queries
 * This structure represents a parsed and validated query before SQL generation
 */
export interface QueryIR {
  /**
   * List of table names to query from
   * First table is used as the base table in FROM clause
   */
  tables: string[];

  /**
   * Columns to select in "table.column" format
   * Example: ["users.id", "users.name", "orders.total"]
   */
  select: string[];

  /**
   * Filter conditions for WHERE clause
   * Example: ["users.age > 30", "orders.status = 'completed'"]
   * Multiple filters are combined with AND logic
   */
  filters: string[];

  /**
   * Join conditions between tables
   * Example: ["users.id = orders.user_id"]
   */
  joins: string[];

  /**
   * Optional: Columns to group by
   * Example: ["users.id", "users.country"]
   */
  group_by?: string[];

  /**
   * Optional: Columns to order by with direction
   * Example: ["orders.total DESC", "users.name ASC"]
   */
  order_by?: string[];

  /**
   * Optional: Maximum number of rows to return
   */
  limit?: number;
}

/**
 * Result of query generation
 */
export interface QueryGenerationResult {
  /**
   * Generated SQL query string
   */
  sql: string;

  /**
   * Whether the query was generated successfully
   */
  success: boolean;

  /**
   * Error message if generation failed
   */
  error?: string;
}

/**
 * Type for a single database row
 */
export type DatabaseRow = Record<string, any>;

/**
 * Result of query execution against the database
 */
export interface QueryExecutionResult {
  /**
   * Whether the query executed successfully
   */
  success: boolean;

  /**
   * Query result data (array of rows)
   */
  data?: DatabaseRow[];

  /**
   * Number of rows returned
   */
  rowCount?: number;

  /**
   * Error message if execution failed
   */
  error?: string;
}
