import { QueryGenerationResult, QueryIR } from "@/lib/types/query.types";

/**
 * Escapes a SQL identifier (table or column name) with backticks for MySQL
 * Handles both simple names and qualified names (table.column)
 *
 * @param identifier - The identifier to escape
 * @returns Escaped identifier with backticks
 */
export function escapeIdentifier(identifier: string): string {
  // Split by dot to handle table.column format
  const parts = identifier.split(".");

  // Escape each part and rejoin with dot
  return parts
    .map((part) => part.trim())
    .map((part) => `\`${part.replace(/`/g, "``")}\``) // Escape existing backticks
    .join(".");
}

/**
 * Builds the SELECT clause
 *
 * @param select - Array of column names in "table.column" format
 * @returns SELECT clause string
 */
export function buildSelectClause(select: string[]): string {
  if (!select || select.length === 0) {
    throw new Error("SELECT clause cannot be empty");
  }

  const escapedColumns = select.map((col) => escapeIdentifier(col));
  return `SELECT ${escapedColumns.join(", ")}`;
}

/**
 * Builds the FROM clause
 *
 * @param tables - Array of table names (first table is the base table)
 * @returns FROM clause string
 */
export function buildFromClause(tables: string[]): string {
  if (!tables || tables.length === 0) {
    throw new Error("FROM clause requires at least one table");
  }

  // Use the first table as the base table
  return `FROM ${escapeIdentifier(tables[0])}`;
}

/**
 * Builds the JOIN clauses
 * Assumes all joins are INNER JOINs and matches them with tables in order
 *
 * @param tables - Array of table names (first is base, rest are joined)
 * @param joins - Array of join conditions
 * @returns JOIN clauses string
 */
export function buildJoinClause(tables: string[], joins: string[]): string {
  if (!joins || joins.length === 0) {
    return "";
  }

  if (tables.length < 2) {
    throw new Error("JOIN requires at least 2 tables");
  }

  if (joins.length !== tables.length - 1) {
    throw new Error(
      `Number of joins (${joins.length}) must equal number of tables minus 1 (${
        tables.length - 1
      })`,
    );
  }

  // Build JOIN clauses for each table after the first
  const joinClauses = tables.slice(1).map((table, index) => {
    const joinCondition = joins[index];
    return `JOIN ${escapeIdentifier(table)} ON ${joinCondition}`;
  });

  return joinClauses.join("\n");
}

/**
 * Builds the WHERE clause
 *
 * @param filters - Array of filter conditions
 * @returns WHERE clause string
 */
export function buildWhereClause(filters: string[]): string {
  if (!filters || filters.length === 0) {
    return "";
  }

  // Combine all filters with AND logic
  return `WHERE ${filters.join(" AND ")}`;
}

/**
 * Builds the GROUP BY clause
 *
 * @param groupBy - Optional array of columns to group by
 * @returns GROUP BY clause string or empty string
 */
export function buildGroupByClause(groupBy?: string[]): string {
  if (!groupBy || groupBy.length === 0) {
    return "";
  }

  const escapedColumns = groupBy.map((col) => escapeIdentifier(col));
  return `GROUP BY ${escapedColumns.join(", ")}`;
}

/**
 * Builds the ORDER BY clause
 *
 * @param orderBy - Optional array of order specifications (e.g., "column DESC")
 * @returns ORDER BY clause string or empty string
 */
export function buildOrderByClause(orderBy?: string[]): string {
  if (!orderBy || orderBy.length === 0) {
    return "";
  }

  // Parse each order specification
  const orderSpecs = orderBy.map((spec) => {
    const parts = spec.trim().split(/\s+/);

    if (parts.length === 1) {
      // No direction specified, default to ASC
      return `${escapeIdentifier(parts[0])} ASC`;
    } else if (parts.length === 2) {
      // Column and direction specified
      const direction = parts[1].toUpperCase();
      if (direction !== "ASC" && direction !== "DESC") {
        throw new Error(`Invalid ORDER BY direction: ${parts[1]}`);
      }
      return `${escapeIdentifier(parts[0])} ${direction}`;
    } else {
      throw new Error(`Invalid ORDER BY specification: ${spec}`);
    }
  });

  return `ORDER BY ${orderSpecs.join(", ")}`;
}

/**
 * Builds the LIMIT clause
 *
 * @param limit - Optional maximum number of rows
 * @returns LIMIT clause string or empty string
 */
export function buildLimitClause(limit?: number): string {
  if (limit === undefined || limit === null) {
    return "";
  }

  if (!Number.isInteger(limit) || limit < 0) {
    throw new Error(`LIMIT must be a non-negative integer, got: ${limit}`);
  }

  return `LIMIT ${limit}`;
}

/**
 * Validates the QueryIR structure
 *
 * @param ir - The QueryIR object to validate
 * @throws Error if validation fails
 */
export function validateQueryIR(ir: QueryIR): void {
  if (!ir) {
    throw new Error("QueryIR cannot be null or undefined");
  }

  if (!Array.isArray(ir.tables) || ir.tables.length === 0) {
    throw new Error("QueryIR must have at least one table");
  }

  if (!Array.isArray(ir.select) || ir.select.length === 0) {
    throw new Error("QueryIR must have at least one column to select");
  }

  if (!Array.isArray(ir.filters)) {
    throw new Error("QueryIR filters must be an array");
  }

  if (!Array.isArray(ir.joins)) {
    throw new Error("QueryIR joins must be an array");
  }

  // Validate that if there are multiple tables, there must be joins
  if (ir.tables.length > 1 && ir.joins.length === 0) {
    throw new Error("Multiple tables require join conditions");
  }
}

// TODO: Enforce validation through Zod schemas instead of dedicated function
/**
 * Generates a safe MySQL SELECT query from an Intermediate Representation (IR)
 *
 * @param ir - The QueryIR object containing query structure
 * @returns QueryGenerationResult with the generated SQL or error
 */
export function generateSQLFromIR(ir: QueryIR): QueryGenerationResult {
  try {
    // Validate input
    validateQueryIR(ir);

    // Build query parts
    const parts: string[] = [];

    // SELECT clause (required)
    parts.push(buildSelectClause(ir.select));

    // FROM clause (required)
    parts.push(buildFromClause(ir.tables));

    // JOIN clauses (if applicable)
    const joinClause = buildJoinClause(ir.tables, ir.joins);
    if (joinClause) {
      parts.push(joinClause);
    }

    // WHERE clause (if filters exist)
    const whereClause = buildWhereClause(ir.filters);
    if (whereClause) {
      parts.push(whereClause);
    }

    // GROUP BY clause (optional)
    const groupByClause = buildGroupByClause(ir.group_by);
    if (groupByClause) {
      parts.push(groupByClause);
    }

    // ORDER BY clause (optional)
    const orderByClause = buildOrderByClause(ir.order_by);
    if (orderByClause) {
      parts.push(orderByClause);
    }

    // LIMIT clause (optional)
    const limitClause = buildLimitClause(ir.limit);
    if (limitClause) {
      parts.push(limitClause);
    }

    // Combine all parts with newlines and add semicolon
    const sql = parts.join("\n") + ";";

    return {
      sql,
      success: true,
    };
  } catch (error) {
    return {
      sql: "",
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}
