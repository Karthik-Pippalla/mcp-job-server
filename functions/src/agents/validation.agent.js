/*
 * ValidationAgent
 * Role: Validate user-provided form inputs against the applicant schema constraints.
 */

class ValidationAgent {
  static validate(formValues) {
    const errors = [];

    if (formValues?.contact?.email) {
      const ok = /.+@.+\..+/.test(formValues.contact.email);
      if (!ok) errors.push({ field: 'contact.email', message: 'Invalid email', confidence: 0.95 });
    }

    if (formValues?.contact?.phone) {
      const ok = /^[0-9\-\+\s]{7,15}$/.test(formValues.contact.phone);
      if (!ok) errors.push({ field: 'contact.phone', message: 'Invalid phone', confidence: 0.9 });
    }

    return { valid: errors.length === 0, errors };
  }
}

module.exports = { ValidationAgent };
