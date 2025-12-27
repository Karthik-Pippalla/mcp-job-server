/*
 * ProfileStore
 * Role: Hold canonical applicant profile with confidence and status.
 */

const state = {
  profile: {
    name: { first: null, last: null },
    contact: { email: null, phone: null },
    location: { city: null, country: null },
    experience: [],
    education: [],
    resume: null,
    resumes: [],
  },
  status: 'INCOMPLETE',
};

class ProfileStore {
  static merge(patch, confidence = 0.7) {
    // Simple merge; later can track per-field confidence in vector DB
    function merge(target, src) {
      for (const k of Object.keys(src || {})) {
        const v = src[k];
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          target[k] = merge(target[k] || {}, v);
        } else {
          target[k] = v;
        }
      }
      return target;
    }
    state.profile = merge({ ...state.profile }, patch);
    return state.profile;
  }

  static get() {
    return state.profile;
  }

  static setStatus(status) {
    state.status = status;
  }

  static getStatus() {
    return state.status;
  }
}

module.exports = { ProfileStore };
