/**
 * Database Migration Configuration
 * Configuration file for db-migrate package
 * Supports multiple environments: development, test, and production
 */

require('dotenv').config();

/**
 * Default database configuration
 */
const defaultConfig = {
  driver: 'pg',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || 'password',
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

/**
 * Database configurations for different environments
 */
module.exports = {
  /**
   * Development environment configuration
   */
  dev: {
    ...defaultConfig,
    database: process.env.DB_NAME || 'store_front',
  },

  /**
   * Test environment configuration
   */
  test: {
    ...defaultConfig,
    database: process.env.TEST_DB_NAME || 'store_front_test',
  },

  /**
   * Production environment configuration
   */
  production: {
    ...defaultConfig,
    database: process.env.DB_NAME || 'store_front',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    max: 20,
  },

  /**
   * SQL configuration
   */
  sql: {
    dir: 'migrations',
  },
};
