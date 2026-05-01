const express = require('express');
const { pool } = require('../config/database');
const { auth, projectAccess } = require('../middleware/auth');

const router = express.Router();

// Get tasks for a project
router.get('/project/:projectId', auth, async (req, res) => {
  try {
    const { status, priority, assigned_to } = req.query;
    let query = `
      SELECT t.*, 
        u1.name as assigned_to_name, u1.avatar_color as assigned_to_color,
        u2.name as created_by_name
      FROM tasks t
      LEFT JOIN users u1 ON t.assigned_to = u1.id
      LEFT JOIN users u2 ON t.created_by = u2.id
      WHERE t.project_id = $1
    `;
    const params = [req.params.projectId];
    let paramIdx = 2;

    if (status) {
      query += ` AND t.status = $${paramIdx++}`;
      params.push(status);
    }
    if (priority) {
      query += ` AND t.priority = $${paramIdx++}`;
      params.push(priority);
    }
    if (assigned_to) {
      query += ` AND t.assigned_to = $${paramIdx++}`;
      params.push(assigned_to);
    }

    query += ` ORDER BY 
      CASE t.priority 
        WHEN 'critical' THEN 1 
        WHEN 'high' THEN 2 
        WHEN 'medium' THEN 3 
        WHEN 'low' THEN 4 
      END,
      t.due_date ASC NULLS LAST,
      t.created_at DESC`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// Create task
router.post('/project/:projectId', auth, async (req, res) => {
  try {
    const { title, description, status, priority, assigned_to, due_date } = req.body;

    if (!title || title.trim().length === 0) {
      return res.status(400).json({ error: 'Task title is required.' });
    }

    if (title.length > 300) {
      return res.status(400).json({ error: 'Task title must be under 300 characters.' });
    }

    const validStatuses = ['todo', 'in-progress', 'review', 'done'];
    const validPriorities = ['low', 'medium', 'high', 'critical'];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }

    if (priority && !validPriorities.includes(priority)) {
      return res.status(400).json({ error: 'Invalid priority.' });
    }

    // Verify assigned user is part of the project
    if (assigned_to) {
      const memberCheck = await pool.query(
        'SELECT id FROM team_members WHERE project_id = $1 AND user_id = $2',
        [req.params.projectId, assigned_to]
      );
      
      // Also check if the assigner is an admin (they can assign to anyone including themselves)
      if (memberCheck.rows.length === 0 && req.user.role !== 'admin') {
        return res.status(400).json({ error: 'Assigned user is not a member of this project.' });
      }
    }

    const result = await pool.query(
      `INSERT INTO tasks (title, description, status, priority, project_id, assigned_to, created_by, due_date) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        title.trim(),
        description || '',
        status || 'todo',
        priority || 'medium',
        req.params.projectId,
        assigned_to || null,
        req.user.id,
        due_date || null
      ]
    );

    // Fetch the full task with user names
    const fullTask = await pool.query(
      `SELECT t.*, 
        u1.name as assigned_to_name, u1.avatar_color as assigned_to_color,
        u2.name as created_by_name
       FROM tasks t
       LEFT JOIN users u1 ON t.assigned_to = u1.id
       LEFT JOIN users u2 ON t.created_by = u2.id
       WHERE t.id = $1`,
      [result.rows[0].id]
    );

    // Update project's updated_at
    await pool.query('UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = $1', [req.params.projectId]);

    res.status(201).json(fullTask.rows[0]);
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// Update task
router.put('/:id', auth, async (req, res) => {
  try {
    const { title, description, status, priority, assigned_to, due_date } = req.body;

    // Get current task to check permissions
    const taskResult = await pool.query('SELECT * FROM tasks WHERE id = $1', [req.params.id]);

    if (taskResult.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const task = taskResult.rows[0];

    // Members can only update tasks assigned to them or tasks they created
    if (req.user.role !== 'admin') {
      const isMember = await pool.query(
        'SELECT role FROM team_members WHERE project_id = $1 AND user_id = $2',
        [task.project_id, req.user.id]
      );

      if (isMember.rows.length === 0) {
        return res.status(403).json({ error: 'You do not have access to this task.' });
      }
    }

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (title !== undefined) {
      if (title.trim().length === 0) return res.status(400).json({ error: 'Task title cannot be empty.' });
      updates.push(`title = $${paramCount++}`);
      values.push(title.trim());
    }
    if (description !== undefined) {
      updates.push(`description = $${paramCount++}`);
      values.push(description);
    }
    if (status !== undefined) {
      if (!['todo', 'in-progress', 'review', 'done'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status.' });
      }
      updates.push(`status = $${paramCount++}`);
      values.push(status);
    }
    if (priority !== undefined) {
      if (!['low', 'medium', 'high', 'critical'].includes(priority)) {
        return res.status(400).json({ error: 'Invalid priority.' });
      }
      updates.push(`priority = $${paramCount++}`);
      values.push(priority);
    }
    if (assigned_to !== undefined) {
      updates.push(`assigned_to = $${paramCount++}`);
      values.push(assigned_to || null);
    }
    if (due_date !== undefined) {
      updates.push(`due_date = $${paramCount++}`);
      values.push(due_date || null);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update.' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(req.params.id);

    await pool.query(
      `UPDATE tasks SET ${updates.join(', ')} WHERE id = $${paramCount}`,
      values
    );

    // Fetch updated task
    const updatedTask = await pool.query(
      `SELECT t.*, 
        u1.name as assigned_to_name, u1.avatar_color as assigned_to_color,
        u2.name as created_by_name
       FROM tasks t
       LEFT JOIN users u1 ON t.assigned_to = u1.id
       LEFT JOIN users u2 ON t.created_by = u2.id
       WHERE t.id = $1`,
      [req.params.id]
    );

    // Update project's updated_at
    await pool.query('UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = $1', [task.project_id]);

    res.json(updatedTask.rows[0]);
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// Delete task
router.delete('/:id', auth, async (req, res) => {
  try {
    const taskResult = await pool.query('SELECT * FROM tasks WHERE id = $1', [req.params.id]);

    if (taskResult.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const task = taskResult.rows[0];

    // Only admin or task creator can delete
    if (req.user.role !== 'admin' && task.created_by !== req.user.id) {
      const memberRole = await pool.query(
        "SELECT role FROM team_members WHERE project_id = $1 AND user_id = $2 AND role = 'admin'",
        [task.project_id, req.user.id]
      );
      if (memberRole.rows.length === 0) {
        return res.status(403).json({ error: 'Only admins or task creators can delete tasks.' });
      }
    }

    await pool.query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
    res.json({ message: 'Task deleted successfully.' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
