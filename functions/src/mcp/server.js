/*
 * MCP Server Core
 * Role: Initialize MCP server, register tools, resources, and prompts
 */

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { registerTools } = require('./tools');
const { registerResources } = require('./resources');
const { registerPrompts } = require('./prompts');
const { initialize: initDb } = require('../db/connection');

/**
 * Create and configure MCP server
 */
async function createMCPServer() {
  // Initialize database connection
  let dbInitialized = false;
  try {
    await initDb();
    console.log('[MCP Server] Database initialized successfully');
    dbInitialized = true;
  } catch (err) {
    console.error('[MCP Server] Failed to initialize database:', err.message);
    console.warn('[MCP Server] Server will continue without database (some features may not work)');
  }
  
  // Create MCP server instance
  const server = new Server(
    {
      name: 'mcp-job-server',
      version: '0.1.0',
    },
    {
      capabilities: {
        tools: {},
        resources: {},
        prompts: {},
      },
    }
  );
  
  // Handle initialization
  server.setRequestHandler('initialize', async (request) => {
    return {
      protocolVersion: '2024-11-05',
      capabilities: {
        tools: {},
        resources: {},
        prompts: {},
      },
      serverInfo: {
        name: 'mcp-job-server',
        version: '0.1.0',
      },
    };
  });
  
  // Register tools, resources, and prompts
  registerTools(server);
  registerResources(server);
  registerPrompts(server);
  
  // Handle errors
  server.onerror = (error) => {
    console.error('[MCP Server] Error:', error);
  };
  
  // Handle close
  server.onclose = () => {
    console.log('[MCP Server] Connection closed');
  };
  
  return server;
}

module.exports = { createMCPServer };

