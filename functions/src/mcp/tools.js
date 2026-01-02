/*
 * MCP Tools
 * Role: Define MCP tools that wrap existing orchestrator functions
 */

const {
  orchestrateResumeUpload,
  orchestrateProfileSubmit,
  orchestrateApplicationDetect,
  orchestrateApplicationFeedback,
} = require('../orchestrator/mcp.orchestrator');
const { ProfileRepository } = require('../db/profile.repository');
const { GapDetectionAgent } = require('../agents/gapDetection.agent');
const { DynamicFormAgent } = require('../agents/dynamicForm.agent');
const { ApplicantSchema } = require('../schemas/applicant.schema');
const { getUserIdFromContext } = require('./auth');
const { EventRepository } = require('../db/event.repository');

/**
 * Create event log helper for MCP operations
 */
function createEventLog(userId) {
  const eventLog = [];
  const originalPush = eventLog.push.bind(eventLog);
  
  eventLog.push = function(event) {
    originalPush(event);
    // Save to database (fire and forget)
    if (userId && event.type) {
      EventRepository.add({
        user_id: userId,
        application_id: null,
        type: event.type,
        timestamp: event.ts || Date.now(),
        payload: event.payload || null,
      }).catch(err => {
        console.error('[EventLog] Failed to save event to database:', err);
      });
    }
  };
  
  return eventLog;
}

/**
 * Register all MCP tools
 */
function registerTools(server) {
  // Tool: upload_resume
  server.setRequestHandler('tools/call', async (request) => {
    if (request.params.name === 'upload_resume') {
      const { userId, resume } = request.params.arguments;
      const context = request.context || {};
      
      // Get userId from context if not provided
      const finalUserId = userId || await getUserIdFromContext(context);
      
      if (!finalUserId) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'User ID is required. Please provide userId or authenticate with a session token.' }),
            },
          ],
          isError: true,
        };
      }
      
      if (!resume) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'Resume metadata is required' }),
            },
          ],
          isError: true,
        };
      }
      
      try {
        const eventLog = createEventLog(finalUserId);
        const result = await orchestrateResumeUpload({
          userId: finalUserId,
          resume,
          eventLog,
        });
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'ok',
                step: 'resume_parsed',
                data: result,
              }),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: error.message }),
            },
          ],
          isError: true,
        };
      }
    }
    
    // Tool: get_profile_status
    if (request.params.name === 'get_profile_status') {
      const { userId } = request.params.arguments;
      const context = request.context || {};
      
      const finalUserId = userId || await getUserIdFromContext(context);
      
      if (!finalUserId) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'User ID is required. Please provide userId or authenticate with a session token.' }),
            },
          ],
          isError: true,
        };
      }
      
      try {
        const status = await ProfileRepository.getStatus(finalUserId);
        const profile = await ProfileRepository.getByUserId(finalUserId) || {};
        
        const gaps = GapDetectionAgent.detectMissing(ApplicantSchema, profile);
        const hasGaps = gaps.missing && gaps.missing.length > 0;
        
        let response = {
          status: status,
          needsForm: false,
        };
        
        if (status === 'INCOMPLETE' || (status !== 'COMPLETE' && hasGaps)) {
          const formSchemaRaw = DynamicFormAgent.generateForm(gaps.missing);
          
          const formSchema = {
            formId: formSchemaRaw.content?.title?.toLowerCase().replace(/\s+/g, '-') || 'profile-completion',
            fields: (formSchemaRaw.content?.fields || []).map(field => {
              const fieldName = field.id || field.path || '';
              const fieldLabel = field.label || fieldName.replace(/\./g, ' ').replace(/\b\w/g, l => l.toUpperCase());
              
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
                  options: ['Yes', 'No', 'Depends on location'],
                };
              }
              
              return {
                name: fieldName,
                label: fieldLabel,
                type: fieldType,
                required: field.required !== false,
              };
            }),
          };
          
          response.needsForm = true;
          response.formSchema = formSchema;
        }
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(response),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: error.message }),
            },
          ],
          isError: true,
        };
      }
    }
    
    // Tool: submit_profile
    if (request.params.name === 'submit_profile') {
      const { userId, formValues } = request.params.arguments;
      const context = request.context || {};
      
      const finalUserId = userId || await getUserIdFromContext(context);
      
      if (!finalUserId) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'User ID is required. Please provide userId or authenticate with a session token.' }),
            },
          ],
          isError: true,
        };
      }
      
      if (!formValues) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'Form values are required' }),
            },
          ],
          isError: true,
        };
      }
      
      try {
        const eventLog = createEventLog(finalUserId);
        const result = await orchestrateProfileSubmit({
          userId: finalUserId,
          formValues,
          eventLog,
        });
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'ok',
                step: 'profile_updated',
                data: result,
              }),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: error.message }),
            },
          ],
          isError: true,
        };
      }
    }
    
    // Tool: detect_application
    if (request.params.name === 'detect_application') {
      const { userId, page, forms } = request.params.arguments;
      const context = request.context || {};
      
      const finalUserId = userId || await getUserIdFromContext(context);
      
      if (!finalUserId) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'User ID is required. Please provide userId or authenticate with a session token.' }),
            },
          ],
          isError: true,
        };
      }
      
      if (!forms || !Array.isArray(forms)) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'Forms array is required' }),
            },
          ],
          isError: true,
        };
      }
      
      try {
        const eventLog = createEventLog(finalUserId);
        const plan = await orchestrateApplicationDetect({
          userId: finalUserId,
          page: page || {},
          forms,
          eventLog,
        });
        
        // Transform server action format to client-compatible format
        const clientActions = plan.actions
          .filter(action => action.type === 'fill')
          .map(action => {
            const field = action.field || {};
            const fieldId = field.id || field.name || `field_${field.fieldIndex || 0}`;
            const fieldLabel = field.label || fieldId.replace(/[_-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
            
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
              confidence: action.confidence,
            };
          });
        
        const shouldAutofill = clientActions.length > 0 && 
          clientActions.some(a => a.confidence >= 0.7);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                shouldAutofill: shouldAutofill,
                autofillPlan: {
                  planId: plan.planId,
                  actions: clientActions,
                },
              }),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: error.message }),
            },
          ],
          isError: true,
        };
      }
    }
    
    // Tool: submit_feedback
    if (request.params.name === 'submit_feedback') {
      const { userId, planId, errors } = request.params.arguments;
      const context = request.context || {};
      
      const finalUserId = userId || await getUserIdFromContext(context);
      
      if (!finalUserId) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'User ID is required. Please provide userId or authenticate with a session token.' }),
            },
          ],
          isError: true,
        };
      }
      
      if (!planId) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'Plan ID is required' }),
            },
          ],
          isError: true,
        };
      }
      
      try {
        const eventLog = createEventLog(finalUserId);
        const update = await orchestrateApplicationFeedback({
          userId: finalUserId,
          planId,
          errors: errors || [],
          eventLog,
        });
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'ok',
                step: 'correction_applied',
                data: update,
              }),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: error.message }),
            },
          ],
          isError: true,
        };
      }
    }
    
    // Tool: reject_autofill
    if (request.params.name === 'reject_autofill') {
      const { userId, planId, reason } = request.params.arguments;
      const context = request.context || {};
      
      const finalUserId = userId || await getUserIdFromContext(context);
      
      if (!finalUserId) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'User ID is required. Please provide userId or authenticate with a session token.' }),
            },
          ],
          isError: true,
        };
      }
      
      try {
        const eventLog = createEventLog(finalUserId);
        if (eventLog && eventLog.push) {
          eventLog.push({
            type: 'autofill_rejected',
            ts: Date.now(),
            payload: { planId, reason: reason || 'user_declined' },
          });
        }
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: 'Rejection logged',
              }),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: error.message }),
            },
          ],
          isError: true,
        };
      }
    }
    
    // Unknown tool
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ error: `Unknown tool: ${request.params.name}` }),
        },
      ],
      isError: true,
    };
  });
  
  // List available tools
  server.setRequestHandler('tools/list', async () => {
    return {
      tools: [
        {
          name: 'upload_resume',
          description: 'Upload and parse a resume file to extract profile information',
          inputSchema: {
            type: 'object',
            properties: {
              userId: {
                type: 'string',
                description: 'User ID (optional if authenticated via session token)',
              },
              resume: {
                type: 'object',
                description: 'Resume metadata',
                properties: {
                  fileName: { type: 'string' },
                  size: { type: 'number' },
                  mimeType: { type: 'string' },
                  storageKey: { type: 'string' },
                },
                required: ['fileName'],
              },
            },
          },
        },
        {
          name: 'get_profile_status',
          description: 'Get current profile status and form schema if profile is incomplete',
          inputSchema: {
            type: 'object',
            properties: {
              userId: {
                type: 'string',
                description: 'User ID (optional if authenticated via session token)',
              },
            },
          },
        },
        {
          name: 'submit_profile',
          description: 'Submit profile form data to complete user profile',
          inputSchema: {
            type: 'object',
            properties: {
              userId: {
                type: 'string',
                description: 'User ID (optional if authenticated via session token)',
              },
              formValues: {
                type: 'object',
                description: 'Form values from dynamic form',
              },
            },
            required: ['formValues'],
          },
        },
        {
          name: 'detect_application',
          description: 'Detect form fields on a job application page and create autofill plan',
          inputSchema: {
            type: 'object',
            properties: {
              userId: {
                type: 'string',
                description: 'User ID (optional if authenticated via session token)',
              },
              page: {
                type: 'object',
                description: 'Page metadata (url, title)',
                properties: {
                  url: { type: 'string' },
                  title: { type: 'string' },
                },
              },
              forms: {
                type: 'array',
                description: 'Array of form field definitions',
                items: {
                  type: 'object',
                },
              },
            },
            required: ['forms'],
          },
        },
        {
          name: 'submit_feedback',
          description: 'Submit feedback on autofill actions to improve future plans',
          inputSchema: {
            type: 'object',
            properties: {
              userId: {
                type: 'string',
                description: 'User ID (optional if authenticated via session token)',
              },
              planId: {
                type: 'string',
                description: 'Plan ID from detect_application',
              },
              errors: {
                type: 'array',
                description: 'Array of error objects',
                items: {
                  type: 'object',
                },
              },
            },
            required: ['planId'],
          },
        },
        {
          name: 'reject_autofill',
          description: 'Log when user rejects an autofill plan',
          inputSchema: {
            type: 'object',
            properties: {
              userId: {
                type: 'string',
                description: 'User ID (optional if authenticated via session token)',
              },
              planId: {
                type: 'string',
                description: 'Plan ID that was rejected',
              },
              reason: {
                type: 'string',
                description: 'Reason for rejection',
              },
            },
            required: ['planId'],
          },
        },
      ],
    };
  });
}

module.exports = { registerTools };

