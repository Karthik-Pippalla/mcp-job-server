/*
 * GapDetectionAgent
 * Role: Identify missing fields in the canonical applicant schema from a partial profile.
 */

class GapDetectionAgent {
  static detectMissing(applicantSchema, partialProfile) {
    const missing = [];

    const requiredFields = [
      'name.first',
      'name.last',
      'contact.email',
      'contact.phone',
      'location.city',
      'location.country',
      'experience', // list
      'education', // list
    ];

    const get = (obj, path) => path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);

    for (const path of requiredFields) {
      const value = get(partialProfile, path);
      if (value === undefined || value === null || (Array.isArray(value) && value.length === 0)) {
        missing.push({ path, reason: 'required', confidence: 0.9 });
      }
    }

    return { missing };
  }
}

module.exports = { GapDetectionAgent };
