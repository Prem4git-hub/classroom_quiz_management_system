import { query } from '../config/database.js';

const COLUMNS = 'id, name, description, created_by, is_active, created_at, updated_at';

// Converts a database row (snake_case) into a JavaScript object (camelCase).
const mapSubject = (row) => {
  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdBy: row.created_by,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

// All subjects, sorted by name. With activeOnly, deactivated subjects are hidden.
export const findAll = async ({ activeOnly = false } = {}) => {
  const result = await query(
    `SELECT ${COLUMNS} FROM subjects
     WHERE ($1::boolean = false OR is_active = true)
     ORDER BY LOWER(name)`,
    [activeOnly]
  );
  return result.rows.map(mapSubject);
};

export const findById = async (id) => {
  const result = await query(`SELECT ${COLUMNS} FROM subjects WHERE id = $1`, [id]);
  return mapSubject(result.rows[0]);
};

// Case-insensitive lookup, matching the unique index on LOWER(name).
export const findByName = async (name) => {
  const result = await query(`SELECT ${COLUMNS} FROM subjects WHERE LOWER(name) = LOWER($1)`, [
    name,
  ]);
  return mapSubject(result.rows[0]);
};

export const create = async ({ name, description, createdBy }) => {
  const result = await query(
    `INSERT INTO subjects (name, description, created_by)
     VALUES ($1, $2, $3)
     RETURNING ${COLUMNS}`,
    [name, description ?? null, createdBy ?? null]
  );
  return mapSubject(result.rows[0]);
};

// Returns the updated subject, or null if the id doesn't exist.
export const update = async (id, { name, description, isActive }) => {
  const result = await query(
    `UPDATE subjects
     SET name = $2, description = $3, is_active = $4, updated_at = NOW()
     WHERE id = $1
     RETURNING ${COLUMNS}`,
    [id, name, description ?? null, isActive]
  );
  return mapSubject(result.rows[0]);
};

// Returns true if a subject was deleted, false if the id didn't exist.
export const remove = async (id) => {
  const result = await query('DELETE FROM subjects WHERE id = $1', [id]);
  return result.rowCount === 1;
};


// Teachers assigned to a subject, sorted by name.
export const findTeachers = async (subjectId) => {
  const result = await query(
    `SELECT u.id, u.first_name, u.last_name, u.email, u.is_active, st.assigned_at
     FROM subject_teachers st
     JOIN users u ON u.id = st.teacher_id
     WHERE st.subject_id = $1
     ORDER BY LOWER(u.first_name), LOWER(u.last_name)`,
    [subjectId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    isActive: row.is_active,
    assignedAt: row.assigned_at,
  }));
};

// Makes the subject's teacher list exactly equal to teacherIds, in ONE statement:
// teachers not in the list are removed, new ones are added, existing ones are left alone.
// If any id is invalid the whole statement fails and nothing changes.
export const setTeachers = async (subjectId, teacherIds) => {
  await query(
    `WITH removed AS (
       DELETE FROM subject_teachers
       WHERE subject_id = $1::uuid AND teacher_id <> ALL($2::uuid[])
     )
     INSERT INTO subject_teachers (subject_id, teacher_id)
     SELECT $1::uuid, UNNEST($2::uuid[])
     ON CONFLICT DO NOTHING`,
    [subjectId, teacherIds]
  );
};