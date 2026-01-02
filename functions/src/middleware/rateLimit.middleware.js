/*
 * Rate Limiting Middleware
 * Role: Prevent abuse and DoS attacks by limiting request frequency
 */

// In-memory rate limit store (for single-instance deployments)
// For multi-instance, use Redis or similar
const rateLimitStore = new Map();

/**
 * Clean up old entries periodically
 */
setInterval(() => {
  const now = Date.now();
  for (const [key, data] of rateLimitStore.entries()) {
    if (now - data.resetTime > 60000) { // Clean entries older than 1 minute
      rateLimitStore.delete(key);
    }
  }
}, 60000); // Run cleanup every minute

/**
 * Rate limit middleware
 * @param {Object} options - Rate limit options
 * @param {number} options.windowMs - Time window in milliseconds (default: 60000 = 1 minute)
 * @param {number} options.maxRequests - Maximum requests per window (default: 100)
 * @param {string} options.keyGenerator - Function to generate rate limit key (default: IP + path)
 */
function rateLimit(options = {}) {
  const {
    windowMs = 60000, // 1 minute
    maxRequests = 100,
    keyGenerator = (req) => {
      // Use IP address and path as key
      const ip = req.ip || req.connection.remoteAddress || 'unknown';
      const path = req.path || req.url;
      return `${ip}:${path}`;
    },
  } = options;

  return (req, res, next) => {
    const key = keyGenerator(req);
    const now = Date.now();
    
    let record = rateLimitStore.get(key);
    
    if (!record || now > record.resetTime) {
      // Create new record or reset expired one
      record = {
        count: 0,
        resetTime: now + windowMs,
      };
      rateLimitStore.set(key, record);
    }
    
    record.count++;
    
    // Set rate limit headers
    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - record.count));
    res.setHeader('X-RateLimit-Reset', new Date(record.resetTime).toISOString());
    
    if (record.count > maxRequests) {
      return res.status(429).json({
        error: 'Too many requests',
        message: `Rate limit exceeded. Maximum ${maxRequests} requests per ${windowMs / 1000} seconds.`,
        retryAfter: Math.ceil((record.resetTime - now) / 1000),
      });
    }
    
    next();
  };
}

/**
 * Stricter rate limit for detection endpoint (more expensive operation)
 */
const detectRateLimit = rateLimit({
  windowMs: 60000, // 1 minute
  maxRequests: 20, // 20 requests per minute
  keyGenerator: (req) => {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const userId = req.userId || 'anonymous';
    return `detect:${ip}:${userId}`;
  },
});

/**
 * Rate limit for resume upload (large file operation)
 */
const uploadRateLimit = rateLimit({
  windowMs: 300000, // 5 minutes
  maxRequests: 5, // 5 uploads per 5 minutes
  keyGenerator: (req) => {
    const userId = req.userId || req.ip || 'unknown';
    return `upload:${userId}`;
  },
});

module.exports = {
  rateLimit,
  detectRateLimit,
  uploadRateLimit,
};

