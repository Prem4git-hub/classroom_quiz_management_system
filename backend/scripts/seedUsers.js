import { pool, query } from '../src/config/database.js';
import { hashPassword } from '../src/utils/passwordHelper.js';

const accounts = [
  {
    role: 'admin',
    firstName: 'System',
    lastName: 'Admin',
    email: process.env.SEED_ADMIN_EMAIL,
    password: process.env.SEED_ADMIN_PASSWORD,
  },
  {
    role: 'teacher',
    firstName: 'Test',
    lastName: 'Teacher',
    email: process.env.SEED_TEACHER_EMAIL,
    password: process.env.SEED_TEACHER_PASSWORD,
  },
];

const seed = async () => {
  for (const account of accounts) {
    const label = account.role;

    if (!account.email || !account.password) {
      console.log(`${label}: skipped (SEED_${label.toUpperCase()}_EMAIL / _PASSWORD not set in .env)`);
      continue;
    }

    if (account.password.length < 8) {
      console.log(`${label}: skipped (password must be at least 8 characters)`);
      continue;
    }

    const email = account.email.trim().toLowerCase();
    const passwordHash = await hashPassword(account.password);

    const result = await query(
      `INSERT INTO users (first_name, last_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [account.firstName, account.lastName, email, passwordHash, account.role]
    );

    console.log(
      result.rowCount === 1
        ? `${label}: created (${email})`
        : `${label}: already exists, left unchanged (${email})`
    );
  }
};

try {
  await seed();
} catch (error) {
  console.error('Seeding failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}