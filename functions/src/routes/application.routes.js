/*
 * Application Routes
 * Flows:
 * - POST /detect: Given page form structure and metadata -> action plan
 * - POST /feedback: Given validation errors -> correction + updated policy
 */

const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.middleware');
const { detectRateLimit } = require('../middleware/rateLimit.middleware');
const { orchestrateApplicationDetect, orchestrateApplicationFeedback } = require('../orchestrator/mcp.orchestrator');

router.post('/detect', detectRateLimit, requireAuth, async (req, res, next) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    const { page, forms, formStructure } = req.body; // Accept both formats
    const formsData = forms || (formStructure ? formStructure.forms : []);
    const pageData = page || (formStructure ? { url: formStructure.url, title: formStructure.pageTitle } : {});
    
    if (req.eventLog && req.eventLog.push) {
      req.eventLog.push({ type: 'application_detect_received', ts: Date.now(), payload: { page: pageData, forms: formsData } });
    }

    const plan = await orchestrateApplicationDetect({ userId, page: pageData, forms: formsData, eventLog: req.eventLog });

    // Transform server action format to client-compatible format
    const clientActions = plan.actions
      .filter(action => action.type === 'fill') // Only include fill actions for autofill
      .map(action => {
        const field = action.field || {};
        const fieldId = field.id || field.name || `field_${field.fieldIndex || 0}`;
        const fieldLabel = field.label || fieldId.replace(/[_-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        
        // Map server action type to client action type
        let clientActionType = 'fill';
        if (field.tagName === 'SELECT' || field.type === 'select-one' || field.type === 'select-multiple') {
          clientActionType = 'select';
        } else if (field.type === 'checkbox' || field.type === 'radio') {
          clientActionType = 'check';
        }

        return {
          fieldId: fieldId,
          fieldName: field.name || null,
          fieldLabel: fieldLabel,
          action: clientActionType,
          value: action.value,
          confidence: action.confidence
        };
      });

    // Determine if we should autofill (if we have actions with high confidence)
    const shouldAutofill = clientActions.length > 0 && 
      clientActions.some(a => a.confidence >= 0.7);

    // Return client-compatible format
    res.json({
      shouldAutofill: shouldAutofill,
      autofillPlan: {
        planId: plan.planId,
        actions: clientActions
      }
    });
  } catch (err) {
    next(err);
  }
});

router.post('/feedback', requireAuth, async (req, res, next) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Accept both unified feedback and separate validation/action-failed formats
    let planId = req.body.planId;
    let errors = req.body.errors || [];

    // If errors is an array of error objects (from validation-error or action-failed)
    if (req.body.error || req.body.action) {
      errors = [req.body];
    }
    if (Array.isArray(req.body.errors)) {
      errors = req.body.errors;
    }

    if (req.eventLog && req.eventLog.push) {
      req.eventLog.push({ type: 'application_feedback_received', ts: Date.now(), payload: { planId, errors } });
    }

    const update = await orchestrateApplicationFeedback({ userId, planId, errors, eventLog: req.eventLog });

    res.json({ status: 'ok', step: 'correction_applied', data: update });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
