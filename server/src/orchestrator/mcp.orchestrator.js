/*
 * MCP Orchestrator
 * Role: Coordinate agents; central place for event-driven flows and action planning.
 * No agent calls another directly; orchestrator invokes them and aggregates results.
 */

const { ResumeParserAgent } = require('../agents/resumeParser.agent');
const { GapDetectionAgent } = require('../agents/gapDetection.agent');
const { DynamicFormAgent } = require('../agents/dynamicForm.agent');
const { ValidationAgent } = require('../agents/validation.agent');
const { FieldMatchingAgent } = require('../agents/fieldMatching.agent');
const { ResumeSelectionAgent } = require('../agents/resumeSelection.agent');
const { PolicyAgent } = require('../agents/policy.agent');
const { CorrectionAgent } = require('../agents/correction.agent');
const { ProfileStore } = require('../memory/profile.store');
const { ApplicationStore } = require('../memory/application.store');
const { ApplicantSchema } = require('../schemas/applicant.schema');

// Utility: shallow merge for nested objects
const deepMerge = (target, source) => {
  for (const key of Object.keys(source || {})) {
    const sv = source[key];
    if (sv && typeof sv === 'object' && !Array.isArray(sv)) {
      target[key] = deepMerge(target[key] || {}, sv);
    } else {
      target[key] = sv;
    }
  }
  return target;
};

const orchestrateResumeUpload = async ({ resume, eventLog }) => {
  const parsed = ResumeParserAgent.parse(resume);
  eventLog.push({ type: 'resume_parsed', ts: Date.now(), payload: parsed });

  // Merge partial profile into store
  ProfileStore.merge(parsed.profilePatch, parsed.confidence);

  // Detect missing fields
  const gaps = GapDetectionAgent.detectMissing(ApplicantSchema, ProfileStore.get());
  eventLog.push({ type: 'gaps_detected', ts: Date.now(), payload: gaps });

  // Create dynamic form schema
  const formSchema = DynamicFormAgent.generateForm(gaps.missing);
  eventLog.push({ type: 'dynamic_form_generated', ts: Date.now(), payload: formSchema });

  return { parsed, gaps, formSchema, profile: ProfileStore.get() };
};

const orchestrateProfileSubmit = async ({ formValues, eventLog }) => {
  const validation = ValidationAgent.validate(formValues);
  eventLog.push({ type: 'profile_validation', ts: Date.now(), payload: validation });

  if (!validation.valid) {
    return { updated: false, validation };
  }

  // Merge values into canonical profile
  ProfileStore.merge(formValues, 0.95);
  ProfileStore.setStatus('COMPLETE');
  eventLog.push({ type: 'profile_merged', ts: Date.now(), payload: { profile: ProfileStore.get() } });

  return { updated: true, profile: ProfileStore.get() };
};

const orchestrateApplicationDetect = async ({ page, forms, eventLog }) => {
  // Match fields
  const matches = FieldMatchingAgent.match(forms, ProfileStore.get());
  eventLog.push({ type: 'field_matches', ts: Date.now(), payload: matches });

  // Select resume
  const resumeSel = ResumeSelectionAgent.select(ProfileStore.get());
  eventLog.push({ type: 'resume_selected', ts: Date.now(), payload: resumeSel });

  // Action planner: translate matches to explicit actions
  const actions = [];
  for (const m of matches.matches) {
    const value = getProfileValue(ProfileStore.get(), m.profilePath);
    if (value !== undefined && value !== null) {
      actions.push({
        type: 'fill',
        field: m.fieldRef,
        profilePath: m.profilePath,
        value,
        confidence: m.confidence,
      });
    } else {
      actions.push({ type: 'ask_user', field: m.fieldRef, profilePath: m.profilePath, confidence: 0.6 });
    }
  }

  if (resumeSel.selected) {
    actions.push({ type: 'upload_resume', resume: resumeSel.selected, confidence: resumeSel.confidence });
  }

  // Apply policy check per action
  const filteredActions = actions.filter((a) => PolicyAgent.evaluateAction(a).allowed);

  // Persist plan
  const planId = ApplicationStore.savePlan({ page, forms, actions: filteredActions });
  eventLog.push({ type: 'plan_created', ts: Date.now(), payload: { planId, actions: filteredActions } });

  return { planId, actions: filteredActions };
};

const orchestrateApplicationFeedback = async ({ planId, errors, eventLog }) => {
  const plan = ApplicationStore.getPlan(planId);
  if (!plan) {
    return { updated: false, error: 'plan_not_found' };
  }

  const correction = CorrectionAgent.applyFeedback(plan, errors);
  eventLog.push({ type: 'plan_corrected', ts: Date.now(), payload: correction });

  ApplicationStore.updatePlan(planId, correction.updatedPlan);
  return { updated: true, plan: ApplicationStore.getPlan(planId) };
};

// Helpers
function getProfileValue(obj, path) {
  return path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);
}

module.exports = {
  orchestrateResumeUpload,
  orchestrateProfileSubmit,
  orchestrateApplicationDetect,
  orchestrateApplicationFeedback,
};
