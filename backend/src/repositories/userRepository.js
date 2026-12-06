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


// ---- Phase 2: user management ----

// Makes user-typed text safe inside a LIKE pattern: % and _ become plain characters.
const escapeLike = (text) => text.replace(/[\\%_]/g, '\\$&');

// Shared filter. $1 = role, $2 = active flag (null = any), $3 = search pattern (null = none).
const FILTER = `role = $1
  AND ($2::boolean IS NULL OR is_active = $2)
  AND (
    $3::text IS NULL
    OR first_name ILIKE $3 ESCAPE '\\'
    OR last_name ILIKE $3 ESCAPE '\\'
    OR email ILIKE $3 ESCAPE '\\'
    OR (first_name || ' ' || last_name) ILIKE $3 ESCAPE '\\'
  )`;

const toFilterParams = ({ role, search, isActive }) => [
  role,
  isActive === undefined || isActive === null ? null : isActive,
  search ? `%${escapeLike(search)}%` : null,
];

// One page of users, sorted by name. Pass the same filters to countMany for the total.
export const findMany = async ({ role, search, isActive, limit, offset = 0 }) => {
  const result = await query(
    `SELECT ${PUBLIC_COLUMNS} FROM users
     WHERE ${FILTER}
     ORDER BY LOWER(first_name), LOWER(last_name), id
     LIMIT $4 OFFSET $5`,
    [...toFilterParams({ role, search, isActive }), limit, offset]
  );
  return result.rows.map(mapUser);
};

export const countMany = async (filters) => {
  const result = await query(
    `SELECT COUNT(*)::int AS total FROM users WHERE ${FILTER}`,
    toFilterParams(filters)
  );
  return result.rows[0].total;
};

// Returns the updated user, or null if the id doesn't exist.
export const update = async (id, { firstName, lastName, email }) => {
  const result = await query(
    `UPDATE users
     SET first_name = $2, last_name = $3, email = $4, updated_at = NOW()
     WHERE id = $1
     RETURNING ${PUBLIC_COLUMNS}`,
    [id, firstName, lastName, email]
  );
  return mapUser(result.rows[0]);
};

export const setActive = async (id, isActive) => {
  const result = await query(
    `UPDATE users SET is_active = $2, updated_at = NOW()
     WHERE id = $1
     RETURNING ${PUBLIC_COLUMNS}`,
    [id, isActive]
  );
  return mapUser(result.rows[0]);
};

// Returns true if a user was deleted, false if the id didn't exist.
// Throws code 23503 when other records still point at this user.
export const remove = async (id) => {
  const result = await query('DELETE FROM users WHERE id = $1', [id]);
  return result.rowCount === 1;
};


// ---- Phase 2: sessions and passwords ----

// What the authenticate middleware needs on every request. Deliberately NOT part of the public user.
export const findAuthStateById = async (id) => {
  const result = await query(
    'SELECT id, email, role, is_active, password_changed_at FROM users WHERE id = $1',
    [id]
  );
  const row = result.rows[0];
  if (!row) return null;

  return {
    id: row.id,
    email: row.email,
    role: row.role,
    isActive: row.is_active,
    passwordChangedAt: row.password_changed_at,
  };
};

// Used to verify the current password when someone changes it. Returns null if the user doesn't exist.
export const findPasswordHashById = async (id) => {
  const result = await query('SELECT password_hash FROM users WHERE id = $1', [id]);
  return result.rows[0]?.password_hash ?? null;
};

// Stores a new hash and marks every older session as invalid.
// Returns the moment of the change, or null if the user doesn't exist.
export const updatePassword = async (id, passwordHash) => {
  const result = await query(
    `UPDATE users
     SET password_hash = $2, password_changed_at = NOW(), updated_at = NOW()
     WHERE id = $1
     RETURNING password_changed_at`,
    [id, passwordHash]
  );
  return result.rows[0]?.password_changed_at ?? null;
};