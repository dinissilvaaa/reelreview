import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../api/client';
import { FormField } from '../components/FormField';
import { Alert } from '../components/Alert';
import { hasErrors, validateRegister, type FieldErrors, type RegisterValues } from '../utils/validation';

const FIELDS: { name: keyof RegisterValues; label: string; type: string; autoComplete: string; hint?: string }[] = [
  { name: 'username', label: 'Username', type: 'text', autoComplete: 'username', hint: 'Shown next to your reviews' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', hint: 'At least 8 characters with a letter and a number' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
];

export function RegisterPage() {
  useDocumentTitle('Sign up');
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState<RegisterValues>({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<FieldErrors<RegisterValues>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateRegister(values);
    setErrors(validation);
    if (hasErrors(validation)) return;

    setSubmitting(true);
    setServerError('');
    try {
      await register(values.username.trim(), values.email.trim(), values.password);
      navigate('/', { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <form onSubmit={handleSubmit} className="card space-y-5" noValidate>
        <div>
          <h1 className="text-2xl font-bold text-white">Create your account</h1>
          <p className="mt-1 text-sm text-slate-400">Join ReelReview and start rating movies.</p>
        </div>

        {serverError && <Alert type="error">{serverError}</Alert>}

        {FIELDS.map((field) => (
          <FormField key={field.name} id={field.name} label={field.label} error={errors[field.name]} hint={field.hint}>
            <input
              id={field.name}
              name={field.name}
              type={field.type}
              autoComplete={field.autoComplete}
              value={values[field.name]}
              onChange={handleChange}
              aria-invalid={Boolean(errors[field.name])}
              aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
              className={`input ${errors[field.name] ? 'input-error' : ''}`}
            />
          </FormField>
        ))}

        <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Sign up'}
        </button>

        <p className="text-center text-sm text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-amber-300 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
