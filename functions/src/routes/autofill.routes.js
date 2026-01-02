/*
 * Autofill Routes
 * Flow:
 * - POST /rejected: User rejected an autofill plan
 */

const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.middleware');

router.post('/rejected', requireAuth, async (req, res, next) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    const { planId, reason } = req.body;
    if (req.eventLog && req.eventLog.push) {
      req.eventLog.push({ 
        type: 'autofill_rejected', 
        ts: Date.now(), 
        payload: { planId, reason: reason || 'user_declined' } 
      });
    }

    // Could update policy/learning here
    // For now, just log the rejection

    res.json({ success: true, message: 'Rejection logged' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
