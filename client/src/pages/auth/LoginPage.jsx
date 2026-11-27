import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AuthShell from './AuthShell';
import FormField from '../../components/common/FormField';
import { Alert } from '../../components/common/Feedback';
import useAuth from '../../hooks/useAuth';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import { collectErrors, validateEmail } from '../../utils/validation';

export default function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Message passed from other pages, e.g. after a password reset
  const notice = location.state?.notice;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const found = collectErrors({
      email: validateEmail(form.email),
      password: form.password ? '' : 'Password is required',
    });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      // Nothing else to do: GuestOnlyRoute now sees the user and redirects
      // to the page they originally wanted (or their dashboard).
    } catch (err) {
      setServerError(getErrorMessage(err));
      setErrors(getFieldErrors(err));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Log in"
      subtitle="Welcome back! Continue your NEPSE learning journey."
      footer={
        <>
          New to NEPSE Smart Invest? <Link to="/register">Create a free account</Link>
        </>
      }
    >
      {notice && <Alert type="success">{notice}</Alert>}
      {serverError && <Alert type="error">{serverError}</Alert>}

      <form onSubmit={handleSubmit} noValidate className="auth__form">
        <FormField
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          autoFocus
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />
        <div className="auth__row">
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthShell>
  );
}
