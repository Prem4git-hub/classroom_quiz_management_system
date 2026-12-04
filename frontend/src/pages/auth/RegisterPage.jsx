import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout.jsx';
import FormInput from '../../components/forms/FormInput.jsx';
import FormError from '../../components/forms/FormError.jsx';
import Button from '../../components/ui/Button.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { getApiError } from '../../services/api.js';
import { validateRegisterForm } from '../../utils/validators.js';
import { ROUTES } from '../../utils/constants.js';

const INITIAL_VALUES = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const SERVER_FIELDS = ['firstName', 'lastName', 'email', 'password'];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: '' })); // clear this field's error
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const validationErrors = validateRegisterForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      await register({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        password: values.password,
      });

      navigate(ROUTES.LOGIN, { replace: true, state: { registered: true } });
    } catch (error) {
      const apiError = getApiError(error);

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
    <AuthLayout title="Create your account" subtitle="Register as a student to take tests">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={formError} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormInput
            id="firstName"
            name="firstName"
            label="First name"
            autoComplete="given-name"
            value={values.firstName}
            onChange={handleChange}
            error={errors.firstName}
            disabled={isSubmitting}
          />
          <FormInput
            id="lastName"
            name="lastName"
            label="Last name"
            autoComplete="family-name"
            value={values.lastName}
            onChange={handleChange}
            error={errors.lastName}
            disabled={isSubmitting}
          />
        </div>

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
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          disabled={isSubmitting}
        />
        <p className="-mt-2 text-xs text-slate-500">
          At least 8 characters, with an uppercase letter, a lowercase letter and a number.
        </p>

        <FormInput
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          label="Confirm password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          disabled={isSubmitting}
        />

        <Button type="submit" fullWidth isLoading={isSubmitting}>
          Create account
        </Button>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to={ROUTES.LOGIN} className="font-medium text-indigo-600 hover:text-indigo-700">
            Log in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}