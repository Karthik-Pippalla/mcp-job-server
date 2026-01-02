/*
 * FieldMatchingAgent
 * Role: Map page form fields to applicant profile fields.
 * Input: structured form fields (no DOM), page metadata
 * Uses OpenAI API if available for better matching, falls back to regex patterns
 */

const { getOpenAIClient, isOpenAIAvailable } = require('../config/openai.config');

class FieldMatchingAgent {
  /**
   * Match form fields to profile fields
   * @param {Array} forms - Array of form objects with fields
   * @param {Object} profile - Applicant profile data
   * @returns {Promise<Object>} Matches object with array of matches
   */
  static async match(forms = [], profile = {}) {
    // If OpenAI is available, use AI for better matching
    if (isOpenAIAvailable()) {
      try {
        return await this.matchWithAI(forms, profile);
      } catch (error) {
        console.error('[FieldMatchingAgent] AI matching failed, falling back to heuristic:', error.message);
        // Fall through to heuristic matching
      }
    }

    // Fallback: Use regex-based pattern matching
    return this.matchWithHeuristic(forms, profile);
  }

  /**
   * Match fields using OpenAI API
   * @private
   */
  static async matchWithAI(forms, profile) {
    const openai = getOpenAIClient();

    // Collect all fields from all forms
    const allFields = [];
    for (const form of forms) {
      for (const field of form.fields || []) {
        allFields.push({
          formId: form.id,
          fieldId: field.id,
          name: field.name || '',
          label: field.label || '',
          type: field.type || 'text',
          placeholder: field.placeholder || '',
        });
      }
    }

    if (allFields.length === 0) {
      return { matches: [] };
    }

    const profileSummary = JSON.stringify(profile, null, 2);
    const fieldsSummary = JSON.stringify(allFields, null, 2);

    const prompt = `You are a form field matcher. Match each form field to the most appropriate path in the user profile.

Available profile paths:
- name.first (first name)
- name.last (last name)
- contact.email (email address)
- contact.phone (phone number)
- location.city (city)
- location.country (country)
- experience (array of work experience)
- education (array of education entries)
- skills (array of skills)

User Profile:
${profileSummary}

Form Fields:
${fieldsSummary}

For each field, determine:
1. The best matching profile path (or null if no good match)
2. Confidence score (0.0 to 1.0)
3. Only match if confidence >= 0.7

Return a JSON array of matches in this format:
[
  {
    "fieldIndex": 0,
    "formId": "form_id",
    "fieldId": "field_id",
    "profilePath": "contact.email",
    "confidence": 0.95
  }
]

Return a JSON object with a "matches" array containing the matches. Example:
{
  "matches": [
    {
      "formId": "form_id",
      "fieldId": "field_id",
      "profilePath": "contact.email",
      "confidence": 0.95
    }
  ]
}

Return ONLY valid JSON, no additional text.`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a form field matcher. Return only valid JSON objects with a "matches" array.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const aiMatches = JSON.parse(response.choices[0].message.content);
    const matchesArray = Array.isArray(aiMatches.matches) ? aiMatches.matches : [];

    // Map AI response to our format
    const matches = matchesArray
      .filter((m) => m.profilePath && m.confidence >= 0.7)
      .map((m) => ({
        fieldRef: { formId: m.formId, fieldId: m.fieldId },
        profilePath: m.profilePath,
        confidence: Math.min(1.0, Math.max(0.0, m.confidence || 0.7)),
      }));

    return { matches };
  }

  /**
   * Match fields using regex patterns (fallback)
   * @private
   */
  static matchWithHeuristic(forms, profile) {
    const matches = [];

    for (const form of forms) {
      for (const field of form.fields || []) {
        const name = (field.name || field.id || '').toLowerCase();
        const label = (field.label || '').toLowerCase();
        const searchText = `${name} ${label}`;
        let profilePath = null;
        let confidence = 0.5;

        if (/email/i.test(searchText)) {
          profilePath = 'contact.email';
          confidence = 0.9;
        } else if (/phone|tel/i.test(searchText)) {
          profilePath = 'contact.phone';
          confidence = 0.85;
        } else if (/first.?name|given.?name/i.test(searchText)) {
          profilePath = 'name.first';
          confidence = 0.8;
        } else if (/last.?name|surname|family.?name/i.test(searchText)) {
          profilePath = 'name.last';
          confidence = 0.8;
        } else if (/city/i.test(searchText)) {
          profilePath = 'location.city';
          confidence = 0.75;
        } else if (/country/i.test(searchText)) {
          profilePath = 'location.country';
          confidence = 0.75;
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
