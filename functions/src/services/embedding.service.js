/*
 * Embedding Service
 * Role: Generate vector embeddings using OpenAI API
 */

const { OpenAI } = require('openai');

// Lazy initialization of OpenAI client (only when needed and API key is available)
let openaiClient = null;

function getOpenAIClient() {
  if (!openaiClient && process.env.OPENAI_API_KEY) {
    try {
      openaiClient = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
    } catch (err) {
      console.error('[EmbeddingService] Failed to initialize OpenAI client:', err.message);
      return null;
    }
  }
  return openaiClient;
}

class EmbeddingService {
  /**
   * Generate embedding for text using OpenAI
   * @param {string} text - Text to embed
   * @param {string} model - Model to use (default: text-embedding-3-small)
   * @returns {Promise<number[]>} - Embedding vector (1536 dimensions for text-embedding-3-small)
   */
  static async generateEmbedding(text, model = 'text-embedding-3-small') {
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      throw new Error('Text is required for embedding generation');
    }

    if (!process.env.OPENAI_API_KEY) {
      console.warn('[EmbeddingService] OPENAI_API_KEY not set, cannot generate embeddings');
      return null;
    }

    const openai = getOpenAIClient();
    if (!openai) {
      console.warn('[EmbeddingService] OpenAI client not available, cannot generate embeddings');
      return null;
    }

    try {
      const response = await openai.embeddings.create({
        model: model,
        input: text.trim(),
      });

      return response.data[0].embedding;
    } catch (err) {
      console.error('[EmbeddingService] Error generating embedding:', err);
      throw err;
    }
  }

  /**
   * Generate embedding for resume content
   * Combines key resume fields into a single text for embedding
   */
  static async generateResumeEmbedding(resumeData) {
    const textParts = [];
    
    if (resumeData.name) {
      textParts.push(`Name: ${resumeData.name}`);
    }
    if (resumeData.email) {
      textParts.push(`Email: ${resumeData.email}`);
    }
    if (resumeData.summary || resumeData.objective) {
      textParts.push(resumeData.summary || resumeData.objective);
    }
    if (resumeData.experience && Array.isArray(resumeData.experience)) {
      resumeData.experience.forEach(exp => {
        if (exp.title) textParts.push(`Experience: ${exp.title}`);
        if (exp.company) textParts.push(`Company: ${exp.company}`);
        if (exp.description) textParts.push(exp.description);
      });
    }
    if (resumeData.education && Array.isArray(resumeData.education)) {
      resumeData.education.forEach(edu => {
        if (edu.degree) textParts.push(`Education: ${edu.degree}`);
        if (edu.school) textParts.push(`School: ${edu.school}`);
      });
    }
    if (resumeData.skills && Array.isArray(resumeData.skills)) {
      textParts.push(`Skills: ${resumeData.skills.join(', ')}`);
    }

    const combinedText = textParts.join('\n');
    return await this.generateEmbedding(combinedText);
  }

  /**
   * Generate embedding for profile data
   */
  static async generateProfileEmbedding(profile) {
    const textParts = [];
    
    if (profile.name) {
      const name = typeof profile.name === 'object' 
        ? `${profile.name.first || ''} ${profile.name.last || ''}`.trim()
        : profile.name;
      if (name) textParts.push(`Name: ${name}`);
    }
    if (profile.contact) {
      if (profile.contact.email) textParts.push(`Email: ${profile.contact.email}`);
      if (profile.contact.phone) textParts.push(`Phone: ${profile.contact.phone}`);
    }
    if (profile.experience && Array.isArray(profile.experience)) {
      profile.experience.forEach(exp => {
        if (exp.title) textParts.push(`Experience: ${exp.title}`);
        if (exp.company) textParts.push(`Company: ${exp.company}`);
      });
    }
    if (profile.education && Array.isArray(profile.education)) {
      profile.education.forEach(edu => {
        if (edu.degree) textParts.push(`Education: ${edu.degree}`);
        if (edu.school) textParts.push(`School: ${edu.school}`);
      });
    }

    const combinedText = textParts.join('\n');
    return await this.generateEmbedding(combinedText);
  }

  /**
   * Generate embedding for event payload
   */
  static async generateEventEmbedding(eventType, payload) {
    const textParts = [eventType];
    
    if (payload) {
      if (typeof payload === 'string') {
        textParts.push(payload);
      } else if (typeof payload === 'object') {
        textParts.push(JSON.stringify(payload));
      }
    }

    const combinedText = textParts.join(' ');
    return await this.generateEmbedding(combinedText);
  }
}

module.exports = { EmbeddingService };

