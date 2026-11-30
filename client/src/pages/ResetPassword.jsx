import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PasswordField } from '../components/FormField';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { authApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { passwordProblem } from '../utils/validation';

export default function ResetPassword() {
  useDocumentTitle('Choose a new password');
  const { token } = useParams();
  const { setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    const pw = passwordProblem(form.password);
    if (pw) errs.password = pw;
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match';
    setErrors(errs); setFormError('');
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const r = await authApi.resetPassword(token, form.password);
      setUser(r.data.user);
      toast.success('Password updated. You are logged in.');
      navigate('/', { replace: true });
    } catch (ex) { setFormError(ex.message); setBusy(false); }
  };

  return (
    <div className="container auth-page">
      <div className="card auth-card">
        <h1>Choose a new password</h1>
        {formError && <div className="alert alert-error" role="alert">{formError} <Link to="/forgot-password">Request a new link</Link></div>}
        <form onSubmit={submit} noValidate>
          <PasswordField label="New password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
          <PasswordField label="Confirm new password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} error={errors.confirm} />
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy && <span className="spinner" />} Update password</button>
        </form>
      </div>
    </div>
  );
}
