import { useState } from 'react';
import Icon from './Icon';

/*
 * Labelled input with an error message underneath.
 *   <FormField label="Email" name="email" type="email" value={...} onChange={...} error={errors.email} />
 * type="password" adds a Show/Hide button.
 */
export default function FormField({ label, name, type = 'text', error, hint, children, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const id = `field-${name}`;
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;

  return (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      <div className={isPassword ? 'input-with-button' : undefined}>
        <input
          id={id}
          name={name}
          type={isPassword && visible ? 'text' : type}
          className={`input${error ? ' input--error' : ''}`}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            className="input-button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            <Icon name="eye" size={18} />
          </button>
        )}
      </div>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="form-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="form-error">
          {error}
        </p>
      )}
    </div>
  );
}
