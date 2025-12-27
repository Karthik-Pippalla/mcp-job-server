/*
 * CorrectionAgent
 * Role: Adapt decisions based on validation errors received from the client.
 */

class CorrectionAgent {
  static applyFeedback(plan, errors = []) {
    const adjustments = [];

    for (const err of errors) {
      adjustments.push({ type: 'reduce_confidence', target: err.field || err.fieldId, delta: 0.1 });
    }

    const updatedPlan = { ...plan, adjustments };
    return { updatedPlan, confidence: 0.7 };
  }
}

module.exports = { CorrectionAgent };
