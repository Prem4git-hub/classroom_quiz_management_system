import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

// One shared pool for the whole application.
export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: 10,                        // maximum simultaneous connections
  idleTimeoutMillis: 30000,       // close idle connections after 30 seconds
  connectionTimeoutMillis: 5000,  // fail after 5 seconds if the database can't be reached
});

// Prevents the whole app from crashing if an idle connection drops unexpectedly.
pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error.message);
});

// Helper used by repositories. Always pass values via "params" (parameterized queries),
// never by joining strings together. This is what prevents SQL injection.
export const query = (text, params) => pool.query(text, params);

// Used at startup to confirm the database is reachable.
export const testConnection = async () => {
  const result = await pool.query('SELECT NOW() AS now');
  return result.rows[0].now;
};