const express = require('express');
const { pool } = require('../config/database');
const { auth, adminOnly, projectAccess } = require('../middleware/auth');

const router = express.Router();

// Get all projects (user's projects or all for admin)
router.get('/', auth, async (req, res) => {
  try {
    let query;
    let params;

    if (req.user.role === 'admin') {
      query = `
        SELECT p.*, u.name as creator_name
        FROM projects p
        LEFT JOIN users u ON p.created_by = u.id
        ORDER BY p.updated_at DESC
      `;
      params = [];
    } else {
      query = `
        SELECT p.*, u.name as creator_name, tm.role as member_role
        FROM projects p
        INNER JOIN team_members tm ON p.id = tm.project_id AND tm.user_id = $1
        LEFT JOIN users u ON p.created_by = u.id
        ORDER BY p.updated_at DESC
      `;
      params = [req.user.id];
    }

    const result = await pool.query(query, params);
    const projects = result.rows;

    for (let p of projects) {
       const [memRes, taskRes] = await Promise.all([
         pool.query('SELECT COUNT(*) FROM team_members WHERE project_id = $1', [p.id]),
         pool.query('SELECT COUNT(*), status FROM tasks WHERE project_id = $1 GROUP BY status', [p.id])
       ]);
       
       p.member_count = parseInt(memRes.rows[0] ? memRes.rows[0].count : 0);
       
       let totalT = 0;
       let doneT = 0;
       taskRes.rows.forEach(r => {
         const cnt = parseInt(r.count);
         totalT += cnt;
         if (r.status === 'done') doneT += cnt;
       });
       p.task_count = totalT;
       p.completed_tasks = doneT;
    }

    res.json(projects);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// Create project
router.post('/', auth, async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({ error: 'Project name is required.' });
    }

    if (name.length > 200) {
      return res.status(400).json({ error: 'Project name must be under 200 characters.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const projectResult = await client.query(
        'INSERT INTO projects (name, description, created_by) VALUES ($1, $2, $3) RETURNING *',
        [name.trim(), description || '', req.user.id]
      );

      const project = projectResult.rows[0];

      // Add creator as project admin
      await client.query(
        'INSERT INTO team_members (project_id, user_id, role) VALUES ($1, $2, $3)',
        [project.id, req.user.id, 'admin']
      );

      await client.query('COMMIT');

      res.status(201).json(project);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// Get single project with members and task stats
router.get('/:id', auth, projectAccess('member'), async (req, res) => {
  try {
    const projectResult = await pool.query(
      `SELECT p.*, u.name as creator_name
       FROM projects p
       LEFT JOIN users u ON p.created_by = u.id
       WHERE p.id = $1`,
      [req.params.id]
    );

    if (projectResult.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const membersResult = await pool.query(
      `SELECT u.id, u.name, u.email, u.avatar_color, tm.role, tm.joined_at
       FROM team_members tm
       INNER JOIN users u ON tm.user_id = u.id
       WHERE tm.project_id = $1
       ORDER BY tm.role DESC, tm.joined_at ASC`,
      [req.params.id]
    );

    const taskStatsResult = await pool.query(
      `SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'todo') as todo,
        COUNT(*) FILTER (WHERE status = 'in-progress') as in_progress,
        COUNT(*) FILTER (WHERE status = 'review') as review,
        COUNT(*) FILTER (WHERE status = 'done') as done,
        COUNT(*) FILTER (WHERE due_date < CURRENT_DATE AND status != 'done') as overdue
       FROM tasks WHERE project_id = $1`,
      [req.params.id]
    );

    const project = projectResult.rows[0];
    project.members = membersResult.rows;
    project.task_stats = taskStatsResult.rows[0];

    res.json(project);
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// Update project
router.put('/:id', auth, projectAccess('admin'), async (req, res) => {
  try {
    const { name, description, status } = req.body;
    const updates = [];
    const values = [];
    let paramCount = 1;

    if (name !== undefined) {
      if (name.trim().length === 0) return res.status(400).json({ error: 'Project name cannot be empty.' });
      updates.push(`name = $${paramCount++}`);
      values.push(name.trim());
    }
    if (description !== undefined) {
      updates.push(`description = $${paramCount++}`);
      values.push(description);
    }
    if (status !== undefined) {
      if (!['active', 'completed', 'archived'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status.' });
      }
      updates.push(`status = $${paramCount++}`);
      values.push(status);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update.' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(req.params.id);

    const result = await pool.query(
      `UPDATE projects SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// Delete project
router.delete('/:id', auth, projectAccess('admin'), async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM projects WHERE id = $1 RETURNING id', [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    res.json({ message: 'Project deleted successfully.' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// Add member to project
router.post('/:id/members', auth, projectAccess('admin'), async (req, res) => {
  try {
    const { email, role } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Member email is required.' });
    }

    const userResult = await pool.query('SELECT id, name, email, avatar_color FROM users WHERE email = $1', [email.toLowerCase()]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'No user found with that email.' });
    }

    const user = userResult.rows[0];
    const memberRole = role === 'admin' ? 'admin' : 'member';

    // Check if already a member
    const existingMember = await pool.query(
      'SELECT id FROM team_members WHERE project_id = $1 AND user_id = $2',
      [req.params.id, user.id]
    );

    if (existingMember.rows.length > 0) {
      return res.status(400).json({ error: 'User is already a member of this project.' });
    }

    await pool.query(
      'INSERT INTO team_members (project_id, user_id, role) VALUES ($1, $2, $3)',
      [req.params.id, user.id, memberRole]
    );

    res.status(201).json({ message: 'Member added successfully.', user: { ...user, role: memberRole } });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// Remove member from project
router.delete('/:id/members/:userId', auth, projectAccess('admin'), async (req, res) => {
  try {
    // Don't allow removing yourself if you're the only admin
    const adminsResult = await pool.query(
      "SELECT user_id FROM team_members WHERE project_id = $1 AND role = 'admin'",
      [req.params.id]
    );

    if (adminsResult.rows.length === 1 && adminsResult.rows[0].user_id === parseInt(req.params.userId)) {
      return res.status(400).json({ error: 'Cannot remove the only project admin.' });
    }

    const result = await pool.query(
      'DELETE FROM team_members WHERE project_id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.params.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Member not found in this project.' });
    }

    res.json({ message: 'Member removed successfully.' });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
