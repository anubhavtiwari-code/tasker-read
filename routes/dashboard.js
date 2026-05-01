const express = require('express');
const { pool } = require('../config/database');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Get dashboard stats
router.get('/stats', auth, async (req, res) => {
  try {
    let projectFilter = '';
    let taskFilter = '';
    const params = [];

    if (req.user.role !== 'admin') {
      projectFilter = 'INNER JOIN team_members tm ON p.id = tm.project_id AND tm.user_id = $1';
      taskFilter = 'INNER JOIN team_members tm2 ON t.project_id = tm2.project_id AND tm2.user_id = $1';
      params.push(req.user.id);
    }

    const projectStatsQuery = `
      SELECT 
        COUNT(*) as total_projects,
        COUNT(*) FILTER (WHERE p.status = 'active') as active_projects,
        COUNT(*) FILTER (WHERE p.status = 'completed') as completed_projects
      FROM projects p ${projectFilter}
    `;

    const taskStatsQuery = `
      SELECT 
        COUNT(*) as total_tasks,
        COUNT(*) FILTER (WHERE t.status = 'todo') as todo_tasks,
        COUNT(*) FILTER (WHERE t.status = 'in-progress') as in_progress_tasks,
        COUNT(*) FILTER (WHERE t.status = 'review') as review_tasks,
        COUNT(*) FILTER (WHERE t.status = 'done') as done_tasks,
        COUNT(*) FILTER (WHERE t.due_date < CURRENT_DATE AND t.status != 'done') as overdue_tasks
      FROM tasks t ${taskFilter}
    `;

    const myTasksQuery = `
      SELECT 
        COUNT(*) as my_total,
        COUNT(*) FILTER (WHERE t.status != 'done') as my_pending,
        COUNT(*) FILTER (WHERE t.due_date < CURRENT_DATE AND t.status != 'done') as my_overdue
      FROM tasks t
      WHERE t.assigned_to = $${params.length + 1}
    `;

    const [projectStats, taskStats, myTasks] = await Promise.all([
      pool.query(projectStatsQuery, params),
      pool.query(taskStatsQuery, params),
      pool.query(myTasksQuery, [...params.slice(0, params.length), req.user.id])
    ]);

    res.json({
      projects: projectStats.rows[0],
      tasks: taskStats.rows[0],
      my_tasks: myTasks.rows[0]
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// Get recent tasks
router.get('/recent-tasks', auth, async (req, res) => {
  try {
    let query;
    let params;

    if (req.user.role === 'admin') {
      query = `
        SELECT t.*, p.name as project_name,
          u1.name as assigned_to_name, u1.avatar_color as assigned_to_color
        FROM tasks t
        INNER JOIN projects p ON t.project_id = p.id
        LEFT JOIN users u1 ON t.assigned_to = u1.id
        ORDER BY t.updated_at DESC
        LIMIT 10
      `;
      params = [];
    } else {
      query = `
        SELECT t.*, p.name as project_name,
          u1.name as assigned_to_name, u1.avatar_color as assigned_to_color
        FROM tasks t
        INNER JOIN projects p ON t.project_id = p.id
        INNER JOIN team_members tm ON t.project_id = tm.project_id AND tm.user_id = $1
        LEFT JOIN users u1 ON t.assigned_to = u1.id
        ORDER BY t.updated_at DESC
        LIMIT 10
      `;
      params = [req.user.id];
    }

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Recent tasks error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// Get overdue tasks
router.get('/overdue', auth, async (req, res) => {
  try {
    let query;
    let params;

    if (req.user.role === 'admin') {
      query = `
        SELECT t.*, p.name as project_name,
          u1.name as assigned_to_name, u1.avatar_color as assigned_to_color
        FROM tasks t
        INNER JOIN projects p ON t.project_id = p.id
        LEFT JOIN users u1 ON t.assigned_to = u1.id
        WHERE t.due_date < CURRENT_DATE AND t.status != 'done'
        ORDER BY t.due_date ASC
        LIMIT 20
      `;
      params = [];
    } else {
      query = `
        SELECT t.*, p.name as project_name,
          u1.name as assigned_to_name, u1.avatar_color as assigned_to_color
        FROM tasks t
        INNER JOIN projects p ON t.project_id = p.id
        INNER JOIN team_members tm ON t.project_id = tm.project_id AND tm.user_id = $1
        LEFT JOIN users u1 ON t.assigned_to = u1.id
        WHERE t.due_date < CURRENT_DATE AND t.status != 'done'
        ORDER BY t.due_date ASC
        LIMIT 20
      `;
      params = [req.user.id];
    }

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Overdue tasks error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
