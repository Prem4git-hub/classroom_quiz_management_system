import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout.jsx';
import FormInput from '../../components/forms/FormInput.jsx';
import FormError from '../../components/forms/FormError.jsx';
import Button from '../../components/ui/Button.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { getApiError } from '../../services/api.js';
import { validateEmail } from '../../utils/validators.js';
import { ROLE_HOME, ROUTES } from '../../utils/constants.js';

// Login only checks that fields are present and the email looks valid.
// Password strength rules apply at registration, not here.
const validateLoginForm = ({ email, password }) => {
  const errors = {};

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  if (!password) errors.password = 'Password is required.';

  return errors;
};

export default function LoginPage() {
  const { login, isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Session is being restored after a page refresh.
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <LoadingSpinner size="lg" label="Checking your session..." />
      </div>
    );
  }

  // Already logged in (or just logged in): go to the role's home area.
  if (isAuthenticated && user) {
    return <Navigate to={ROLE_HOME[user.role] || '/'} replace />;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: '' }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const validationErrors = validateLoginForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      await login({ email: values.email.trim(), password: values.password });
      // On success the redirect above happens automatically once the user is stored.
    } catch (error) {
      const apiError = getApiError(error);

      if (apiError.status === 422 && apiError.errors.length > 0) {
        const fieldErrors = {};
        apiError.errors.forEach(({ field, message }) => {
          if ((field === 'email' || field === 'password') && !fieldErrors[field]) {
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
    <AuthLayout title="Welcome back" subtitle="Log in to continue">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {location.state?.registered && (
          <div
            role="status"
            className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
          >
            Registration successful. Please log in.
          </div>
        )}

        <FormError message={formError} />

        <FormInput
          id="email"
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          disabled={isSubmitting}
        />

        <FormInput
          id="password"
          name="password"
          type="password"
          label="Password"
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          disabled={isSubmitting}
        />

        <Button type="submit" fullWidth isLoading={isSubmitting}>
          Log in
        </Button>

        <p className="text-center text-sm text-slate-600">
          New student?{' '}
          <Link to={ROUTES.REGISTER} className="font-medium text-indigo-600 hover:text-indigo-700">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}