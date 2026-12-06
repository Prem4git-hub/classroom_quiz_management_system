import * as userRepository from '../repositories/userRepository.js';
import { hashPassword, comparePassword } from '../utils/passwordHelper.js';
import { signToken } from '../utils/jwtHelper.js';
import { AppError } from '../utils/AppError.js';

// Public registration can ONLY create students. Role is never taken from the request.
const DEFAULT_REGISTRATION_ROLE = 'student';

// A valid hash used to keep login timing similar when the email doesn't exist.
const DUMMY_HASH = await hashPassword('timing-protection-dummy-password');

const normalizeEmail = (email) => String(email).trim().toLowerCase();

export const register = async ({ firstName, lastName, email, password }) => {
  const normalizedEmail = normalizeEmail(email);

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
      role: DEFAULT_REGISTRATION_ROLE,
    });
  } catch (error) {
    // Two people registering the same email at the same moment: the database unique rule wins.
    if (error.code === '23505') {
      throw new AppError('An account with this email already exists.', 409);
    }
    throw error;
  }
};

export const login = async ({ email, password }) => {
  const user = await userRepository.findByEmail(normalizeEmail(email));

  const passwordIsValid = await comparePassword(password, user ? user.passwordHash : DUMMY_HASH);

  if (!user || !passwordIsValid) {
    throw new AppError('Invalid credentials.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Please contact the administrator.', 403);
  }

  const token = signToken({ userId: user.id, email: user.email, role: user.role });

  // Never send the password hash to the client.
  const { passwordHash, ...safeUser } = user;

  return { token, user: safeUser };
};

// Used by GET /api/auth/me: loads the user behind a valid token.
export const getCurrentUser = async (userId) => {
  const user = await userRepository.findById(userId);

  if (!user || !user.isActive) {
    throw new AppError('Your session is no longer valid. Please log in again.', 401);
  }

  return user;
};

// ---- Own profile and password ----

// Names only. Fields left out (undefined) keep their current value.
export const updateProfile = async (userId, { firstName, lastName }) => {
  const existing = await getCurrentUser(userId); // throws 401 if the account is gone or inactive

  const updated = await userRepository.update(userId, {
    firstName: firstName === undefined ? existing.firstName : firstName.trim(),
    lastName: lastName === undefined ? existing.lastName : lastName.trim(),
    email: existing.email,
  });

  if (!updated) {
    throw new AppError('Your session is no longer valid. Please log in again.', 401);
  }

  return updated;
};

// Verifies the current password, stores the new one, ends every older session,
// and returns a fresh token for the session that made the change.
export const changePassword = async (userId, { currentPassword, newPassword }) => {
  const storedHash = await userRepository.findPasswordHashById(userId);

  if (!storedHash) {
    throw new AppError('Your session is no longer valid. Please log in again.', 401);
  }

  // 422, not 401: a 401 would make the frontend treat this as an expired session and log out.
  if (!(await comparePassword(currentPassword, storedHash))) {
    throw new AppError('Validation failed. Please check your input.', 422, [
      { field: 'currentPassword', message: 'Current password is incorrect.' },
    ]);
  }

  if (newPassword === currentPassword) {
    throw new AppError('Validation failed. Please check your input.', 422, [
      { field: 'newPassword', message: 'New password must be different from the current password.' },
    ]);
  }

  const changedAt = await userRepository.updatePassword(userId, await hashPassword(newPassword));

  if (!changedAt) {
    throw new AppError('Your session is no longer valid. Please log in again.', 401);
  }

  const user = await userRepository.findById(userId);

  // The token is stamped with the database's own moment of change (see updatePassword).
  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    issuedAt: Math.floor(changedAt.getTime() / 1000),
  });

  return { token, user };
};