const jwt = require('jsonwebtoken');

function auth(req, res, next) {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
  }
  next();
}

function projectAccess(requiredRole) {
  return async (req, res, next) => {
    const { pool } = require('../config/database');
    const projectId = req.params.id || req.params.projectId;
    
    // Admins have full access
    if (req.user.role === 'admin') return next();
    
    try {
      const result = await pool.query(
        'SELECT role FROM team_members WHERE project_id = $1 AND user_id = $2',
        [projectId, req.user.id]
      );
      
      if (result.rows.length === 0) {
        return res.status(403).json({ error: 'You are not a member of this project.' });
      }
      
      if (requiredRole === 'admin' && result.rows[0].role !== 'admin') {
        return res.status(403).json({ error: 'Project admin privileges required.' });
      }
      
      next();
    } catch (error) {
      res.status(500).json({ error: 'Server error checking permissions.' });
    }
  };
}

module.exports = { auth, adminOnly, projectAccess };
