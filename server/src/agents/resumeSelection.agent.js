/*
 * ResumeSelectionAgent
 * Role: Decide which resume to use (if multiple). Placeholder: choose latest.
 */

class ResumeSelectionAgent {
  static select(profile) {
    const resumes = profile?.resumes || (profile?.resume ? [profile.resume] : []);
    const selected = resumes.sort((a, b) => (b?.uploadedAt || 0) - (a?.uploadedAt || 0))[0] || null;
    return { selected, confidence: selected ? 0.9 : 0.5 };
  }
}

module.exports = { ResumeSelectionAgent };
