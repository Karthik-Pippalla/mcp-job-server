/*
 * UserRepository
 * Role: Database repository for user authentication and management
 */

const { pool } = require('./connection');
const bcrypt = require('bcrypt');

class UserRepository {
  /**
   * Create a new user
   */
  static async create(email, password = null) {
    let passwordHash = null;
    if (password) {
      passwordHash = await bcrypt.hash(password, 10);
    }
    
    const result = await pool.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, created_at`,
      [email, passwordHash]
    );
    
    return result.rows[0];
  }

  /**
   * Get user by email
   */
  static async getByEmail(email) {
    const result = await pool.query(
      'SELECT id, email, password_hash, created_at FROM users WHERE email = $1',
      [email]
    );
    
    return result.rows.length > 0 ? result.rows[0] : null;
  }

  /**
   * Get user by ID
   */
  static async getById(userId) {
    const result = await pool.query(
      'SELECT id, email, created_at FROM users WHERE id = $1',
      [userId]
    );
    
    return result.rows.length > 0 ? result.rows[0] : null;
  }

  /**
   * Verify password
   */
  static async verifyPassword(email, password) {
    const user = await this.getByEmail(email);
    if (!user || !user.password_hash) {
      return null;
    }
    
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return null;
    }
    
    return {
      id: user.id,
      email: user.email,
    };
  }

  /**
   * Create or get user (for OAuth/external auth)
   */
  static async createOrGet(email) {
    let user = await this.getByEmail(email);
    if (!user) {
      user = await this.create(email, null); // No password for OAuth
    }
    return user;
  }
}

module.exports = { UserRepository };

