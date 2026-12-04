import bcrypt from 'bcrypt';

// Cost factor: each +1 doubles the work. ARCHITECTURE.md requires >= 10.
const SALT_ROUNDS = 12;

export const hashPassword = async (plainPassword) => {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
};

export const comparePassword = async (plainPassword, passwordHash) => {
  return bcrypt.compare(plainPassword, passwordHash);
};