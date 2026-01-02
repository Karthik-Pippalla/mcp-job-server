/*
 * Database Connection
 * Role: PostgreSQL connection pool setup with pgvector support
 * Supports Firebase Data Connect PostgreSQL, local development (dotenv), and Firebase Functions (environment variables)
 */

// Load dotenv for local development (no-op in Firebase Functions where env vars are set via config/secrets)
try {
  require('dotenv').config();
} catch (err) {
  // dotenv not available, that's OK - using environment variables directly
}

const { Pool } = require('pg');

// Get config values from environment variables
// Priority: Firebase Data Connect > Firebase Functions config > Environment variables
const getDbConfig = () => {
  // 1. Try Firebase Data Connect connection (recommended for Firebase Functions)
  // Firebase Data Connect provides connection via Cloud SQL
  try {
    const functions = require('firebase-functions');
    const config = functions.config();
    
    // Check for Firebase Data Connect Cloud SQL connection
    // Data Connect uses Cloud SQL, connection name format: PROJECT_ID:REGION:INSTANCE_NAME
    if (config.dataconnect && config.dataconnect.connection_name) {
      // Use Unix socket connection for Cloud SQL (when running in same GCP project)
      const connectionName = config.dataconnect.connection_name;
      const dbName = config.dataconnect.database || process.env.DATACONNECT_DATABASE || process.env.DB_NAME || 'fdcdb';
      const dbUser = config.dataconnect.user || process.env.DB_USER || 'postgres';
      const dbPassword = config.dataconnect.password || process.env.DB_PASSWORD;
      
      return {
        host: `/cloudsql/${connectionName}`,
        database: dbName,
        user: dbUser,
        password: dbPassword,
      };
    }
    
    // Check for Firebase Data Connect connection string
    if (config.dataconnect && config.dataconnect.connection_string) {
      return {
        connectionString: config.dataconnect.connection_string,
      };
    }
    
    // Legacy Firebase Functions config (backward compatibility)
    if (config.database && config.database.url) {
      return {
        connectionString: config.database.url,
      };
    }
  } catch (err) {
    // Not in Firebase Functions or config not available, use process.env
  }
  
  // 2. Try Firebase Data Connect environment variables
  if (process.env.DATACONNECT_CONNECTION_NAME) {
    return {
      host: `/cloudsql/${process.env.DATACONNECT_CONNECTION_NAME}`,
      database: process.env.DATACONNECT_DATABASE || process.env.DB_NAME || 'fdcdb',
      user: process.env.DATACONNECT_USER || process.env.DB_USER || 'postgres',
      password: process.env.DATACONNECT_PASSWORD || process.env.DB_PASSWORD,
    };
  }
  
  // 3. Use standard environment variables (works for both local and Firebase Functions with secrets)
  return {
    connectionString: process.env.DATABASE_URL,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT) : undefined,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  };
};

const dbConfig = getDbConfig();

// Log which connection method is being used
if (dbConfig.host && dbConfig.host.startsWith('/cloudsql/')) {
  console.log('[DB] Using Firebase Data Connect (Cloud SQL Unix socket)');
  console.log(`[DB] Connection: ${dbConfig.host}, Database: ${dbConfig.database}`);
} else if (dbConfig.connectionString) {
  // Mask password in connection string for logging
  const maskedUrl = dbConfig.connectionString.replace(/:[^:@]+@/, ':****@');
  console.log('[DB] Using connection string:', maskedUrl);
} else {
  console.log(`[DB] Using standard connection: ${dbConfig.host || 'localhost'}:${dbConfig.port || 5432}/${dbConfig.database || 'mcp_job_server'}`);
}

// Create connection pool
// If connectionString is provided, it takes precedence over individual settings
const poolConfig = dbConfig.connectionString 
  ? { connectionString: dbConfig.connectionString }
  : {
      host: dbConfig.host || 'localhost',
      port: dbConfig.port || 5432,
      database: dbConfig.database || 'fdcdb',
      user: dbConfig.user || 'postgres',
      password: dbConfig.password || '',
    };

const pool = new Pool({
  ...poolConfig,
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test connection on startup
pool.on('connect', () => {
  console.log('[DB] Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('[DB] Unexpected error on idle client', err);
  process.exit(-1);
});

// Initialize pgvector extension
const initVectorExtension = async () => {
  try {
    await pool.query('CREATE EXTENSION IF NOT EXISTS vector');
    console.log('[DB] pgvector extension initialized');
  } catch (err) {
    console.warn('[DB] Warning: Could not initialize pgvector extension. Vector search will not be available.');
    console.warn('[DB] Error:', err.message);
  }
};

// Initialize database connection and extensions
const initialize = async () => {
  try {
    await pool.query('SELECT NOW()');
    await initVectorExtension();
    return true;
  } catch (err) {
    console.error('[DB] Failed to connect to database:', err.message);
    throw err;
  }
};

module.exports = {
  pool,
  initialize,
};

