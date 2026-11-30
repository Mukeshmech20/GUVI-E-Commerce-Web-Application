import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TextField } from '../components/FormField';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { authApi } from '../services/api';
import { isEmail } from '../utils/validation';

export default function ForgotPassword() {
  useDocumentTitle('Forgot password');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!isEmail(email)) return setError('Enter a valid email address');
    setError(''); setBusy(true);
    try { setResult(await authApi.forgotPassword(email.trim())); } catch (ex) { setError(ex.message); } finally { setBusy(false); }
    return undefined;
  };

  return (
    <div className="container auth-page">
      <div className="card auth-card">
        <h1>Reset your password</h1>
        {result ? (
          <>
            <div className="alert alert-success" role="status">{result.message}</div>
            {result.devResetLink && (
              <div className="alert alert-info">
                <strong>Development only:</strong> email delivery is not configured, so the link is shown here instead.<br />
                <Link to={new URL(result.devResetLink).pathname}>Open reset link</Link>
              </div>
            )}
            <Link to="/login" className="btn btn-secondary btn-block">Back to log in</Link>
          </>
        ) : (
          <>
            <p className="muted">Enter your email and we'll send you a link to choose a new password.</p>
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            <form onSubmit={submit} noValidate>
              <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy && <span className="spinner" />} Send reset link</button>
            </form>
            <p className="small" style={{ marginTop: 18, textAlign: 'center' }}><Link to="/login">Back to log in</Link></p>
          </>
        )}
      </div>
    </div>
  );
}
