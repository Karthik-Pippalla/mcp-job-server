/*
 * MCP Server - stdio Entry Point
 * Role: Standalone entry point for CLI usage with stdio transport
 */

require('dotenv').config();
const { createMCPServer } = require('./server');
const { createStdioTransport } = require('./transports/stdio');

(async () => {
  try {
    console.error('[MCP Server] Starting in stdio mode...');
    
    const server = await createMCPServer();
    const transport = await createStdioTransport(server);
    
    console.error('[MCP Server] Ready for stdio connections');
  } catch (error) {
    console.error('[MCP Server] Failed to start:', error);
    process.exit(1);
  }
})();

