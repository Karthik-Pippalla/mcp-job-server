/*
 * ApplicationRepository
 * Role: Database repository for applications and plans, replacing in-memory ApplicationStore
 */

const { pool } = require('./connection');

class ApplicationRepository {
  /**
   * Create a new application
   */
  static async createApplication(userId, pageData = {}) {
    const result = await pool.query(
      `INSERT INTO applications (user_id, page_url, page_title, status)
       VALUES ($1, $2, $3, 'draft')
       RETURNING id, user_id, page_url, page_title, status, created_at`,
      [userId, pageData.url || null, pageData.title || null]
    );
    
    return result.rows[0];
  }

  /**
   * Save application plan
   */
  static async savePlan(userId, applicationId, plan) {
    const planData = {
      page: plan.page,
      forms: plan.forms,
      actions: plan.actions,
    };
    
    const result = await pool.query(
      `INSERT INTO application_plans (application_id, plan_data)
       VALUES ($1, $2)
       RETURNING id, application_id, plan_data, created_at`,
      [applicationId, JSON.stringify(planData)]
    );
    
    const row = result.rows[0];
    return {
      planId: row.id,
      ...JSON.parse(row.plan_data),
    };
  }

  /**
   * Get plan by ID (with user validation)
   */
  static async getPlan(planId, userId) {
    const result = await pool.query(
      `SELECT ap.id, ap.plan_data, ap.application_id, a.user_id
       FROM application_plans ap
       JOIN applications a ON ap.application_id = a.id
       WHERE ap.id = $1 AND a.user_id = $2`,
      [planId, userId]
    );
    
    if (result.rows.length === 0) {
      return null;
    }
    
    const row = result.rows[0];
    return {
      planId: row.id,
      applicationId: row.application_id,
      ...JSON.parse(row.plan_data),
    };
  }

  /**
   * Update plan
   */
  static async updatePlan(planId, userId, updated) {
    // First verify the plan belongs to the user
    const existing = await this.getPlan(planId, userId);
    if (!existing) {
      return false;
    }
    
    const planData = {
      page: updated.page !== undefined ? updated.page : existing.page,
      forms: updated.forms !== undefined ? updated.forms : existing.forms,
      actions: updated.actions !== undefined ? updated.actions : existing.actions,
    };
    
    await pool.query(
      'UPDATE application_plans SET plan_data = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [JSON.stringify(planData), planId]
    );
    
    return true;
  }

  /**
   * Create application and save plan in one transaction
   */
  static async createApplicationWithPlan(userId, pageData, forms, actions) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Create application
      const appResult = await client.query(
        `INSERT INTO applications (user_id, page_url, page_title, status)
         VALUES ($1, $2, $3, 'draft')
         RETURNING id`,
        [userId, pageData.url || null, pageData.title || null]
      );
      
      const applicationId = appResult.rows[0].id;
      
      // Create plan
      const planData = {
        page: pageData,
        forms: forms,
        actions: actions,
      };
      
      const planResult = await client.query(
        `INSERT INTO application_plans (application_id, plan_data)
         VALUES ($1, $2)
         RETURNING id, plan_data`,
        [applicationId, JSON.stringify(planData)]
      );
      
      await client.query('COMMIT');
      
      const planRow = planResult.rows[0];
      return {
        planId: planRow.id,
        applicationId: applicationId,
        ...JSON.parse(planRow.plan_data),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Get all applications for a user
   */
  static async getApplicationsByUserId(userId, limit = 50) {
    const result = await pool.query(
      `SELECT id, page_url, page_title, status, created_at, updated_at
       FROM applications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [userId, limit]
    );
    
    return result.rows;
  }
}

module.exports = { ApplicationRepository };

