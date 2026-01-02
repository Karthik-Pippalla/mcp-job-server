/*
 * Auth Routes
 * Flow:
 * - POST /connect: Establish connection to MCP server (create/authenticate user)
 * - POST /disconnect: Disconnect from MCP server (delete session)
 * - POST /register: Register a new user (optional, for email/password auth)
 * - POST /login: Login with email/password (optional)
 */

const express = require('express');
const router = express.Router();
const { UserRepository } = require('../db/user.repository');
const { SessionRepository } = require('../db/session.repository');
const { authenticateSession } = require('../middleware/auth.middleware');

// Apply authentication middleware to all routes
router.use(authenticateSession);

router.post('/connect', async (req, res, next) => {
  try {
    const { serverUrl, email, password } = req.body;
    
    // Log connection attempt
    if (req.eventLog) {
      req.eventLog.push({ 
        type: 'auth_connect_received', 
        ts: Date.now(), 
        payload: { serverUrl, hasEmail: !!email } 
      });
    }
    
    let user;
    
    // If email/password provided, authenticate
    if (email && password) {
      user = await UserRepository.verifyPassword(email, password);
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
    } else if (email) {
      // OAuth-style: create or get user by email
      user = await UserRepository.createOrGet(email);
    } else if (req.userId) {
      // Already authenticated via session token
      user = await UserRepository.getById(req.userId);
      if (!user) {
        return res.status(401).json({ error: 'Invalid session' });
      }
    } else {
      // Anonymous connection - create temporary user
      const tempEmail = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}@temp.local`;
      user = await UserRepository.create(tempEmail, null);
    }
    
    // Create session
    const session = await SessionRepository.create(user.id, 24); // 24 hours
    
    if (req.eventLog) {
      req.eventLog.push({ 
        type: 'auth_connected', 
        ts: Date.now(), 
        payload: { userId: user.id, connectionId: session.token } 
      });
    }
    
    res.json({ 
      success: true, 
      connectionId: session.token,
      token: session.token,
      userId: user.id,
      expiresAt: session.expiresAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/disconnect', async (req, res, next) => {
  try {
    const { connectionId, token } = req.body;
    const sessionToken = token || connectionId;
    
    if (req.eventLog) {
      req.eventLog.push({ 
        type: 'auth_disconnect_received', 
        ts: Date.now(), 
        payload: { connectionId: sessionToken } 
      });
    }
    
    if (sessionToken) {
      await SessionRepository.deleteByToken(sessionToken);
    } else if (req.userId) {
      // If authenticated, disconnect all sessions for user
      await SessionRepository.deleteByUserId(req.userId);
    }
    
    if (req.eventLog) {
      req.eventLog.push({ type: 'auth_disconnected', ts: Date.now() });
    }
    
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Optional: Email/password registration
router.post('/register', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    // Check if user already exists
    const existing = await UserRepository.getByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'User already exists' });
    }
    
    const user = await UserRepository.create(email, password);
    
    // Create session
    const session = await SessionRepository.create(user.id, 24);
    
    res.json({
      success: true,
      userId: user.id,
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

// Optional: Email/password login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    const user = await UserRepository.verifyPassword(email, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    // Create session
    const session = await SessionRepository.create(user.id, 24);
    
    res.json({
      success: true,
      userId: user.id,
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

// Refresh session token
router.post('/refresh', async (req, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Get token from header or body
    const token = req.headers.authorization?.replace('Bearer ', '') || req.body.token;
    if (!token) {
      return res.status(400).json({ error: 'Token is required' });
    }
    
    // Refresh token (extend expiration)
    const refreshed = await SessionRepository.refreshToken(token, 24); // 24 hours
    if (!refreshed) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    
    res.json({
      success: true,
      token: refreshed.token,
      expiresAt: refreshed.expiresAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
