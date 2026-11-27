import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import FormField from '../../components/common/FormField';
import { Alert } from '../../components/common/Feedback';
import useAuth from '../../hooks/useAuth';
import { authApi } from '../../api/authApi';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import { initials } from '../../utils/format';
import { collectErrors, validateConfirm, validateFullName, validatePassword, validatePhone } from '../../utils/validation';

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <>
      <PageHeader
        title="My profile"
        subtitle="Manage your personal details and password."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Profile' }]}
      />
      <div className="container page">
        <div className="profile">
          <aside className="card profile__summary">
            <div className="avatar avatar--lg" aria-hidden="true">
              {initials(user.fullName)}
            </div>
            <h2>{user.fullName}</h2>
            <p className="text-muted">{user.email}</p>
            <span className={`badge ${user.role === 'admin' ? 'badge--gold' : 'badge--green'}`}>
              {user.role === 'admin' ? 'Administrator' : 'Registered user'}
            </span>
            <dl className="profile__meta">
              <dt>Member since</dt>
              <dd>{dateFormat.format(new Date(user.createdAt))}</dd>
              {user.lastLoginAt && (
                <>
                  <dt>Last login</dt>
                  <dd>{dateFormat.format(new Date(user.lastLoginAt))}</dd>
                </>
              )}
            </dl>
          </aside>

          <div className="profile__forms">
            <DetailsForm />
            <PasswordForm />
          </div>
        </div>
      </div>
    </>
  );
}

function DetailsForm() {
  const { user, updateSession } = useAuth();
  const [form, setForm] = useState({ fullName: user.fullName, phone: user.phone || '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null); // { type, text }
  const [saving, setSaving] = useState(false);

  const unchanged = form.fullName.trim() === user.fullName && form.phone.trim() === (user.phone || '');

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
    setMessage(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = collectErrors({ fullName: validateFullName(form.fullName), phone: validatePhone(form.phone) });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const data = await authApi.updateProfile({ fullName: form.fullName.trim(), phone: form.phone.trim() });
      updateSession(data);
      setMessage({ type: 'success', text: data.message });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2 className="card__title">Personal details</h2>
      {message && <Alert type={message.type}>{message.text}</Alert>}
      <form onSubmit={handleSubmit} noValidate>
        <FormField label="Full name" name="fullName" value={form.fullName} onChange={handleChange} error={errors.fullName} autoComplete="name" />
        <FormField label="Email address" name="email" value={user.email} disabled hint="Email cannot be changed." />
        <FormField
          label="Mobile number (optional)"
          name="phone"
          type="tel"
          inputMode="numeric"
          placeholder="98XXXXXXXX"
          value={form.phone}
          onChange={handleChange}
          error={errors.phone}
        />
        <button type="submit" className="btn btn--primary" disabled={saving || unchanged}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </section>
  );
}

function PasswordForm() {
  const { updateSession } = useAuth();
  const empty = { currentPassword: '', newPassword: '', confirmPassword: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
    setMessage(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = collectErrors({
      currentPassword: form.currentPassword ? '' : 'Current password is required',
      newPassword:
        validatePassword(form.newPassword) ||
        (form.newPassword === form.currentPassword ? 'New password must be different from the current password' : ''),
      confirmPassword: validateConfirm(form.newPassword, form.confirmPassword),
    });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const data = await authApi.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      updateSession(data); // server sends a new token
      setForm(empty);
      setMessage({ type: 'success', text: data.message });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2 className="card__title">Change password</h2>
      {message && <Alert type={message.type}>{message.text}</Alert>}
      <form onSubmit={handleSubmit} noValidate>
        <FormField label="Current password" name="currentPassword" type="password" autoComplete="current-password" value={form.currentPassword} onChange={handleChange} error={errors.currentPassword} />
        <FormField
          label="New password"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          value={form.newPassword}
          onChange={handleChange}
          error={errors.newPassword}
          hint="At least 8 characters, with a letter and a number."
        />
        <FormField label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={handleChange} error={errors.confirmPassword} />
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Updating…' : 'Update password'}
        </button>
      </form>
    </section>
  );
}
