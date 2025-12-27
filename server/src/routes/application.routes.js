/*
 * Application Routes
 * Flows:
 * - POST /detect: Given page form structure and metadata -> action plan
 * - POST /feedback: Given validation errors -> correction + updated policy
 */

const express = require('express');
const router = express.Router();

const { orchestrateApplicationDetect, orchestrateApplicationFeedback } = require('../orchestrator/mcp.orchestrator');

router.post('/detect', async (req, res, next) => {
  try {
    const { page, forms } = req.body; // structured metadata only
    req.eventLog.push({ type: 'application_detect_received', ts: Date.now(), payload: { page, forms } });

    const plan = await orchestrateApplicationDetect({ page, forms, eventLog: req.eventLog });

    res.json({ status: 'ok', step: 'action_plan', data: plan });
  } catch (err) {
    next(err);
  }
});

router.post('/feedback', async (req, res, next) => {
  try {
    const { planId, errors } = req.body; // validation errors from client execution
    req.eventLog.push({ type: 'application_feedback_received', ts: Date.now(), payload: { planId, errors } });

    const update = await orchestrateApplicationFeedback({ planId, errors, eventLog: req.eventLog });

    res.json({ status: 'ok', step: 'correction_applied', data: update });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
