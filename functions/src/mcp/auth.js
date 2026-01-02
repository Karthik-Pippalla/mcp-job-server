/*
 * MCP Authentication Helper
 * Role: Extract and validate user authentication from MCP context/metadata
 */

const { SessionRepository } = require('../db/session.repository');

/**
 * Extract userId from MCP context/metadata
 * Supports both session tokens (backward compatibility) and MCP protocol auth
 */
async function getUserIdFromContext(context) {
  // Try to extract from metadata (session token)
  if (context?.metadata?.token) {
    const session = await SessionRepository.getByToken(context.metadata.token);
    if (session) {
      return session.user_id;
    }
  }
  
  // Try to extract from metadata (userId directly)
  if (context?.metadata?.userId) {
    return context.metadata.userId;
  }
  
  // Try to extract from context (userId directly)
  if (context?.userId) {
    return context.userId;
  }
  
  return null;
}

/**
 * Validate session token and return userId
 */
async function validateSessionToken(token) {
  if (!token) {
    return null;
  }
  
  const session = await SessionRepository.getByToken(token);
  return session ? session.user_id : null;
}

/**
 * Create authentication context for MCP operations
 */
function createAuthContext(userId, token = null) {
  return {
    userId,
    metadata: {
      userId,
      token,
    },
  };
}

module.exports = {
  getUserIdFromContext,
  validateSessionToken,
  createAuthContext,
};

