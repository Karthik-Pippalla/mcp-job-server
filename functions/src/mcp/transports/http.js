/*
 * MCP HTTP/SSE Transport
 * Role: Handle HTTP/SSE transport for web-based AI clients
 * 
 * Note: Full HTTP/SSE transport implementation requires more complex setup.
 * For now, this provides a basic endpoint structure that can be enhanced.
 */

const express = require('express');
const { SSEServerTransport } = require('@modelcontextprotocol/sdk/server/sse.js');

/**
 * Create Express middleware for MCP HTTP/SSE transport
 */
function createHttpTransportMiddleware(server) {
  const router = express.Router();
  
  // MCP endpoint for SSE transport
  router.get('/sse', async (req, res) => {
    try {
      // Set up SSE headers
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Cache-Control');
      
      // Extract authentication from headers or query
      const token = req.headers.authorization?.replace('Bearer ', '') || req.query.token;
      
      // Create SSE transport and connect server
      const transport = new SSEServerTransport('/mcp-protocol/sse', res);
      await server.connect(transport);
      
      // Handle connection close
      req.on('close', () => {
        console.log('[MCP HTTP] SSE connection closed');
      });
    } catch (error) {
      console.error('[MCP HTTP] Error setting up SSE transport:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: error.message });
      }
    }
  });
  
  // Health check endpoint for MCP
  router.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'mcp-protocol-server',
      version: '0.1.0',
      transports: ['sse'],
    });
  });
  
  return router;
}

module.exports = { createHttpTransportMiddleware };

