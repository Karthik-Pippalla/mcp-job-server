/*
 * Authentication Middleware
 * Role: Extract and validate user session from requests
 */

const { SessionRepository } = require('../db/session.repository');

/**
 * Middleware to extract user from session token
 * Attaches req.userId if valid session is found
 */
const authenticateSession = async (req, res, next) => {
  try {
    // Extract token from Authorization header or query parameter
    const authHeader = req.headers.authorization;
    let token = null;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.query.token) {
      token = req.query.token;
    } else if (req.body.token) {
      token = req.body.token;
    }
    
    if (!token) {
      // No token provided - continue without user (for backward compatibility)
      req.userId = null;
      return next();
    }
    
    const session = await SessionRepository.getByToken(token);
    if (!session) {
      // Invalid or expired token - continue without user
      req.userId = null;
      return next();
    }
    
    req.userId = session.user_id;
    req.userEmail = session.email;
    next();
  } catch (err) {
    console.error('[Auth] Error in authentication middleware:', err);
    req.userId = null;
    next();
  }
};

/**
 * Middleware to require authentication
 * Returns 401 if no valid session
 */
const requireAuth = async (req, res, next) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

module.exports = {
  authenticateSession,
  requireAuth,
};

