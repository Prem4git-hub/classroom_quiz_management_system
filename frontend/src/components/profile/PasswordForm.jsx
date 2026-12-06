import { useState } from 'react';
import FormInput from '../forms/FormInput.jsx';
import FormError from '../forms/FormError.jsx';
import FormSuccess from '../forms/FormSuccess.jsx';
import Button from '../ui/Button.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { getApiError } from '../../services/api.js';
import { validatePasswordChangeForm } from '../../utils/validators.js';

const EMPTY = { currentPassword: '', newPassword: '', confirmNewPassword: '' };
const SERVER_FIELDS = ['currentPassword', 'newPassword'];

export default function PasswordForm() {
  const { changePassword } = useAuth();

  const [values, setValues] = useState(EMPTY);
  const [showPasswords, setShowPasswords] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: '' }));
    setFormError('');
    setMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setMessage('');

    const validationErrors = validatePasswordChangeForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });

      setValues(EMPTY);
      setErrors({});
      setMessage('Password changed. Your other sessions were signed out.');
    } catch (error) {
      const apiError = getApiError(error);

      if (apiError.status === 422 && apiError.errors.length > 0) {
        const fieldErrors = {};
        apiError.errors.forEach(({ field, message: text }) => {
          if (SERVER_FIELDS.includes(field) && !fieldErrors[field]) fieldErrors[field] = text;
        });
        setErrors(fieldErrors);
        if (Object.keys(fieldErrors).length === 0) setFormError(apiError.message);
      } else {
        setFormError(apiError.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputType = showPasswords ? 'text' : 'password';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormError message={formError} />
      <FormSuccess message={message} />

      <FormInput
        id="password-current"
        name="currentPassword"
        type={inputType}
        label="Current password"
        autoComplete="current-password"
        value={values.currentPassword}
        onChange={handleChange}
        error={errors.currentPassword}
        disabled={isSubmitting}
      />

      <FormInput
        id="password-new"
        name="newPassword"
        type={inputType}
        label="New password"
        autoComplete="new-password"
        value={values.newPassword}
        onChange={handleChange}
        error={errors.newPassword}
        disabled={isSubmitting}
      />
      <p className="-mt-2 text-xs text-slate-500">
        At least 8 characters, with an uppercase letter, a lowercase letter and a number.
      </p>

      <FormInput
        id="password-confirm"
        name="confirmNewPassword"
        type={inputType}
        label="Confirm new password"
        autoComplete="new-password"
        value={values.confirmNewPassword}
        onChange={handleChange}
        error={errors.confirmNewPassword}
        disabled={isSubmitting}
      />

      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={showPasswords}
          onChange={(event) => setShowPasswords(event.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
        Show passwords
      </label>

      <div className="flex justify-end">
        <Button type="submit" isLoading={isSubmitting}>
          Change password
        </Button>
      </div>
    </form>
  );
}