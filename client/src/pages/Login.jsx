import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PasswordField, TextField } from '../components/FormField';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isEmail } from '../utils/validation';

export default function Login() {
  useDocumentTitle('Log in');
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((er) => ({ ...er, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!isEmail(form.email)) errs.email = 'Enter a valid email address';
    if (!form.password) errs.password = 'Enter your password';
    setErrors(errs); setFormError('');
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const user = await login(form.email.trim(), form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
      navigate(from, { replace: true });
    } catch (ex) { setFormError(ex.message); setBusy(false); }
  };

  return (
    <div className="container auth-page">
      <div className="card auth-card">
        <h1>Log in</h1>
        <p className="muted">Pick up where you left off.</p>
        {formError && <div className="alert alert-error" role="alert">{formError}</div>}
        <form onSubmit={submit} noValidate>
          <TextField label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
          <PasswordField value={form.password} onChange={set('password')} error={errors.password} />
          <div style={{ textAlign: 'right', marginTop: -6, marginBottom: 14 }}><Link to="/forgot-password" className="small">Forgot password?</Link></div>
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy && <span className="spinner" />} Log in</button>
        </form>
        <p className="muted small" style={{ marginTop: 18, textAlign: 'center' }}>New to Kadai? <Link to="/register" state={{ from }}>Create an account</Link></p>
      </div>
    </div>
  );
}
