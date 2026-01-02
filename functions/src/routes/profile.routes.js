/*
 * Profile Routes
 * Flow:
 * - GET /status: Get current profile status and form schema if needed
 * - POST /submit: user submits dynamic form values
 * - ValidationAgent validates user input
 * - Merge into canonical profile store and transition state
 */

const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.middleware');
const { orchestrateProfileSubmit } = require('../orchestrator/mcp.orchestrator');
const { ProfileRepository } = require('../db/profile.repository');
const { GapDetectionAgent } = require('../agents/gapDetection.agent');
const { DynamicFormAgent } = require('../agents/dynamicForm.agent');
const { ApplicantSchema } = require('../schemas/applicant.schema');

router.get('/status', requireAuth, async (req, res, next) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    if (req.eventLog && req.eventLog.push) {
      req.eventLog.push({ type: 'profile_status_requested', ts: Date.now() });
    }

    const status = await ProfileRepository.getStatus(userId);
    const profile = await ProfileRepository.getByUserId(userId) || {};

    // Check for missing fields
    const gaps = GapDetectionAgent.detectMissing(ApplicantSchema, profile);
    const hasGaps = gaps.missing && gaps.missing.length > 0;

    let response = {
      status: status,
      needsForm: false
    };

    // If profile is incomplete or has gaps, generate form schema
    if (status === 'INCOMPLETE' || (status !== 'COMPLETE' && hasGaps)) {
      const formSchemaRaw = DynamicFormAgent.generateForm(gaps.missing);
      
      // Transform to client-expected format
      const formSchema = {
        formId: formSchemaRaw.content?.title?.toLowerCase().replace(/\s+/g, '-') || 'profile-completion',
        fields: (formSchemaRaw.content?.fields || []).map(field => {
          // Map server field format to client format
          const fieldName = field.id || field.path || '';
          const fieldLabel = field.label || fieldName.replace(/\./g, ' ').replace(/\b\w/g, l => l.toUpperCase());
          
          // Determine field type
          let fieldType = 'text';
          if (fieldName.includes('email')) fieldType = 'email';
          else if (fieldName.includes('phone')) fieldType = 'tel';
          else if (fieldName.includes('years') || fieldName.includes('experience')) fieldType = 'number';
          else if (fieldName.includes('relocate') || fieldName.includes('willing')) {
            fieldType = 'select';
            return {
              name: fieldName,
              label: fieldLabel,
              type: 'select',
              required: field.required !== false,
              options: ['Yes', 'No', 'Depends on location']
            };
          }

          return {
            name: fieldName,
            label: fieldLabel,
            type: fieldType,
            required: field.required !== false
          };
        })
      };

      response.needsForm = true;
      response.formSchema = formSchema;
    }

    res.json(response);
  } catch (err) {
    next(err);
  }
});

router.post('/submit', requireAuth, async (req, res, next) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    const { formValues } = req.body; // structured JSON values from dynamic form
    if (req.eventLog && req.eventLog.push) {
      req.eventLog.push({ type: 'profile_submit_received', ts: Date.now(), payload: { formValues } });
    }

    const result = await orchestrateProfileSubmit({ userId, formValues, eventLog: req.eventLog });

    res.json({ status: 'ok', step: 'profile_updated', data: result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
