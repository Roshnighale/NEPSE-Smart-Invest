import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from './AuthShell';
import FormField from '../../components/common/FormField';
import { Alert } from '../../components/common/Feedback';
import { authApi } from '../../api/authApi';
import { getErrorMessage } from '../../api/axios';
import { validateEmail } from '../../utils/validation';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [serverError, setServerError] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    const problem = validateEmail(email);
    setError(problem);
    if (problem) return;

    setSubmitting(true);
    try {
      const data = await authApi.forgotPassword(email.trim());
      setSentMessage(data.message);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your account email and we will send you a link to set a new password."
      footer={<Link to="/login">← Back to log in</Link>}
    >
      {sentMessage ? (
        <Alert type="success" title="Check your email">
          <p>{sentMessage}</p>
          <p>The link expires in 15 minutes. Check your spam folder if you do not see it.</p>
        </Alert>
      ) : (
        <>
          {serverError && <Alert type="error">{serverError}</Alert>}
          <form onSubmit={handleSubmit} noValidate className="auth__form">
            <FormField
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              error={error}
              autoFocus
            />
            <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
              {submitting ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        </>
      )}
    </AuthShell>
  );
}
