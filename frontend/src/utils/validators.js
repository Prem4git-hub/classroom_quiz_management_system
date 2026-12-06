const MAX_PASSWORD_BYTES = 72; // bcrypt ignores anything beyond this (same limit as the backend)
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateName = (value, label) => {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length > 100) return `${label} must be at most 100 characters.`;
  return '';
};

export const validateEmail = (value) => {
  const trimmed = value.trim();
  if (!trimmed) return 'Email is required.';
  if (!EMAIL_PATTERN.test(trimmed)) return 'Please enter a valid email address.';
  if (trimmed.length > 255) return 'Email must be at most 255 characters.';
  return '';
};

export const validatePassword = (value) => {
  if (!value) return 'Password is required.';
  if (value.length < 8) return 'Password must be at least 8 characters long.';
  if (new TextEncoder().encode(value).length > MAX_PASSWORD_BYTES) {
    return 'Password is too long (maximum 72 characters).';
  }
  if (!/[a-z]/.test(value)) return 'Password must contain a lowercase letter.';
  if (!/[A-Z]/.test(value)) return 'Password must contain an uppercase letter.';
  if (!/\d/.test(value)) return 'Password must contain a number.';
  return '';
};

export const validateConfirmPassword = (password, confirmPassword) => {
  if (!confirmPassword) return 'Please confirm your password.';
  if (password !== confirmPassword) return 'Passwords do not match.';
  return '';
};

// Returns an object with only the fields that have an error, e.g. { email: '...' }.
export const validateRegisterForm = (values) => {
  const checks = {
    firstName: validateName(values.firstName, 'First name'),
    lastName: validateName(values.lastName, 'Last name'),
    email: validateEmail(values.email),
    password: validatePassword(values.password),
    confirmPassword: validateConfirmPassword(values.password, values.confirmPassword),
  };

  return Object.fromEntries(Object.entries(checks).filter(([, message]) => message));
};


// Same limits as the backend (150 / 2000). Returns only the fields that have an error.
export const validateSubjectForm = ({ name, description }) => {
  const errors = {};

  const trimmedName = name.trim();
  if (!trimmedName) {
    errors.name = 'Subject name is required.';
  } else if (trimmedName.length > 150) {
    errors.name = 'Subject name must be at most 150 characters.';
  }

  if (description.trim().length > 2000) {
    errors.description = 'Description must be at most 2000 characters.';
  }

  return errors;
};


// Admin create/edit form. The password is checked only when creating.
export const validateUserForm = ({ firstName, lastName, email, password }, { isEdit }) => {
  const checks = {
    firstName: validateName(firstName, 'First name'),
    lastName: validateName(lastName, 'Last name'),
    email: validateEmail(email),
    password: isEdit ? '' : validatePassword(password),
  };

  return Object.fromEntries(Object.entries(checks).filter(([, message]) => message));
};

// Own profile form: names only.
export const validateProfileForm = ({ firstName, lastName }) => {
  const checks = {
    firstName: validateName(firstName, 'First name'),
    lastName: validateName(lastName, 'Last name'),
  };

  return Object.fromEntries(Object.entries(checks).filter(([, message]) => message));
};

// Change-password form. Same strength rules as registration; the new password must differ.
export const validatePasswordChangeForm = ({ currentPassword, newPassword, confirmNewPassword }) => {
  let newPasswordError = validatePassword(newPassword).replace(/^Password/, 'New password');

  if (!newPasswordError && newPassword === currentPassword) {
    newPasswordError = 'New password must be different from the current password.';
  }

  const checks = {
    currentPassword: currentPassword ? '' : 'Current password is required.',
    newPassword: newPasswordError,
    confirmNewPassword: validateConfirmPassword(newPassword, confirmNewPassword),
  };

  return Object.fromEntries(Object.entries(checks).filter(([, message]) => message));
};