/*
 * MCP Job Server - App Entry
 * Node.js + Express server exposing MCP endpoints for the Chrome client.
 * Principles:
 * - Event-driven
 * - Orchestrator coordinates agents
 * - No DOM logic, server-only decisions with confidence scores
 */

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const resumeRoutes = require('./routes/resume.routes');
const profileRoutes = require('./routes/profile.routes');
const applicationRoutes = require('./routes/application.routes');
const { EventLog } = require('./memory/event.log');

const app = express();
const PORT = process.env.PORT || 8080;

// Core middleware
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

// Attach event log to request context
app.use((req, res, next) => {
  req.eventLog = EventLog;
  next();
});

// Health & version
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'mcp-job-server', version: '0.1.0' });
});

// Mount MCP routes
app.use('/mcp/resume', resumeRoutes);
app.use('/mcp/profile', profileRoutes);
app.use('/mcp/application', applicationRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error('[MCP Server] Error:', err);
  req.eventLog.push({ type: 'error', ts: Date.now(), payload: { message: err.message } });
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`[MCP Server] Listening on port ${PORT}`);
});
