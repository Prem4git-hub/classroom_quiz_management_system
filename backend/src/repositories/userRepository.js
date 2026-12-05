import { query } from '../config/database.js';

// Columns that are safe to return. password_hash is deliberately NOT here.
const PUBLIC_COLUMNS =
  'id, first_name, last_name, email, role, is_active, created_at, updated_at';

// Converts a database row (snake_case) into a JavaScript object (camelCase).
const mapUser = (row) => {
  if (!row) return null;

  const user = {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    role: row.role,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  // Only present when the query explicitly selected it (login only).
  if (row.password_hash !== undefined) {
    user.passwordHash = row.password_hash;
  }

  return user;
};

// Used at login. Includes passwordHash.
export const findByEmail = async (email) => {
  const result = await query(
    `SELECT ${PUBLIC_COLUMNS}, password_hash FROM users WHERE email = $1`,
    [email]
  );
  return mapUser(result.rows[0]);
};

// Used to load the current user. Never includes passwordHash.
export const findById = async (id) => {
  const result = await query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`, [id]);
  return mapUser(result.rows[0]);
};

// Inserts a new user and returns it (without passwordHash).
export const create = async ({ firstName, lastName, email, passwordHash, role }) => {
  const result = await query(
    `INSERT INTO users (first_name, last_name, email, password_hash, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${PUBLIC_COLUMNS}`,
    [firstName, lastName, email, passwordHash, role]
  );
  return mapUser(result.rows[0]);
};


// All users with a given role, sorted by name. With activeOnly, deactivated users are hidden.
export const findAllByRole = async (role, { activeOnly = false } = {}) => {
  const result = await query(
    `SELECT ${PUBLIC_COLUMNS} FROM users
     WHERE role = $1 AND ($2::boolean = false OR is_active = true)
     ORDER BY LOWER(first_name), LOWER(last_name)`,
    [role, activeOnly]
  );
  return result.rows.map(mapUser);
};

// Several users at once (ids that don't exist are simply not returned).
// Callers must pass valid UUIDs only.
export const findByIds = async (ids) => {
  const result = await query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ANY($1::uuid[])`, [
    ids,
  ]);
  return result.rows.map(mapUser);
};