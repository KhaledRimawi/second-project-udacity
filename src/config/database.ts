import { Pool, PoolConfig } from "pg";
import dotenv from "dotenv";

dotenv.config();

/**
 * Database Configuration
 * Manages PostgreSQL connection pool with optimized settings
 */

// Determine database name based on environment
const databaseName =
  process.env.NODE_ENV === "test" 
    ? process.env.TEST_DB_NAME! 
    : process.env.DB_NAME!;

// Pool configuration with connection limits and timeouts
const poolConfig: PoolConfig = {
  host: process.env.DB_HOST!,
  port: +process.env.DB_PORT!,
  user: process.env.DB_USER!,
  password: process.env.DB_PASSWORD!,
  database: databaseName,
  max: process.env.NODE_ENV === "production" ? 20 : 10, // Max connections
  idleTimeoutMillis: 30000, // Close idle connections after 30s
  connectionTimeoutMillis: 2000, // Timeout after 2s for new connections
  // Allow SSL in production if configured
  ssl: process.env.DB_SSL === "true" 
    ? { rejectUnauthorized: false } 
    : undefined,
};

// Create PostgreSQL connection pool
const pool = new Pool(poolConfig);

/**
 * Handle pool errors
 */
pool.on("error", (err) => {
  console.error("❌ Unexpected error on idle database client:", err);
  process.exit(-1);
});

/**
 * Handle pool connection events
 */
pool.on("connect", () => {
  if (process.env.NODE_ENV !== "test") {
    console.log("🔗 New database client connected");
  }
});

/**
 * Connect to database and verify connection
 * @returns Promise that resolves when connection is successful
 */
export const connectDB = async (): Promise<void> => {
  try {
    const client = await pool.connect();
    const result = await client.query("SELECT NOW()");
    console.log(`✅ PostgreSQL connected successfully to "${databaseName}"`);
    console.log(`📅 Server time: ${result.rows[0].now}`);
    client.release();
  } catch (err) {
    console.error(`❌ Database connection failed to "${databaseName}":`, err);
    process.exit(1);
  }
};

/**
 * Gracefully close database pool
 * @returns Promise that resolves when pool is closed
 */
export const closeDB = async (): Promise<void> => {
  try {
    await pool.end();
    console.log("🔌 Database pool closed successfully");
  } catch (err) {
    console.error("❌ Error closing database pool:", err);
    throw err;
  }
};

/**
 * Check database health
 * @returns Promise<boolean> indicating database health status
 */
export const checkDBHealth = async (): Promise<boolean> => {
  try {
    const client = await pool.connect();
    await client.query("SELECT 1");
    client.release();
    return true;
  } catch (err) {
    console.error("❌ Database health check failed:", err);
    return false;
  }
};

export default pool;

