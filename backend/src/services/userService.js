import * as userRepository from '../repositories/userRepository.js';
import { hashPassword } from '../utils/passwordHelper.js';
import { AppError } from '../utils/AppError.js';
import { ASSIGNABLE_ROLES } from '../validators/userValidator.js';
import { isUuid } from '../utils/isUuid.js';

// Used by admins to create teacher/student accounts.
export const createUser = async ({ firstName, lastName, email, password, role }) => {
  if (!ASSIGNABLE_ROLES.includes(role)) {
    throw new AppError('Role must be either teacher or student.', 422);
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  const existingUser = await userRepository.findByEmail(normalizedEmail);
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await hashPassword(password);

  try {
    return await userRepository.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: normalizedEmail,
      passwordHash,
      role,
    });
  } catch (error) {
    if (error.code === '23505') {
      throw new AppError('An account with this email already exists.', 409);
    }
    throw error;
  }
};


// Minimal list used to pick teachers. Search and paging come with the User Management phase.
export const listUsers = async ({ role, activeOnly }) => {
  return userRepository.findAllByRole(role, { activeOnly });
};


// ---- Phase 2: user management ----

const MANAGED_ROLES = ['teacher', 'student'];
const MAX_UNPAGED_RESULTS = 500;
const DEFAULT_PAGE_SIZE = 10;

const notFound = () => new AppError('User not found.', 404);
const emailTaken = () => new AppError('An account with this email already exists.', 409);
const normalizeEmail = (email) => String(email).trim().toLowerCase();

// Without page/limit: everything that matches (up to 500), no pagination info.
// With page and/or limit: one page, plus totals.
export const searchUsers = async ({ role, search, isActive, page, limit }) => {
  const filters = { role, search: search?.trim() || undefined, isActive };

  if (page === undefined && limit === undefined) {
    const users = await userRepository.findMany({ ...filters, limit: MAX_UNPAGED_RESULTS });
    return { users };
  }

  const currentPage = page ?? 1;
  const pageSize = limit ?? DEFAULT_PAGE_SIZE;

  const [users, total] = await Promise.all([
    userRepository.findMany({
      ...filters,
      limit: pageSize,
      offset: (currentPage - 1) * pageSize,
    }),
    userRepository.countMany(filters),
  ]);

  return {
    users,
    pagination: {
      page: currentPage,
      limit: pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
};

// Any user (including admins) may be viewed.
export const getUser = async (id) => {
  if (!isUuid(id)) throw notFound();

  const user = await userRepository.findById(id);
  if (!user) throw notFound();

  return user;
};

// Only teacher and student accounts may be changed through the API.
const loadManageableUser = async (id) => {
  const user = await getUser(id);

  if (!MANAGED_ROLES.includes(user.role)) {
    throw new AppError('Admin accounts cannot be changed here.', 403);
  }

  return user;
};

// Fields left out (undefined) keep their current value. The role cannot be changed.
export const updateUser = async (id, { firstName, lastName, email }) => {
  const existing = await loadManageableUser(id);

  const next = {
    firstName: firstName === undefined ? existing.firstName : firstName.trim(),
    lastName: lastName === undefined ? existing.lastName : lastName.trim(),
    email: email === undefined ? existing.email : normalizeEmail(email),
  };

  if (next.email !== existing.email) {
    const owner = await userRepository.findByEmail(next.email);
    if (owner && owner.id !== id) throw emailTaken();
  }

  try {
    const updated = await userRepository.update(id, next);
    if (!updated) throw notFound(); // deleted by someone else a moment ago
    return updated;
  } catch (error) {
    // Two requests using the same email at the same moment: the database unique rule wins.
    if (error.code === '23505') throw emailTaken();
    throw error;
  }
};

// Deactivated users are locked out immediately (authenticate checks the database).
export const setUserStatus = async (id, isActive) => {
  const existing = await loadManageableUser(id);

  if (existing.isActive === isActive) return existing;

  const updated = await userRepository.setActive(id, isActive);
  if (!updated) throw notFound();

  return updated;
};

export const deleteUser = async (id) => {
  await loadManageableUser(id);

  let removed;

  try {
    removed = await userRepository.remove(id);
  } catch (error) {
    // 23503 = other records still point at this user (subjects they created, later tests/attempts).
    if (error.code === '23503') {
      throw new AppError(
        'This user has related records and cannot be deleted. Deactivate the account instead.',
        409
      );
    }
    throw error;
  }

  if (!removed) throw notFound();
};