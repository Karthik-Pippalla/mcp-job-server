/*
 * ResumeParserAgent
 * Role: Simulate resume parsing to extract partial applicant profile.
 * Notes: No AI calls yet; placeholder logic based on provided metadata.
 */

class ResumeParserAgent {
  static parse(resumeMeta) {
    // Placeholder: Extract from filename conventions, mimeType, etc.
    const confidenceBase = 0.6;
    const inferred = {};

    if (resumeMeta?.fileName) {
      const namePart = resumeMeta.fileName.split('.')[0];
      const tokens = namePart.split(/[-_\s]/);
      if (tokens.length >= 2) {
        inferred.firstName = tokens[0];
        inferred.lastName = tokens[1];
      }
    }

    return {
      profilePatch: {
        name: {
          first: inferred.firstName || null,
          last: inferred.lastName || null,
        },
        resume: {
          fileName: resumeMeta?.fileName || null,
          mimeType: resumeMeta?.mimeType || null,
          size: resumeMeta?.size || null,
          storageKey: resumeMeta?.storageKey || null,
        },
      },
      confidence: confidenceBase,
      evidence: { source: 'filename_heuristic', fields: Object.keys(inferred) },
    };
  }
}

module.exports = { ResumeParserAgent };
