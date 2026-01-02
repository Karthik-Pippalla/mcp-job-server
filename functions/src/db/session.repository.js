/*
 * SessionRepository
 * Role: Database repository for user sessions
 */

const { pool } = require('./connection');
const crypto = require('crypto');

class SessionRepository {
  /**
   * Create a new session
   */
  static async create(userId, expiresInHours = 24) {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + expiresInHours);
    
    await pool.query(
      `INSERT INTO sessions (user_id, token, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, token, expiresAt]
    );
    
    return { token, expiresAt };
  }

  /**
   * Get session by token
   */
  static async getByToken(token) {
    const result = await pool.query(
      `SELECT s.id, s.user_id, s.expires_at, u.email
       FROM sessions s
       JOIN users u ON s.user_id = u.id
       WHERE s.token = $1 AND s.expires_at > CURRENT_TIMESTAMP`,
      [token]
    );
    
    return result.rows.length > 0 ? result.rows[0] : null;
  }

  /**
   * Delete session by token
   */
  static async deleteByToken(token) {
    await pool.query(
      'DELETE FROM sessions WHERE token = $1',
      [token]
    );
  }

  /**
   * Delete all sessions for a user
   */
  static async deleteByUserId(userId) {
    await pool.query(
      'DELETE FROM sessions WHERE user_id = $1',
      [userId]
    );
  }

  /**
   * Refresh session token (extend expiration)
   */
  static async refreshToken(token, expiresInHours = 24) {
    const session = await this.getByToken(token);
    if (!session) {
      return null;
    }
    
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + expiresInHours);
    
    await pool.query(
      `UPDATE sessions SET expires_at = $1 WHERE token = $2`,
      [expiresAt, token]
    );
    
    return { token, expiresAt };
  }

  /**
   * Clean up expired sessions
   */
  static async cleanupExpired() {
    await pool.query(
      'DELETE FROM sessions WHERE expires_at <= CURRENT_TIMESTAMP'
    );
  }
}

module.exports = { SessionRepository };

