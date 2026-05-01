const { Pool } = require('pg');
const { newDb } = require('pg-mem');

let pool;
let isMock = false;

// If we're in development and the database is localhost (as set in .env.example), 
// we'll run pg-mem so you don't even have to install postgres locally to test!
if (process.env.NODE_ENV !== 'production' && process.env.DATABASE_URL.includes('localhost')) {
  console.log('Using pg-mem (in-memory Postgres mode) for local testing!');
  const db = newDb();
  
  // Register necessary Postgres functions normally missing from pg-mem if needed
  db.public.registerFunction({
    name: 'current_database',
    args: [],
    returns: db.public.getType('text'),
    implementation: () => 'taskflow',
  });
  db.public.registerFunction({
    name: 'version',
    args: [],
    returns: db.public.getType('text'),
    implementation: () => 'PostgreSQL 14.0 (pg-mem)',
  });

  // Intercept the pg pool interface
  const memPool = db.adapters.createPg().Pool;
  pool = new memPool();
  isMock = true;
} else {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });
}

// Override query to ignore parameterized dollar signs replacement issues if needed for pg-mem
// pg-mem handles $1, $2 naturally.

async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'member' CHECK (role IN ('admin', 'member')),
        avatar_color VARCHAR(7) DEFAULT '#6366f1',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS projects (
        id SERIAL PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        description TEXT,
        status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS team_members (
        id SERIAL PRIMARY KEY,
        project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(20) DEFAULT 'member' CHECK (role IN ('admin', 'member')),
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(project_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        title VARCHAR(300) NOT NULL,
        description TEXT,
        status VARCHAR(20) DEFAULT 'todo' CHECK (status IN ('todo', 'in-progress', 'review', 'done')),
        priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
        project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
        assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        due_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);
      CREATE INDEX IF NOT EXISTS idx_team_members_project ON team_members(project_id);
      CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);
    `);
    console.log('Database tables created/verified');
  } catch (error) {
    console.error('Database Init Error:', error);
  } finally {
    client.release();
  }
}

module.exports = { pool, initDatabase };
