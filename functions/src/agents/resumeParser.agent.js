/*
 * ResumeParserAgent
 * Role: Parse resume to extract partial applicant profile.
 * Uses OpenAI API if available, falls back to filename heuristic.
 */

const { getOpenAIClient, isOpenAIAvailable } = require('../config/openai.config');

class ResumeParserAgent {
  /**
   * Parse resume metadata and extract profile information
   * @param {Object} resumeMeta - Resume metadata (fileName, mimeType, size, storageKey, content)
   * @returns {Promise<Object>} Parsed profile patch with confidence
   */
  static async parse(resumeMeta) {
    // If OpenAI is available and we have resume content, use AI parsing
    if (isOpenAIAvailable() && resumeMeta?.content) {
      try {
        return await this.parseWithAI(resumeMeta);
      } catch (error) {
        console.error('[ResumeParserAgent] AI parsing failed, falling back to heuristic:', error.message);
        // Fall through to heuristic parsing
      }
    }

    // Fallback: Extract from filename conventions, mimeType, etc.
    return this.parseWithHeuristic(resumeMeta);
  }

  /**
   * Decode base64 content to text
   * @private
   */
  static decodeBase64Content(base64Content, mimeType) {
    try {
      // If it's a text file, decode directly
      if (mimeType?.includes('text/') || mimeType?.includes('application/json')) {
        return Buffer.from(base64Content, 'base64').toString('utf-8');
      }
      // For PDF/DOCX, we'd need proper parsing libraries
      // For now, return base64 for AI to handle
      return base64Content;
    } catch (error) {
      console.error('[ResumeParserAgent] Failed to decode base64:', error);
      return base64Content;
    }
  }

  /**
   * Parse resume using OpenAI API
   * @private
   */
  static async parseWithAI(resumeMeta) {
    const openai = getOpenAIClient();
    let resumeContent = resumeMeta.content;

    // Decode base64 if provided
    if (resumeContent && typeof resumeContent === 'string' && !resumeContent.includes('\n')) {
      // Likely base64 encoded
      resumeContent = this.decodeBase64Content(resumeContent, resumeMeta.mimeType);
    }

    const prompt = `Extract structured information from this resume. Return a JSON object with the following structure:
{
  "name": {
    "first": "first name or null",
    "last": "last name or null"
  },
  "contact": {
    "email": "email address or null",
    "phone": "phone number or null"
  },
  "location": {
    "city": "city or null",
    "country": "country or null"
  },
  "experience": [
    {
      "title": "job title",
      "company": "company name",
      "duration": "duration description",
      "description": "brief description"
    }
  ],
  "education": [
    {
      "degree": "degree name",
      "school": "school name",
      "year": "graduation year or null"
    }
  ],
  "skills": ["skill1", "skill2"]
}

Resume content:
${resumeContent}

Return ONLY valid JSON, no additional text.`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a resume parser. Extract structured information and return only valid JSON.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const extractedData = JSON.parse(response.choices[0].message.content);

    return {
      profilePatch: {
        name: extractedData.name || {},
        contact: extractedData.contact || {},
        location: extractedData.location || {},
        experience: extractedData.experience || [],
        education: extractedData.education || [],
        skills: extractedData.skills || [],
        resume: {
          fileName: resumeMeta?.fileName || null,
          mimeType: resumeMeta?.mimeType || null,
          size: resumeMeta?.size || null,
          storageKey: resumeMeta?.storageKey || null,
        },
      },
      confidence: 0.9,
      evidence: { source: 'openai_gpt4', fields: Object.keys(extractedData) },
    };
  }

  /**
   * Parse resume using filename heuristics (fallback)
   * @private
   */
  static parseWithHeuristic(resumeMeta) {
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
