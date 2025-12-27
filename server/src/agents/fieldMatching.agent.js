/*
 * FieldMatchingAgent
 * Role: Map page form fields to applicant profile fields.
 * Input: structured form fields (no DOM), page metadata
 */

class FieldMatchingAgent {
  static match(forms = [], profile = {}) {
    const matches = [];

    for (const form of forms) {
      for (const field of form.fields || []) {
        const name = (field.name || field.id || '').toLowerCase();
        let profilePath = null;
        let confidence = 0.5;

        if (/email/i.test(name)) {
          profilePath = 'contact.email';
          confidence = 0.9;
        } else if (/phone|tel/i.test(name)) {
          profilePath = 'contact.phone';
          confidence = 0.85;
        } else if (/first.?name/i.test(name)) {
          profilePath = 'name.first';
          confidence = 0.8;
        } else if (/last.?name/i.test(name)) {
          profilePath = 'name.last';
          confidence = 0.8;
        }

        if (profilePath) {
          matches.push({ fieldRef: { formId: form.id, fieldId: field.id }, profilePath, confidence });
        }
      }
    }

    return { matches };
  }
}

module.exports = { FieldMatchingAgent };
