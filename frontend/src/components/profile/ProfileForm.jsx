import { useState } from 'react';
import FormInput from '../forms/FormInput.jsx';
import FormError from '../forms/FormError.jsx';
import FormSuccess from '../forms/FormSuccess.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { getApiError } from '../../services/api.js';
import { validateProfileForm } from '../../utils/validators.js';

const SERVER_FIELDS = ['firstName', 'lastName'];

export default function ProfileForm() {
  const { user, updateProfile } = useAuth();

  const [values, setValues] = useState({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
  });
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

    const validationErrors = validateProfileForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const firstName = values.firstName.trim();
    const lastName = values.lastName.trim();

    const changes = {};
    if (firstName !== user.firstName) changes.firstName = firstName;
    if (lastName !== user.lastName) changes.lastName = lastName;

    if (Object.keys(changes).length === 0) {
      setMessage('No changes to save.');
      return;
    }

    setIsSubmitting(true);

    try {
      const saved = await updateProfile(changes);
      setValues({ firstName: saved.firstName, lastName: saved.lastName });
      setMessage('Profile updated.');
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

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormError message={formError} />
      <FormSuccess message={message} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormInput
          id="profile-firstName"
          name="firstName"
          label="First name"
          autoComplete="given-name"
          value={values.firstName}
          onChange={handleChange}
          error={errors.firstName}
          disabled={isSubmitting}
        />
        <FormInput
          id="profile-lastName"
          name="lastName"
          label="Last name"
          autoComplete="family-name"
          value={values.lastName}
          onChange={handleChange}
          error={errors.lastName}
          disabled={isSubmitting}
        />
      </div>

      <FormInput id="profile-email" label="Email" value={user?.email ?? ''} disabled readOnly />

      <div className="flex items-center gap-2 text-sm text-slate-600">
        <span>Role:</span>
        <Badge variant="primary">
          <span className="capitalize">{user?.role}</span>
        </Badge>
      </div>

      <p className="text-xs text-slate-500">
        Your email and role can only be changed by an administrator.
      </p>

      <div className="flex justify-end">
        <Button type="submit" isLoading={isSubmitting}>
          Save changes
        </Button>
      </div>
    </form>
  );
}