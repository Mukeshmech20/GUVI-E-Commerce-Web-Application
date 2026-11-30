import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PasswordField, TextField } from '../components/FormField';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isEmail, isPhone, passwordProblem } from '../utils/validation';

export default function Register() {
  useDocumentTitle('Create account');
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((er) => ({ ...er, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Enter your full name';
    if (!isEmail(form.email)) errs.email = 'Enter a valid email address';
    if (form.phone && !isPhone(form.phone)) errs.phone = 'Enter a valid 10-digit mobile number';
    const pw = passwordProblem(form.password);
    if (pw) errs.password = pw;
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match';
    setErrors(errs); setFormError('');
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const user = await register({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() || undefined, password: form.password });
      toast.success(`Welcome to Kadai, ${user.name.split(' ')[0]}`);
      navigate(from, { replace: true });
    } catch (ex) { setErrors(ex.fieldErrors || {}); setFormError(ex.message); setBusy(false); }
  };

  return (
    <div className="container auth-page">
      <div className="card auth-card">
        <h1>Create your account</h1>
        <p className="muted">Save your cart, track orders and check out faster.</p>
        {formError && <div className="alert alert-error" role="alert">{formError}</div>}
        <form onSubmit={submit} noValidate>
          <TextField label="Full name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
          <TextField label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
          <TextField label="Mobile number (optional)" type="tel" inputMode="numeric" autoComplete="tel" maxLength={10} value={form.phone} onChange={set('phone')} error={errors.phone} />
          <PasswordField label="Password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number" value={form.password} onChange={set('password')} error={errors.password} />
          <PasswordField label="Confirm password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy && <span className="spinner" />} Create account</button>
        </form>
        <p className="muted small" style={{ marginTop: 18, textAlign: 'center' }}>Already have an account? <Link to="/login" state={{ from }}>Log in</Link></p>
      </div>
    </div>
  );
}
