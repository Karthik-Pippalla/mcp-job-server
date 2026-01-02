/*
 * MCP Job Server - App Entry
 * Node.js + Express server exposing MCP endpoints for the Chrome client.
 * Principles:
 * - Event-driven
 * - Orchestrator coordinates agents
 * - No DOM logic, server-only decisions with confidence scores
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const { initialize: initDb } = require('./db/connection');
const { authenticateSession } = require('./middleware/auth.middleware');
const { EventRepository } = require('./db/event.repository');
const { rateLimit, detectRateLimit, uploadRateLimit } = require('./middleware/rateLimit.middleware');

const resumeRoutes = require('./routes/resume.routes');
const profileRoutes = require('./routes/profile.routes');
const applicationRoutes = require('./routes/application.routes');
const authRoutes = require('./routes/auth.routes');
const autofillRoutes = require('./routes/autofill.routes');

const app = express();

// Core middleware
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

// Global rate limiting (100 requests per minute per IP+path)
app.use(rateLimit({ windowMs: 60000, maxRequests: 100 }));

// Authentication middleware (attaches req.userId if valid session)
app.use(authenticateSession);

// Event log middleware - creates in-memory array for backward compatibility
// but also logs to database if userId is available
app.use((req, res, next) => {
  const eventLog = [];
  
  // Override push to also save to database (fire and forget for backward compatibility)
  const originalPush = eventLog.push.bind(eventLog);
  eventLog.push = function(event) {
    originalPush(event);
    // Save to database if userId is available (async, fire and forget)
    if (req.userId && event.type) {
      EventRepository.add({
        user_id: req.userId,
        application_id: req.applicationId || null,
        type: event.type,
        timestamp: event.ts || Date.now(),
        payload: event.payload || null,
      }).catch(err => {
        console.error('[EventLog] Failed to save event to database:', err);
      });
    }
  };
  
  req.eventLog = eventLog;
  next();
});

// Health & version
app.get('/health', async (req, res) => {
  try {
    // Test database connection
    const { pool } = require('./db/connection');
    await pool.query('SELECT NOW()');
    res.json({ 
      status: 'ok', 
      service: 'mcp-job-server', 
      version: '0.1.0',
      database: 'connected'
    });
  } catch (err) {
    res.json({ 
      status: 'ok', 
      service: 'mcp-job-server', 
      version: '0.1.0',
      database: 'disconnected',
      error: err.message
    });
  }
});

// Mount MCP routes (REST API - kept for backward compatibility)
app.use('/mcp/resume', resumeRoutes);
app.use('/mcp/profile', profileRoutes);
app.use('/mcp/application', applicationRoutes);
app.use('/mcp/auth', authRoutes);
app.use('/mcp/autofill', autofillRoutes);

// Mount MCP Protocol server (HTTP/SSE transport)
// Note: Using /mcp-protocol to avoid conflicts with REST API routes at /mcp/*
let mcpServerInstance = null;
(async () => {
  try {
    const { createMCPServer } = require('./mcp/server');
    const { createHttpTransportMiddleware } = require('./mcp/transports/http');
    mcpServerInstance = await createMCPServer();
    const mcpRouter = createHttpTransportMiddleware(mcpServerInstance);
    app.use('/mcp-protocol', mcpRouter);
    console.log('[MCP Server] MCP Protocol server mounted at /mcp-protocol');
  } catch (err) {
    console.error('[MCP Server] Failed to initialize MCP Protocol server:', err);
    console.warn('[MCP Server] REST API will continue to work, but MCP Protocol endpoints will not be available');
  }
})();

// Global error handler
app.use((err, req, res, next) => {
  console.error('[MCP Server] Error:', err);
  if (req.eventLog && req.eventLog.push) {
    req.eventLog.push({ type: 'error', ts: Date.now(), payload: { message: err.message } });
  }
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

// Initialize database connection (lazy initialization for Firebase Functions)
let dbInitialized = false;
const initializeDatabase = async () => {
  if (dbInitialized) return;
  
  try {
    await initDb();
    console.log('[DB] Database initialized successfully');
    dbInitialized = true;
  } catch (err) {
    console.error('[DB] Failed to initialize database:', err.message);
    console.warn('[DB] Server will continue without database (some features may not work)');
  }
};

// Initialize database on first request (for Firebase Functions)
app.use(async (req, res, next) => {
  if (!dbInitialized) {
    await initializeDatabase();
  }
  next();
});

// Export app for Firebase Functions (or start server if running standalone)
if (require.main === module) {
  // Running as standalone server (for local development)
  const PORT = process.env.PORT || 8080;
  (async () => {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`[MCP Server] Listening on port ${PORT}`);
    });
  })();
} else {
  // Exported for Firebase Functions
  module.exports = app;
}
