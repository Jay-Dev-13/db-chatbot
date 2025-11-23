/**
 * Database configuration for MySQL connection
 * Loads configuration from environment variables
 */
export interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  connectionLimit: number;
  ssl?: boolean;
}

/**
 * Load and validate database configuration from environment variables
 */
export function getDatabaseConfig(): DatabaseConfig {
  const config: DatabaseConfig = {
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "3306", 10),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "test",
    connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || "10", 10),
    ssl: process.env.DB_SSL === "true",
  };

  return config;
}

/**
 * Validate that required database configuration is present
 */
export function validateDatabaseConfig(config: DatabaseConfig): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (!config.host) {
    errors.push("DB_HOST is required");
  }

  if (!config.user) {
    errors.push("DB_USER is required");
  }

  if (!config.database) {
    errors.push("DB_NAME is required");
  }

  if (config.port < 1 || config.port > 65535) {
    errors.push("DB_PORT must be between 1 and 65535");
  }

  if (config.connectionLimit < 1) {
    errors.push("DB_CONNECTION_LIMIT must be at least 1");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
