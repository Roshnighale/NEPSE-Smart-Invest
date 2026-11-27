import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from './AuthShell';
import FormField from '../../components/common/FormField';
import { Alert } from '../../components/common/Feedback';
import useAuth from '../../hooks/useAuth';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import {
  collectErrors,
  passwordStrength,
  validateConfirm,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
} from '../../utils/validation';

const strengthLabels = ['Too weak', 'Weak', 'Good', 'Strong'];

export default function RegisterPage() {
  const { register } = useAuth();

  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = passwordStrength(form.password);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const found = collectErrors({
      fullName: validateFullName(form.fullName),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
      password: validatePassword(form.password),
      confirmPassword: validateConfirm(form.password, form.confirmPassword),
      agreed: agreed ? '' : 'Please confirm you understand this is an educational platform',
    });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      // GuestOnlyRoute now sees the new user and redirects to the dashboard.
    } catch (err) {
      setServerError(getErrorMessage(err));
      setErrors(getFieldErrors(err));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Create your free account"
      subtitle="It takes less than a minute."
      footer={
        <>
          Already have an account? <Link to="/login">Log in</Link>
        </>
      }
    >
      {serverError && <Alert type="error">{serverError}</Alert>}

      <form onSubmit={handleSubmit} noValidate className="auth__form">
        <FormField label="Full name" name="fullName" autoComplete="name" value={form.fullName} onChange={handleChange} error={errors.fullName} autoFocus />
        <FormField label="Email address" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} error={errors.email} />
        <FormField
          label="Mobile number (optional)"
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="98XXXXXXXX"
          value={form.phone}
          onChange={handleChange}
          error={errors.phone}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          hint="At least 8 characters, with a letter and a number."
        >
          {form.password && (
            <div className={`strength strength--${strength}`} aria-live="polite">
              <span className="strength__bar" />
              <span className="strength__label">{strengthLabels[strength]}</span>
            </div>
          )}
        </FormField>
        <FormField
          label="Confirm password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />

        <div className="form-group">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => {
                setAgreed(e.target.checked);
                setErrors({ ...errors, agreed: '' });
              }}
            />
            <span>
              I understand NEPSE Smart Invest is for education only, uses virtual money and historical data, and is
              not financial advice. (<Link to="/disclaimer" target="_blank">Read disclaimer</Link>)
            </span>
          </label>
          {errors.agreed && <p className="form-error">{errors.agreed}</p>}
        </div>

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
