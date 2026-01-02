/*
 * MCP stdio Transport
 * Role: Handle stdio transport for CLI/desktop AI clients
 */

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');

/**
 * Create and configure stdio transport
 */
async function createStdioTransport(server) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  return transport;
}

module.exports = { createStdioTransport };

