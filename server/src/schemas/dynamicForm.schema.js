/*
 * DynamicForm Schema
 * Role: Define structure of dynamic form sections sent to client.
 */

const DynamicFormSchema = {
  type: 'render_section',
  section: 'string',
  content: {
    title: 'string',
    description: 'string',
    fields: [
      {
        id: 'string',
        label: 'string',
        type: 'text|email|tel|select|date',
        required: 'boolean',
        options: 'array?'
      },
    ],
  },
  confidence: 'number',
};

module.exports = { DynamicFormSchema };
