import { useId, useState } from 'react';
import Icon from './Icon';

export function FormField({ label, error, hint, children, className = '', full }) {
  const id = useId();
  const child = children({ id, 'aria-invalid': error ? 'true' : undefined, 'aria-describedby': error ? `${id}-err` : hint ? `${id}-hint` : undefined });
  return (
    <div className={`field ${error ? 'has-error' : ''} ${full ? 'full' : ''} ${className}`}>
      <label htmlFor={id}>{label}</label>
      {child}
      {hint && !error && <span id={`${id}-hint`} className="field-hint">{hint}</span>}
      {error && <span id={`${id}-err`} className="field-error" role="alert">{error}</span>}
    </div>
  );
}

export function TextField({ label, error, hint, full, ...input }) {
  return <FormField label={label} error={error} hint={hint} full={full}>{(a) => <input className="input" {...a} {...input} />}</FormField>;
}

export function PasswordField({ label = 'Password', error, hint, autoComplete = 'current-password', ...input }) {
  const [show, setShow] = useState(false);
  return (
    <FormField label={label} error={error} hint={hint}>
      {(a) => (
        <div className="input-wrap">
          <input className="input" type={show ? 'text' : 'password'} autoComplete={autoComplete} {...a} {...input} />
          <button type="button" className="toggle" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
            <Icon name={show ? 'eye-off' : 'eye'} size={18} />
          </button>
        </div>
      )}
    </FormField>
  );
}
