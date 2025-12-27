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

const { orchestrateResumeUpload } = require('../orchestrator/mcp.orchestrator');

router.post('/upload', async (req, res, next) => {
  try {
    const { resume } = req.body; // { fileName, size, mimeType, storageKey? }
    req.eventLog.push({ type: 'resume_upload_received', ts: Date.now(), payload: { resume } });

    const result = await orchestrateResumeUpload({ resume, eventLog: req.eventLog });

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
