import {
  getDatabaseConfig,
  validateDatabaseConfig,
} from "@/lib/config/db.config";
import mysql from "mysql2/promise";

/**
 * Database service for managing MySQL connections and executing queries
 */
export class DatabaseService {
  private pool: mysql.Pool | null = null;
  private isConnected: boolean = false;

  /**
   * Initialize the database connection pool
   */
  async initialize(): Promise<void> {
    try {
      const config = getDatabaseConfig();

      // Validate configuration
      const validation = validateDatabaseConfig(config);
      if (!validation.valid) {
        throw new Error(
          `Database configuration invalid: ${validation.errors.join(", ")}`,
        );
      }

      // Create connection pool
      this.pool = mysql.createPool({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database,
        connectionLimit: config.connectionLimit,
        waitForConnections: true,
        queueLimit: 0,
        enableKeepAlive: true,
        keepAliveInitialDelay: 0,
      });

      // Test connection
      await this.testConnection();
      this.isConnected = true;

      console.log("✅ Database service initialized successfully");
    } catch (error) {
      console.error("❌ Failed to initialize database service:", error);
      throw new Error(
        `Failed to initialize database connection: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  }

  /**
   * Test database connection
   */
  async testConnection(): Promise<boolean> {
    if (!this.pool) {
      throw new Error(
        "Database pool not initialized. Call initialize() first.",
      );
    }

    try {
      const connection = await this.pool.getConnection();
      await connection.ping();
      connection.release();
      return true;
    } catch (error) {
      throw new Error(
        `Database connection test failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  }

  /**
   * Execute a SELECT query and return results
   * @param sql - SQL query string (must be a SELECT statement)
   * @returns Query results
   */
  async executeQuery(sql: string): Promise<{
    success: boolean;
    data?: any[];
    rowCount?: number;
    error?: string;
  }> {
    if (!this.pool || !this.isConnected) {
      return {
        success: false,
        error:
          "Database not connected. Please check your database configuration.",
      };
    }

    // TODO: Might need better validation to support CTEs and other such scenarios where the query is not necessarily a mutating one but also does not start with SELECT
    try {
      // Validate that query is a SELECT statement
      const trimmedSQL = sql.trim().toUpperCase();
      if (!trimmedSQL.startsWith("SELECT")) {
        return {
          success: false,
          error: "Only SELECT queries are allowed for security reasons.",
        };
      }

      // Execute query
      const [rows] = await this.pool.execute(sql);
      const data = Array.isArray(rows) ? rows : [];

      return {
        success: true,
        data,
        rowCount: data.length,
      };
    } catch (error) {
      console.error("❌ Query execution error:", error);

      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      // Provide user-friendly error messages
      if (errorMessage.includes("doesn't exist")) {
        return {
          success: false,
          error: "Table or column not found. Please check your query.",
        };
      }

      if (errorMessage.includes("syntax")) {
        return {
          success: false,
          error: "SQL syntax error. Please check your query.",
        };
      }

      return {
        success: false,
        error: `Query execution failed: ${errorMessage}`,
      };
    }
  }

  /**
   * Get database schema information
   * @returns List of tables in the database
   */
  async getTables(): Promise<string[]> {
    if (!this.pool || !this.isConnected) {
      throw new Error("Database not connected");
    }

    try {
      const [rows] = await this.pool.execute("SHOW TABLES");
      const tables = Array.isArray(rows)
        ? rows.map((row: any) => Object.values(row)[0] as string)
        : [];
      return tables;
    } catch (error) {
      console.error("❌ Failed to get tables:", error);
      return [];
    }
  }

  /**
   * Get columns for a specific table
   * @param tableName - Name of the table
   * @returns Column information
   */
  async getTableSchema(tableName: string): Promise<any[]> {
    if (!this.pool || !this.isConnected) {
      throw new Error("Database not connected");
    }

    try {
      const [rows] = await this.pool.execute(`DESCRIBE \`${tableName}\``);
      return Array.isArray(rows) ? rows : [];
    } catch (error) {
      console.error(`❌ Failed to get schema for table ${tableName}:`, error);
      return [];
    }
  }

  /**
   * Close the database connection pool
   */
  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.isConnected = false;
      this.pool = null;
      console.log("✅ Database connection pool closed");
    }
  }

  /**
   * Check if database is connected
   */
  isReady(): boolean {
    return this.isConnected && this.pool !== null;
  }
}

// Singleton instance
let dbServiceInstance: DatabaseService | null = null;

/**
 * Get or create the database service instance
 */
export async function getDatabaseService(): Promise<DatabaseService> {
  if (!dbServiceInstance) {
    dbServiceInstance = new DatabaseService();
    await dbServiceInstance.initialize();
  }
  return dbServiceInstance;
}

/**
 * Create a new database service instance (for testing)
 */
export function createDatabaseService(): DatabaseService {
  return new DatabaseService();
}
