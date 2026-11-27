import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AuthShell from './AuthShell';
import FormField from '../../components/common/FormField';
import { Alert } from '../../components/common/Feedback';
import { authApi } from '../../api/authApi';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import { collectErrors, validateConfirm, validatePassword } from '../../utils/validation';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    const found = collectErrors({
      password: validatePassword(form.password),
      confirmPassword: validateConfirm(form.password, form.confirmPassword),
    });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const data = await authApi.resetPassword(token, form.password);
      navigate('/login', { replace: true, state: { notice: data.message } });
    } catch (err) {
      setServerError(getErrorMessage(err));
      setErrors(getFieldErrors(err));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong password you have not used before."
      footer={<Link to="/forgot-password">Need a new reset link?</Link>}
    >
      {serverError && <Alert type="error">{serverError}</Alert>}
      <form onSubmit={handleSubmit} noValidate className="auth__form">
        <FormField
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          hint="At least 8 characters, with a letter and a number."
          autoFocus
        />
        <FormField
          label="Confirm new password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />
        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
          {submitting ? 'Saving…' : 'Reset password'}
        </button>
      </form>
    </AuthShell>
  );
}
