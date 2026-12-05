import { useState } from 'react';
import Modal from '../common/Modal.jsx';
import FormInput from '../forms/FormInput.jsx';
import FormError from '../forms/FormError.jsx';
import Button from '../ui/Button.jsx';
import { createUser, updateUser } from '../../services/userService.js';
import { getApiError } from '../../services/api.js';
import { validateUserForm } from '../../utils/validators.js';

const SERVER_FIELDS = ['firstName', 'lastName', 'email', 'password'];

// "user" empty = create dialog. "user" given = edit dialog, pre-filled.
export default function UserFormModal({ role, roleLabel, user, onClose, onSaved, onNotFound }) {
  const isEdit = Boolean(user);

  const [values, setValues] = useState({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    email: user?.email ?? '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: '' }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const validationErrors = validateUserForm(values, { isEdit });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const firstName = values.firstName.trim();
    const lastName = values.lastName.trim();
    const email = values.email.trim().toLowerCase();

    // On edit, send only what changed. Nothing changed means nothing to save.
    const changes = {};
    if (isEdit) {
      if (firstName !== user.firstName) changes.firstName = firstName;
      if (lastName !== user.lastName) changes.lastName = lastName;
      if (email !== user.email) changes.email = email;

      if (Object.keys(changes).length === 0) {
        onClose();
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const saved = isEdit
        ? await updateUser(user.id, changes)
        : await createUser({ firstName, lastName, email, password: values.password, role });

      onSaved(saved, isEdit ? 'updated' : 'created');
    } catch (error) {
      const apiError = getApiError(error);

      if (apiError.status === 404 && isEdit) {
        onNotFound();
        return;
      }

      if (apiError.status === 409) {
        setErrors({ email: apiError.message });
      } else if (apiError.status === 422 && apiError.errors.length > 0) {
        const fieldErrors = {};
        apiError.errors.forEach(({ field, message }) => {
          if (SERVER_FIELDS.includes(field) && !fieldErrors[field]) {
            fieldErrors[field] = message;
          }
        });
        setErrors(fieldErrors);
        if (Object.keys(fieldErrors).length === 0) setFormError(apiError.message);
      } else {
        setFormError(apiError.message);
      }

      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEdit ? `Edit ${roleLabel}` : `Add ${roleLabel}`}
      onClose={onClose}
      isBusy={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={formError} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormInput
            id="user-firstName"
            name="firstName"
            label="First name"
            autoFocus
            autoComplete="off"
            value={values.firstName}
            onChange={handleChange}
            error={errors.firstName}
            disabled={isSubmitting}
          />
          <FormInput
            id="user-lastName"
            name="lastName"
            label="Last name"
            autoComplete="off"
            value={values.lastName}
            onChange={handleChange}
            error={errors.lastName}
            disabled={isSubmitting}
          />
        </div>

        <FormInput
          id="user-email"
          name="email"
          type="email"
          label="Email"
          autoComplete="off"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          disabled={isSubmitting}
        />

        {isEdit ? (
          <p className="text-sm text-slate-500">
            The role and the password cannot be changed here.
          </p>
        ) : (
          <div className="space-y-2">
            <FormInput
              id="user-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              label="Password"
              autoComplete="new-password"
              value={values.password}
              onChange={handleChange}
              error={errors.password}
              disabled={isSubmitting}
            />
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(event) => setShowPassword(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Show password
            </label>
            <p className="text-xs text-slate-500">
              At least 8 characters, with an uppercase letter, a lowercase letter and a number.
              Give this password to the {roleLabel}. There is no password reset yet, so note it
              down.
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEdit ? 'Save changes' : `Create ${roleLabel}`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}