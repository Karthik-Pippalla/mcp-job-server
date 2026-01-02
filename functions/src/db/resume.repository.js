/*
 * ResumeRepository
 * Role: Database repository for resumes with vector search support
 */

const { pool } = require('./connection');
const { EmbeddingService } = require('../services/embedding.service');

class ResumeRepository {
  /**
   * Create a new resume
   */
  static async create(profileId, resumeMeta, resumeData = null) {
    let embedding = null;
    
    // Generate embedding if resume data is provided and OpenAI is available
    if (resumeData && process.env.OPENAI_API_KEY) {
      try {
        embedding = await EmbeddingService.generateResumeEmbedding(resumeData);
      } catch (err) {
        console.warn('[ResumeRepository] Failed to generate embedding:', err.message);
      }
    }
    
    // Convert embedding array to PostgreSQL vector format string
    // pgvector expects format: '[1,2,3]' as a string
    const embeddingVector = embedding ? `[${embedding.join(',')}]` : null;
    
    const result = await pool.query(
      `INSERT INTO resumes (profile_id, file_name, file_size, mime_type, storage_key, resume_data, embedding)
       VALUES ($1, $2, $3, $4, $5, $6, $7::vector)
       RETURNING id, profile_id, file_name, file_size, mime_type, storage_key, resume_data, created_at`,
      [
        profileId,
        resumeMeta.fileName || resumeMeta.file_name,
        resumeMeta.size || resumeMeta.file_size,
        resumeMeta.mimeType || resumeMeta.mime_type,
        resumeMeta.storageKey || resumeMeta.storage_key,
        resumeData ? JSON.stringify(resumeData) : null,
        embeddingVector,
      ]
    );
    
    return result.rows[0];
  }

  /**
   * Get resume by ID
   */
  static async getById(resumeId) {
    const result = await pool.query(
      'SELECT id, profile_id, file_name, file_size, mime_type, storage_key, resume_data, created_at FROM resumes WHERE id = $1',
      [resumeId]
    );
    
    if (result.rows.length === 0) {
      return null;
    }
    
    const row = result.rows[0];
    return {
      ...row,
      resume_data: row.resume_data ? JSON.parse(row.resume_data) : null,
    };
  }

  /**
   * Get all resumes for a profile
   */
  static async getByProfileId(profileId) {
    const result = await pool.query(
      'SELECT id, profile_id, file_name, file_size, mime_type, storage_key, resume_data, created_at FROM resumes WHERE profile_id = $1 ORDER BY created_at DESC',
      [profileId]
    );
    
    return result.rows.map(row => ({
      ...row,
      resume_data: row.resume_data ? JSON.parse(row.resume_data) : null,
    }));
  }

  /**
   * Update resume embedding (useful when resume data is updated)
   */
  static async updateEmbedding(resumeId, resumeData) {
    let embedding = null;
    
    if (resumeData && process.env.OPENAI_API_KEY) {
      try {
        embedding = await EmbeddingService.generateResumeEmbedding(resumeData);
      } catch (err) {
        console.warn('[ResumeRepository] Failed to generate embedding:', err.message);
      }
    }
    
    // Convert embedding array to PostgreSQL vector format string
    const embeddingVector = embedding ? `[${embedding.join(',')}]` : null;
    
    await pool.query(
      'UPDATE resumes SET embedding = $1::vector WHERE id = $2',
      [embeddingVector, resumeId]
    );
    
    return embedding !== null;
  }

  /**
   * Find similar resumes using vector similarity search
   * @param {number[]} queryEmbedding - Query embedding vector
   * @param {number} limit - Maximum number of results
   * @param {number} threshold - Similarity threshold (0-1, higher = more similar)
   * @param {string} excludeProfileId - Optional profile ID to exclude from results
   */
  static async findSimilar(queryEmbedding, limit = 10, threshold = 0.7, excludeProfileId = null) {
    if (!queryEmbedding || !Array.isArray(queryEmbedding)) {
      throw new Error('Query embedding is required');
    }
    
    const embeddingVector = `[${queryEmbedding.join(',')}]`;
    
    let query = `
      SELECT 
        r.id,
        r.profile_id,
        r.file_name,
        r.resume_data,
        1 - (r.embedding <=> $1::vector) as similarity
      FROM resumes r
      WHERE r.embedding IS NOT NULL
        AND (1 - (r.embedding <=> $1::vector)) >= $2
    `;
    
    const params = [embeddingVector, threshold];
    
    if (excludeProfileId) {
      query += ` AND r.profile_id != $${params.length + 1}`;
      params.push(excludeProfileId);
    }
    
    query += ` ORDER BY r.embedding <=> $1::vector LIMIT $${params.length + 1}`;
    params.push(limit);
    
    const result = await pool.query(query, params);
    
    return result.rows.map(row => ({
      id: row.id,
      profile_id: row.profile_id,
      file_name: row.file_name,
      resume_data: row.resume_data ? JSON.parse(row.resume_data) : null,
      similarity: parseFloat(row.similarity),
    }));
  }

  /**
   * Find similar resumes by resume ID
   */
  static async findSimilarById(resumeId, limit = 10, threshold = 0.7) {
    // First get the resume and its embedding
    const resume = await pool.query(
      'SELECT profile_id, embedding FROM resumes WHERE id = $1 AND embedding IS NOT NULL',
      [resumeId]
    );
    
    if (resume.rows.length === 0) {
      return [];
    }
    
    const profileId = resume.rows[0].profile_id;
    const embeddingResult = await pool.query(
      'SELECT embedding::text FROM resumes WHERE id = $1',
      [resumeId]
    );
    
    if (embeddingResult.rows.length === 0) {
      return [];
    }
    
    // Parse embedding from PostgreSQL vector format (can be in format '[1,2,3]' or '{1,2,3}')
    const embeddingStr = embeddingResult.rows[0].embedding;
    const embeddingText = embeddingStr.replace(/[\[\]{}]/g, '');
    const embedding = embeddingText.split(',').map(v => parseFloat(v.trim()));
    
    // Find similar resumes (excluding the query resume itself)
    return await this.findSimilar(embedding, limit, threshold, profileId);
  }

  /**
   * Delete resume
   */
  static async delete(resumeId) {
    await pool.query('DELETE FROM resumes WHERE id = $1', [resumeId]);
  }
}

module.exports = { ResumeRepository };

