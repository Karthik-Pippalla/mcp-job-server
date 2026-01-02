/*
 * Resume Routes
 * Flow:
 * 1) POST /upload: Accept resume metadata (simulate parsing)
 * 2) Orchestrator invokes ResumeParserAgent -> partial profile
 * 3) GapDetectionAgent -> missing fields
 * 4) DynamicFormAgent -> dynamic form schema to request from user
 */

const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.middleware');
const { uploadRateLimit } = require('../middleware/rateLimit.middleware');
const { orchestrateResumeUpload } = require('../orchestrator/mcp.orchestrator');

router.post('/upload', uploadRateLimit, requireAuth, async (req, res, next) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    const { resume } = req.body; // { fileName, size, mimeType, storageKey? }
    if (req.eventLog && req.eventLog.push) {
      req.eventLog.push({ type: 'resume_upload_received', ts: Date.now(), payload: { resume } });
    }

    const result = await orchestrateResumeUpload({ userId, resume, eventLog: req.eventLog });

    res.json({
      status: 'ok',
      step: 'resume_parsed',
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
