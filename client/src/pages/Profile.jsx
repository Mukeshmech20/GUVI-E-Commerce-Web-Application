import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { FormField, PasswordField, TextField } from '../components/FormField';
import { TableSkeleton } from '../components/Skeletons';
import useAsync from '../hooks/useAsync';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { authApi, orderApi, userApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { INDIAN_STATES, ORDER_STATUS } from '../utils/constants';
import { formatDate, money } from '../utils/format';
import { isPhone, isPin, passwordProblem } from '../utils/validation';

function Details() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const recent = useAsync(() => orderApi.mine({ limit: 3 }), []);

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Enter your name';
    if (form.phone && !isPhone(form.phone)) errs.phone = 'Enter a valid 10-digit mobile number';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { const r = await authApi.updateProfile({ name: form.name.trim(), phone: form.phone.trim() }); setUser(r.data.user); toast.success('Profile updated'); }
    catch (ex) { setErrors(ex.fieldErrors || {}); toast.error(ex.message); } finally { setBusy(false); }
  };
  const orders = recent.data?.data.orders || [];
  return (
    <div className="two-col">
      <form className="card" onSubmit={save} noValidate>
        <h3>Your details</h3>
        <TextField label="Full name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
        <div className="field"><label htmlFor="pe">Email</label><input id="pe" className="input" value={user.email} readOnly aria-readonly="true" /><span className="field-hint">Your email is your login and can't be changed here.</span></div>
        <TextField label="Mobile number" type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={errors.phone} />
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy && <span className="spinner" />} Save changes</button>
      </form>
      <section className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}><h3 style={{ margin: 0 }}>Order history</h3><Link to="/orders" className="btn btn-ghost btn-sm">View all</Link></div>
        {recent.loading && <TableSkeleton rows={3} />}
        {!recent.loading && orders.length === 0 && <p className="muted" style={{ marginTop: 12 }}>You haven't placed any orders yet. <Link to="/products">Start shopping</Link></p>}
        <ul className="mini-orders">
          {orders.map((o) => (
            <li key={o._id}><div><Link to={`/orders/${o._id}`}><strong>{o.orderNumber}</strong></Link><div className="small muted">{formatDate(o.createdAt)} · {o.items.length} {o.items.length === 1 ? 'item' : 'items'}</div></div><div style={{ textAlign: 'right' }}><strong>{money(o.pricing.total)}</strong><br /><span className={`badge ${ORDER_STATUS[o.status].badge}`}>{ORDER_STATUS[o.status].label}</span></div></li>
          ))}
        </ul>
      </section>
    </div>
  );
}

const emptyAddr = (user) => ({ label: 'Home', fullName: user.name, phone: user.phone || '', line1: '', line2: '', city: '', state: 'Tamil Nadu', postalCode: '', isDefault: false });

function Addresses() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null); // null | 'new' | address object
  const [form, setForm] = useState(emptyAddr(user));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const addresses = user.addresses || [];
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const open = (a) => { setErrors({}); setForm(a ? { ...a } : emptyAddr(user)); setEditing(a || 'new'); };
  const refresh = async () => { const r = await authApi.me(); setUser(r.data.user); };

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.fullName.trim().length < 2) errs.fullName = 'Enter the recipient’s name';
    if (!isPhone(form.phone)) errs.phone = 'Enter a valid 10-digit mobile number';
    if (form.line1.trim().length < 3) errs.line1 = 'Enter the street address';
    if (!form.city.trim()) errs.city = 'Enter the city';
    if (!isPin(form.postalCode)) errs.postalCode = 'Enter a valid 6-digit PIN code';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const { _id, createdAt, updatedAt, country, ...body } = form;
    try {
      if (editing === 'new') await userApi.addAddress(body); else await userApi.updateAddress(editing._id, body);
      await refresh(); toast.success('Address saved'); setEditing(null);
    } catch (ex) { setErrors(ex.fieldErrors || {}); toast.error(ex.message); } finally { setBusy(false); }
  };
  const makeDefault = async (a) => { try { await userApi.updateAddress(a._id, { isDefault: true }); await refresh(); toast.success('Default address updated'); } catch (ex) { toast.error(ex.message); } };
  const remove = async (a) => {
    if (!(await confirm({ title: 'Delete this address?', message: `${a.line1}, ${a.city} will be removed from your saved addresses.`, confirmText: 'Delete', danger: true }))) return;
    try { await userApi.deleteAddress(a._id); await refresh(); toast.success('Address removed'); } catch (ex) { toast.error(ex.message); }
  };

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
        <p className="muted" style={{ margin: 0 }}>{addresses.length ? 'Choose one at checkout or add another.' : 'Save an address to check out faster.'}</p>
        {!editing && addresses.length < 8 && <button type="button" className="btn btn-primary btn-sm" onClick={() => open(null)}><Icon name="plus" size={16} /> Add address</button>}
      </div>
      {editing && (
        <form className="card" onSubmit={save} noValidate style={{ marginBottom: 20 }}>
          <h3>{editing === 'new' ? 'New address' : 'Edit address'}</h3>
          <div className="form-grid">
            <TextField label="Label (Home, Work…)" maxLength={30} value={form.label} onChange={set('label')} />
            <TextField label="Full name" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
            <TextField label="Mobile number" type="tel" inputMode="numeric" maxLength={10} value={form.phone} onChange={set('phone')} error={errors.phone} />
            <TextField label="PIN code" inputMode="numeric" maxLength={6} value={form.postalCode} onChange={set('postalCode')} error={errors.postalCode} />
            <TextField label="Address line 1" full value={form.line1} onChange={set('line1')} error={errors.line1} />
            <TextField label="Address line 2 (optional)" full value={form.line2} onChange={set('line2')} />
            <TextField label="City" value={form.city} onChange={set('city')} error={errors.city} />
            <FormField label="State">{(a) => <select className="select" value={form.state} onChange={set('state')} {...a}>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select>}</FormField>
            <div className="field full"><label className="check"><input type="checkbox" checked={!!form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} /> Make this my default address</label></div>
          </div>
          <div className="row"><button type="submit" className="btn btn-primary" disabled={busy}>{busy && <span className="spinner" />} Save address</button><button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button></div>
        </form>
      )}
      <ul className="addr-grid">
        {addresses.map((a) => (
          <li key={a._id} className="card">
            <div className="row" style={{ justifyContent: 'space-between' }}><strong>{a.label || 'Address'}</strong>{a.isDefault && <span className="badge badge-brand">Default</span>}</div>
            <address style={{ fontStyle: 'normal', margin: '8px 0 14px' }}>{a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.postalCode}<br />{a.phone}</address>
            <div className="row">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => open(a)}><Icon name="edit" size={14} /> Edit</button>
              {!a.isDefault && <button type="button" className="btn btn-ghost btn-sm" onClick={() => makeDefault(a)}>Make default</button>}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(a)} aria-label={`Delete address ${a.line1}`}><Icon name="trash" size={14} /></button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Password() {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.currentPassword) errs.currentPassword = 'Enter your current password';
    const pw = passwordProblem(form.newPassword);
    if (pw) errs.newPassword = pw;
    if (form.confirm !== form.newPassword) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { await authApi.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword }); toast.success('Password updated'); setForm({ currentPassword: '', newPassword: '', confirm: '' }); }
    catch (ex) { setErrors(ex.fieldErrors || { currentPassword: ex.message }); toast.error(ex.message); } finally { setBusy(false); }
  };
  return (
    <form className="card" onSubmit={submit} noValidate style={{ maxWidth: 480 }}>
      <h3>Change password</h3>
      <PasswordField label="Current password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} error={errors.currentPassword} />
      <PasswordField label="New password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} error={errors.newPassword} />
      <PasswordField label="Confirm new password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} error={errors.confirm} />
      <button type="submit" className="btn btn-primary" disabled={busy}>{busy && <span className="spinner" />} Update password</button>
    </form>
  );
}

export default function Profile() {
  useDocumentTitle('Profile');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'details';
  const tabs = [['details', 'Details & orders'], ['addresses', 'Addresses'], ['password', 'Password']];
  return (
    <div className="container page">
      <div className="page-head"><h1>Your profile</h1></div>
      <div className="tabs" role="tablist" aria-label="Profile sections">
        {tabs.map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setParams(k === 'details' ? {} : { tab: k })}>{label}</button>)}
      </div>
      {tab === 'details' && <Details />}
      {tab === 'addresses' && <Addresses />}
      {tab === 'password' && <Password />}
    </div>
  );
}
