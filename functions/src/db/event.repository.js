/*
 * EventRepository
 * Role: Database repository for events, replacing in-memory EventLog
 */

const { pool } = require('./connection');

class EventRepository {
  /**
   * Add event (append-only)
   */
  static async add(event) {
    const { user_id, application_id, type, timestamp, payload, embedding } = event;
    
    const result = await pool.query(
      `INSERT INTO events (user_id, application_id, event_type, timestamp, payload, embedding)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        user_id || null,
        application_id || null,
        type,
        timestamp || Date.now(),
        payload ? JSON.stringify(payload) : null,
        embedding || null,
      ]
    );
    
    return result.rows[0].id;
  }

  /**
   * Get events by user ID
   */
  static async getByUserId(userId, limit = 100) {
    const result = await pool.query(
      `SELECT id, user_id, application_id, event_type, timestamp, payload, created_at
       FROM events
       WHERE user_id = $1
       ORDER BY timestamp DESC
       LIMIT $2`,
      [userId, limit]
    );
    
    return result.rows.map(row => ({
      type: row.event_type,
      ts: parseInt(row.timestamp),
      payload: row.payload ? JSON.parse(row.payload) : null,
      id: row.id,
      userId: row.user_id,
      applicationId: row.application_id,
    }));
  }

  /**
   * Get events by application ID
   */
  static async getByApplicationId(applicationId, limit = 100) {
    const result = await pool.query(
      `SELECT id, user_id, application_id, event_type, timestamp, payload, created_at
       FROM events
       WHERE application_id = $1
       ORDER BY timestamp DESC
       LIMIT $2`,
      [applicationId, limit]
    );
    
    return result.rows.map(row => ({
      type: row.event_type,
      ts: parseInt(row.timestamp),
      payload: row.payload ? JSON.parse(row.payload) : null,
      id: row.id,
      userId: row.user_id,
      applicationId: row.application_id,
    }));
  }

  /**
   * Get events by type
   */
  static async getByType(eventType, userId = null, limit = 100) {
    let query = 'SELECT * FROM events WHERE event_type = $1';
    const params = [eventType];
    
    if (userId) {
      query += ' AND user_id = $2';
      params.push(userId);
    }
    
    query += ' ORDER BY timestamp DESC LIMIT $' + (params.length + 1);
    params.push(limit);
    
    const result = await pool.query(query, params);
    
    return result.rows.map(row => ({
      type: row.event_type,
      ts: parseInt(row.timestamp),
      payload: row.payload ? JSON.parse(row.payload) : null,
      id: row.id,
      userId: row.user_id,
      applicationId: row.application_id,
    }));
  }

  /**
   * Get events in time range
   */
  static async getByTimeRange(startTime, endTime, userId = null) {
    let query = 'SELECT * FROM events WHERE timestamp >= $1 AND timestamp <= $2';
    const params = [startTime, endTime];
    
    if (userId) {
      query += ' AND user_id = $3';
      params.push(userId);
    }
    
    query += ' ORDER BY timestamp DESC';
    
    const result = await pool.query(query, params);
    
    return result.rows.map(row => ({
      type: row.event_type,
      ts: parseInt(row.timestamp),
      payload: row.payload ? JSON.parse(row.payload) : null,
      id: row.id,
      userId: row.user_id,
      applicationId: row.application_id,
    }));
  }
}

module.exports = { EventRepository };

