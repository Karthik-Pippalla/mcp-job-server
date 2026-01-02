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
const { ProfileRepository } = require('../db/profile.repository');
const { ApplicationRepository } = require('../db/application.repository');
const { ResumeRepository } = require('../db/resume.repository');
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

const orchestrateResumeUpload = async ({ userId, resume, eventLog }) => {
  if (!userId) {
    throw new Error('User ID is required for resume upload');
  }
  
  const parsed = await ResumeParserAgent.parse(resume);
  if (eventLog && eventLog.push) {
    eventLog.push({ type: 'resume_parsed', ts: Date.now(), payload: parsed });
  }

  // Get or create profile ID
  let profileId = await ProfileRepository.getProfileId(userId);
  if (!profileId) {
    // Create profile if it doesn't exist
    await ProfileRepository.upsert(userId, {}, 'INCOMPLETE');
    profileId = await ProfileRepository.getProfileId(userId);
  }

  // Save resume to database with embedding
  const resumeData = {
    name: parsed.profilePatch.name,
    email: parsed.profilePatch.contact?.email,
    summary: parsed.profilePatch.summary,
    experience: parsed.profilePatch.experience || [],
    education: parsed.profilePatch.education || [],
    skills: parsed.profilePatch.skills || [],
    ...parsed.profilePatch.resume,
  };

  await ResumeRepository.create(profileId, resume, resumeData);

  // Merge partial profile into store (excluding resume object)
  const profilePatchWithoutResume = { ...parsed.profilePatch };
  delete profilePatchWithoutResume.resume;
  await ProfileRepository.merge(userId, profilePatchWithoutResume, parsed.confidence);

  // Get updated profile
  const profile = await ProfileRepository.getByUserId(userId);

  // Detect missing fields
  const gaps = GapDetectionAgent.detectMissing(ApplicantSchema, profile || {});
  if (eventLog && eventLog.push) {
    eventLog.push({ type: 'gaps_detected', ts: Date.now(), payload: gaps });
  }

  // Create dynamic form schema
  const formSchema = DynamicFormAgent.generateForm(gaps.missing);
  if (eventLog && eventLog.push) {
    eventLog.push({ type: 'dynamic_form_generated', ts: Date.now(), payload: formSchema });
  }

  return { parsed, gaps, formSchema, profile: profile || {} };
};

const orchestrateProfileSubmit = async ({ userId, formValues, eventLog }) => {
  if (!userId) {
    throw new Error('User ID is required for profile submit');
  }
  
  const validation = ValidationAgent.validate(formValues);
  if (eventLog && eventLog.push) {
    eventLog.push({ type: 'profile_validation', ts: Date.now(), payload: validation });
  }

  if (!validation.valid) {
    return { updated: false, validation };
  }

  // Merge values into canonical profile
  await ProfileRepository.merge(userId, formValues, 0.95);
  await ProfileRepository.setStatus(userId, 'COMPLETE');
  
  const profile = await ProfileRepository.getByUserId(userId);
  if (eventLog && eventLog.push) {
    eventLog.push({ type: 'profile_merged', ts: Date.now(), payload: { profile } });
  }

  return { updated: true, profile };
};

const orchestrateApplicationDetect = async ({ userId, page, forms, eventLog }) => {
  if (!userId) {
    throw new Error('User ID is required for application detect');
  }
  
  // Get profile
  const profile = await ProfileRepository.getByUserId(userId) || {};
  
  // Match fields
  const matches = await FieldMatchingAgent.match(forms, profile);
  if (eventLog && eventLog.push) {
    eventLog.push({ type: 'field_matches', ts: Date.now(), payload: matches });
  }

  // Select resume
  const resumeSel = ResumeSelectionAgent.select(profile);
  if (eventLog && eventLog.push) {
    eventLog.push({ type: 'resume_selected', ts: Date.now(), payload: resumeSel });
  }

  // Action planner: translate matches to explicit actions
  const actions = [];
  for (const m of matches.matches) {
    const value = getProfileValue(profile, m.profilePath);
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

  // Persist plan using repository
  const plan = await ApplicationRepository.createApplicationWithPlan(
    userId,
    page || {},
    forms || [],
    filteredActions
  );
  
  if (eventLog && eventLog.push) {
    eventLog.push({ type: 'plan_created', ts: Date.now(), payload: { planId: plan.planId, actions: filteredActions } });
  }

  return { planId: plan.planId, actions: filteredActions };
};

const orchestrateApplicationFeedback = async ({ userId, planId, errors, eventLog }) => {
  if (!userId) {
    throw new Error('User ID is required for application feedback');
  }
  
  const plan = await ApplicationRepository.getPlan(planId, userId);
  if (!plan) {
    return { updated: false, error: 'plan_not_found' };
  }

  const correction = CorrectionAgent.applyFeedback(plan, errors);
  if (eventLog && eventLog.push) {
    eventLog.push({ type: 'plan_corrected', ts: Date.now(), payload: correction });
  }

  await ApplicationRepository.updatePlan(planId, userId, correction.updatedPlan);
  const updatedPlan = await ApplicationRepository.getPlan(planId, userId);
  return { updated: true, plan: updatedPlan };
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
