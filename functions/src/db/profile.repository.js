/*
 * ProfileRepository
 * Role: Database repository for user profiles, replacing in-memory ProfileStore
 */

const { pool } = require('./connection');

class ProfileRepository {
  /**
   * Get profile by user ID
   */
  static async getByUserId(userId) {
    const result = await pool.query(
      'SELECT id, profile_data, status FROM profiles WHERE user_id = $1',
      [userId]
    );
    
    if (result.rows.length === 0) {
      return null;
    }
    
    const row = result.rows[0];
    return {
      id: row.id,
      ...row.profile_data,
      status: row.status,
    };
  }

  /**
   * Create or update profile (upsert)
   */
  static async upsert(userId, profileData, status = 'INCOMPLETE') {
    const result = await pool.query(
      `INSERT INTO profiles (user_id, profile_data, status)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id) 
       DO UPDATE SET profile_data = $2, status = $3, updated_at = CURRENT_TIMESTAMP
       RETURNING id, profile_data, status`,
      [userId, JSON.stringify(profileData), status]
    );
    
    const row = result.rows[0];
    return {
      id: row.id,
      ...row.profile_data,
      status: row.status,
    };
  }

  /**
   * Merge profile data (partial update)
   */
  static async merge(userId, patch, confidence = 0.7) {
    const existing = await this.getByUserId(userId);
    
    // Deep merge function
    function deepMerge(target, source) {
      for (const k of Object.keys(source || {})) {
        const v = source[k];
        if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) {
          target[k] = deepMerge(target[k] || {}, v);
        } else {
          target[k] = v;
        }
      }
      return target;
    }
    
    const merged = existing ? deepMerge({ ...existing }, patch) : patch;
    
    // Extract status if present, otherwise keep existing status
    const status = merged.status || (existing?.status || 'INCOMPLETE');
    delete merged.status; // Don't store status in profile_data
    delete merged.id; // Don't store id in profile_data
    
    return await this.upsert(userId, merged, status);
  }

  /**
   * Update profile status
   */
  static async setStatus(userId, status) {
    await pool.query(
      'UPDATE profiles SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2',
      [status, userId]
    );
    return status;
  }

  /**
   * Get profile status
   */
  static async getStatus(userId) {
    const result = await pool.query(
      'SELECT status FROM profiles WHERE user_id = $1',
      [userId]
    );
    
    if (result.rows.length === 0) {
      return 'INCOMPLETE';
    }
    
    return result.rows[0].status;
  }

  /**
   * Get profile ID by user ID
   */
  static async getProfileId(userId) {
    const result = await pool.query(
      'SELECT id FROM profiles WHERE user_id = $1',
      [userId]
    );
    
    return result.rows.length > 0 ? result.rows[0].id : null;
  }
}

module.exports = { ProfileRepository };

