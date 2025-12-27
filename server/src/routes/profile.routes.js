/*
 * Profile Routes
 * Flow:
 * - POST /submit: user submits dynamic form values
 * - ValidationAgent validates user input
 * - Merge into canonical profile store and transition state
 */

const express = require('express');
const router = express.Router();

const { orchestrateProfileSubmit } = require('../orchestrator/mcp.orchestrator');

router.post('/submit', async (req, res, next) => {
  try {
    const { formValues } = req.body; // structured JSON values from dynamic form
    req.eventLog.push({ type: 'profile_submit_received', ts: Date.now(), payload: { formValues } });

    const result = await orchestrateProfileSubmit({ formValues, eventLog: req.eventLog });

    res.json({ status: 'ok', step: 'profile_updated', data: result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
