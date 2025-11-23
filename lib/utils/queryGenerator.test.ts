import { QueryIR } from "../types/query.types";
import {
  buildFromClause,
  buildGroupByClause,
  buildJoinClause,
  buildLimitClause,
  buildOrderByClause,
  buildSelectClause,
  buildWhereClause,
  escapeIdentifier,
  generateSQLFromIR,
  validateQueryIR,
} from "./queryGenerator";

describe("Query Generator", () => {
  describe("escapeIdentifier", () => {
    it("should escape simple identifiers with backticks", () => {
      expect(escapeIdentifier("users")).toBe("`users`");
      expect(escapeIdentifier("orders")).toBe("`orders`");
    });

    it("should escape qualified identifiers (table.column)", () => {
      expect(escapeIdentifier("users.id")).toBe("`users`.`id`");
      expect(escapeIdentifier("orders.total")).toBe("`orders`.`total`");
    });

    it("should handle existing backticks by escaping them", () => {
      expect(escapeIdentifier("user`s")).toBe("`user``s`");
    });
  });

  describe("buildSelectClause", () => {
    it("should build SELECT clause with single column", () => {
      const result = buildSelectClause(["users.id"]);
      expect(result).toBe("SELECT `users`.`id`");
    });

    it("should build SELECT clause with multiple columns", () => {
      const result = buildSelectClause([
        "users.id",
        "users.name",
        "orders.total",
      ]);
      expect(result).toBe(
        "SELECT `users`.`id`, `users`.`name`, `orders`.`total`",
      );
    });

    it("should throw error for empty select array", () => {
      expect(() => buildSelectClause([])).toThrow(
        "SELECT clause cannot be empty",
      );
    });
  });

  describe("buildFromClause", () => {
    it("should build FROM clause with single table", () => {
      const result = buildFromClause(["users"]);
      expect(result).toBe("FROM `users`");
    });

    it("should use first table as base table when multiple tables provided", () => {
      const result = buildFromClause(["users", "orders"]);
      expect(result).toBe("FROM `users`");
    });

    it("should throw error for empty tables array", () => {
      expect(() => buildFromClause([])).toThrow(
        "FROM clause requires at least one table",
      );
    });
  });

  describe("buildJoinClause", () => {
    it("should build JOIN clause for two tables", () => {
      const result = buildJoinClause(
        ["users", "orders"],
        ["users.id = orders.user_id"],
      );
      expect(result).toBe("JOIN `orders` ON users.id = orders.user_id");
    });

    it("should build multiple JOIN clauses", () => {
      const result = buildJoinClause(
        ["users", "orders", "products"],
        ["users.id = orders.user_id", "orders.product_id = products.id"],
      );
      expect(result).toContain("JOIN `orders` ON users.id = orders.user_id");
      expect(result).toContain(
        "JOIN `products` ON orders.product_id = products.id",
      );
    });

    it("should return empty string when no joins provided", () => {
      const result = buildJoinClause(["users"], []);
      expect(result).toBe("");
    });

    it("should throw error when join count does not match table count", () => {
      // When joins are provided, they must match table count - 1
      expect(() =>
        buildJoinClause(
          ["users", "orders", "products"],
          ["users.id = orders.user_id"],
        ),
      ).toThrow();
      expect(() =>
        buildJoinClause(["users", "orders"], ["join1", "join2"]),
      ).toThrow();
    });
  });

  describe("buildWhereClause", () => {
    it("should build WHERE clause with single filter", () => {
      const result = buildWhereClause(["users.age > 30"]);
      expect(result).toBe("WHERE users.age > 30");
    });

    it("should build WHERE clause with multiple filters using AND", () => {
      const result = buildWhereClause([
        "users.age > 30",
        "users.country = 'IN'",
      ]);
      expect(result).toBe("WHERE users.age > 30 AND users.country = 'IN'");
    });

    it("should return empty string when no filters provided", () => {
      const result = buildWhereClause([]);
      expect(result).toBe("");
    });
  });

  describe("buildGroupByClause", () => {
    it("should build GROUP BY clause with single column", () => {
      const result = buildGroupByClause(["users.id"]);
      expect(result).toBe("GROUP BY `users`.`id`");
    });

    it("should build GROUP BY clause with multiple columns", () => {
      const result = buildGroupByClause(["users.id", "users.country"]);
      expect(result).toBe("GROUP BY `users`.`id`, `users`.`country`");
    });

    it("should return empty string when no group by provided", () => {
      const result = buildGroupByClause();
      expect(result).toBe("");
    });
  });

  describe("buildOrderByClause", () => {
    it("should build ORDER BY clause with single column and direction", () => {
      const result = buildOrderByClause(["orders.total DESC"]);
      expect(result).toBe("ORDER BY `orders`.`total` DESC");
    });

    it("should default to ASC when no direction specified", () => {
      const result = buildOrderByClause(["users.name"]);
      expect(result).toBe("ORDER BY `users`.`name` ASC");
    });

    it("should build ORDER BY clause with multiple columns", () => {
      const result = buildOrderByClause([
        "orders.total DESC",
        "users.name ASC",
      ]);
      expect(result).toBe("ORDER BY `orders`.`total` DESC, `users`.`name` ASC");
    });

    it("should throw error for invalid direction", () => {
      expect(() => buildOrderByClause(["users.name INVALID"])).toThrow(
        "Invalid ORDER BY direction",
      );
    });

    it("should return empty string when no order by provided", () => {
      const result = buildOrderByClause();
      expect(result).toBe("");
    });
  });

  describe("buildLimitClause", () => {
    it("should build LIMIT clause with valid number", () => {
      const result = buildLimitClause(50);
      expect(result).toBe("LIMIT 50");
    });

    it("should return empty string when no limit provided", () => {
      const result = buildLimitClause();
      expect(result).toBe("");
    });

    it("should throw error for negative limit", () => {
      expect(() => buildLimitClause(-1)).toThrow(
        "LIMIT must be a non-negative integer",
      );
    });

    it("should throw error for non-integer limit", () => {
      expect(() => buildLimitClause(10.5)).toThrow(
        "LIMIT must be a non-negative integer",
      );
    });
  });

  describe("validateQueryIR", () => {
    it("should validate correct QueryIR", () => {
      const ir: QueryIR = {
        tables: ["users"],
        select: ["users.id"],
        filters: [],
        joins: [],
      };
      expect(() => validateQueryIR(ir)).not.toThrow();
    });

    it("should throw error for null or undefined IR", () => {
      expect(() => validateQueryIR(null as any)).toThrow(
        "QueryIR cannot be null or undefined",
      );
      expect(() => validateQueryIR(undefined as any)).toThrow(
        "QueryIR cannot be null or undefined",
      );
    });

    it("should throw error for empty tables", () => {
      const ir: QueryIR = {
        tables: [],
        select: ["users.id"],
        filters: [],
        joins: [],
      };
      expect(() => validateQueryIR(ir)).toThrow(
        "QueryIR must have at least one table",
      );
    });

    it("should throw error for empty select", () => {
      const ir: QueryIR = {
        tables: ["users"],
        select: [],
        filters: [],
        joins: [],
      };
      expect(() => validateQueryIR(ir)).toThrow(
        "QueryIR must have at least one column to select",
      );
    });

    it("should throw error for multiple tables without joins", () => {
      const ir: QueryIR = {
        tables: ["users", "orders"],
        select: ["users.id"],
        filters: [],
        joins: [],
      };
      expect(() => validateQueryIR(ir)).toThrow(
        "Multiple tables require join conditions",
      );
    });
  });

  describe("generateSQLFromIR - Integration Tests", () => {
    it("should generate basic query with single table", () => {
      const ir: QueryIR = {
        tables: ["users"],
        select: ["users.id", "users.name"],
        filters: [],
        joins: [],
      };

      const result = generateSQLFromIR(ir);

      expect(result.success).toBe(true);
      expect(result.sql).toBe(
        "SELECT `users`.`id`, `users`.`name`\n" + "FROM `users`;",
      );
    });

    it("should generate query with filters", () => {
      const ir: QueryIR = {
        tables: ["users"],
        select: ["users.id", "users.name"],
        filters: ["users.age > 30"],
        joins: [],
      };

      const result = generateSQLFromIR(ir);

      expect(result.success).toBe(true);
      expect(result.sql).toContain("WHERE users.age > 30");
    });

    it("should generate query with joins", () => {
      const ir: QueryIR = {
        tables: ["users", "orders"],
        select: ["users.id", "orders.total"],
        filters: [],
        joins: ["users.id = orders.user_id"],
      };

      const result = generateSQLFromIR(ir);

      expect(result.success).toBe(true);
      expect(result.sql).toContain("FROM `users`");
      expect(result.sql).toContain(
        "JOIN `orders` ON users.id = orders.user_id",
      );
    });

    it("should generate query with GROUP BY", () => {
      const ir: QueryIR = {
        tables: ["users"],
        select: ["users.country", "COUNT(*)"],
        filters: [],
        joins: [],
        group_by: ["users.country"],
      };

      const result = generateSQLFromIR(ir);

      expect(result.success).toBe(true);
      expect(result.sql).toContain("GROUP BY `users`.`country`");
    });

    it("should generate query with ORDER BY", () => {
      const ir: QueryIR = {
        tables: ["users"],
        select: ["users.id", "users.name"],
        filters: [],
        joins: [],
        order_by: ["users.name ASC"],
      };

      const result = generateSQLFromIR(ir);

      expect(result.success).toBe(true);
      expect(result.sql).toContain("ORDER BY `users`.`name` ASC");
    });

    it("should generate query with LIMIT", () => {
      const ir: QueryIR = {
        tables: ["users"],
        select: ["users.id", "users.name"],
        filters: [],
        joins: [],
        limit: 10,
      };

      const result = generateSQLFromIR(ir);

      expect(result.success).toBe(true);
      expect(result.sql).toContain("LIMIT 10");
    });

    it("should generate complete query with all features", () => {
      const ir: QueryIR = {
        tables: ["users", "orders"],
        select: ["users.id", "users.name", "orders.total"],
        filters: ["orders.total > 1000", "users.country = 'IN'"],
        joins: ["users.id = orders.user_id"],
        group_by: ["users.id"],
        order_by: ["orders.total DESC"],
        limit: 50,
      };

      const result = generateSQLFromIR(ir);

      expect(result.success).toBe(true);
      expect(result.sql).toContain(
        "SELECT `users`.`id`, `users`.`name`, `orders`.`total`",
      );
      expect(result.sql).toContain("FROM `users`");
      expect(result.sql).toContain(
        "JOIN `orders` ON users.id = orders.user_id",
      );
      expect(result.sql).toContain(
        "WHERE orders.total > 1000 AND users.country = 'IN'",
      );
      expect(result.sql).toContain("GROUP BY `users`.`id`");
      expect(result.sql).toContain("ORDER BY `orders`.`total` DESC");
      expect(result.sql).toContain("LIMIT 50");
    });

    it("should handle multiple joins correctly", () => {
      const ir: QueryIR = {
        tables: ["users", "orders", "products"],
        select: ["users.name", "orders.id", "products.name"],
        filters: [],
        joins: ["users.id = orders.user_id", "orders.product_id = products.id"],
      };

      const result = generateSQLFromIR(ir);

      expect(result.success).toBe(true);
      expect(result.sql).toContain(
        "JOIN `orders` ON users.id = orders.user_id",
      );
      expect(result.sql).toContain(
        "JOIN `products` ON orders.product_id = products.id",
      );
    });

    it("should return error for invalid IR", () => {
      const ir: QueryIR = {
        tables: [],
        select: ["users.id"],
        filters: [],
        joins: [],
      };

      const result = generateSQLFromIR(ir);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.sql).toBe("");
    });

    it("should handle multiple filters with AND logic", () => {
      const ir: QueryIR = {
        tables: ["users"],
        select: ["users.id"],
        filters: [
          "users.age > 18",
          "users.age < 65",
          "users.status = 'active'",
        ],
        joins: [],
      };

      const result = generateSQLFromIR(ir);

      expect(result.success).toBe(true);
      expect(result.sql).toContain(
        "WHERE users.age > 18 AND users.age < 65 AND users.status = 'active'",
      );
    });
  });
});
