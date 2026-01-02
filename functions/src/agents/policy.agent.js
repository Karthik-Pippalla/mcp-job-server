/*
 * PolicyAgent
 * Role: Enforce policies for autofill actions (e.g., sensitive fields require approval).
 */

class PolicyAgent {
  static evaluateAction(action) {
    // Basic policy examples
    const sensitive = /ssn|social.?security|passport|tax.?id|driver.?license|credit.?card|cvv|bank.?account|routing.?number|password|security.?question|race|ethnicity|gender.?identity|disability|veteran|criminal|background.?check/i;

    if (action.type === 'fill' && sensitive.test(action.fieldLabel || action.profilePath || '')) {
      return { allowed: false, reason: 'sensitive_field', confidence: 0.95 };
    }

    return { allowed: true, reason: 'ok', confidence: 0.9 };
  }
}

module.exports = { PolicyAgent };
