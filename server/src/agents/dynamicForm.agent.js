/*
 * DynamicFormAgent
 * Role: Generate a dynamic form schema to ask the user for missing fields.
 * Output conforms to schemas/dynamicForm.schema.js
 */

class DynamicFormAgent {
  static generateForm(missingItems) {
    const fields = missingItems.map((m) => {
      const label = m.path.replace(/\./g, ' ').toUpperCase();
      const type = m.path.includes('email') ? 'email' : m.path.includes('phone') ? 'tel' : 'text';
      return {
        id: m.path,
        label,
        type,
        required: true,
      };
    });

    return {
      type: 'render_section',
      section: 'profile_completion',
      content: {
        title: 'Complete Profile',
        description: 'Please provide the missing information',
        fields,
      },
      confidence: 0.8,
    };
  }
}

module.exports = { DynamicFormAgent };
