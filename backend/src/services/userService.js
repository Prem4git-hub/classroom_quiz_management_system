import * as userRepository from '../repositories/userRepository.js';
import { hashPassword } from '../utils/passwordHelper.js';
import { AppError } from '../utils/AppError.js';
import { ASSIGNABLE_ROLES } from '../validators/userValidator.js';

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