import { useState } from 'react';
import Icon from '../../components/Icon';
import { FormField, TextField } from '../../components/FormField';
import { TableSkeleton } from '../../components/Skeletons';
import { ErrorState } from '../../components/EmptyState';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { adminApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { formatDate, money } from '../../utils/format';

const blank = { code: '', description: '', discountType: 'percent', discountValue: '', minOrderAmount: '', maxDiscountAmount: '', usageLimit: '', expiresAt: '' };

export default function Coupons() {
  useDocumentTitle('Manage coupons');
  const toast = useToast();
  const confirm = useConfirm();
  const { data, loading, error, reload } = useAsync(() => adminApi.coupons(), []);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const coupons = data?.data.coupons || [];

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!/^[A-Za-z0-9_-]{3,20}$/.test(form.code.trim())) errs.code = '3-20 letters, numbers, - or _';
    if (!(Number(form.discountValue) >= 1)) errs.discountValue = 'Enter a value of 1 or more';
    if (form.discountType === 'percent' && Number(form.discountValue) > 90) errs.discountValue = 'Percent cannot exceed 90';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await adminApi.createCoupon({ code: form.code.trim(), description: form.description.trim(), discountType: form.discountType, discountValue: Number(form.discountValue), minOrderAmount: Number(form.minOrderAmount) || 0, maxDiscountAmount: Number(form.maxDiscountAmount) || 0, usageLimit: Number(form.usageLimit) || 0, expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59`).toISOString() : undefined });
      toast.success('Coupon created'); setForm(blank); setOpen(false); reload();
    } catch (ex) { setErrors(ex.fieldErrors || {}); toast.error(ex.message); } finally { setBusy(false); }
  };
  const toggle = async (c) => { try { await adminApi.updateCoupon(c._id, { isActive: !c.isActive }); reload(); } catch (e) { toast.error(e.message); } };
  const remove = async (c) => {
    if (!(await confirm({ title: `Delete ${c.code}?`, message: 'Existing orders that used it are not affected.', confirmText: 'Delete coupon', danger: true }))) return;
    try { await adminApi.deleteCoupon(c._id); toast.success('Coupon deleted'); reload(); } catch (e) { toast.error(e.message); }
  };

  return (
    <>
      <div className="page-head"><h1>Coupons</h1>{!open && <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}><Icon name="plus" size={16} /> New coupon</button>}</div>
      {open && (
        <form className="card" onSubmit={save} noValidate style={{ marginBottom: 20 }}>
          <h3>New coupon</h3>
          <div className="form-grid">
            <TextField label="Code" value={form.code} onChange={set('code')} error={errors.code} autoCapitalize="characters" />
            <TextField label="Description (shown to staff)" value={form.description} onChange={set('description')} />
            <FormField label="Type">{(a) => <select className="select" value={form.discountType} onChange={set('discountType')} {...a}><option value="percent">Percentage off</option><option value="fixed">Fixed amount off (₹)</option></select>}</FormField>
            <TextField label={form.discountType === 'percent' ? 'Percent (1-90)' : 'Amount (₹)'} type="number" min="1" value={form.discountValue} onChange={set('discountValue')} error={errors.discountValue} />
            <TextField label="Minimum order (₹)" type="number" min="0" value={form.minOrderAmount} onChange={set('minOrderAmount')} />
            <TextField label="Maximum discount (₹, percent only)" type="number" min="0" value={form.maxDiscountAmount} onChange={set('maxDiscountAmount')} hint="0 or empty means no cap" />
            <TextField label="Usage limit" type="number" min="0" value={form.usageLimit} onChange={set('usageLimit')} hint="0 or empty means unlimited" />
            <TextField label="Expires on (optional)" type="date" value={form.expiresAt} onChange={set('expiresAt')} error={errors.expiresAt} />
          </div>
          <div className="row"><button type="submit" className="btn btn-primary" disabled={busy}>{busy && <span className="spinner" />} Create coupon</button><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button></div>
        </form>
      )}
      <div className="card card-flush">
        {loading && <TableSkeleton rows={3} />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {!loading && !error && (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Code</th><th>Discount</th><th>Min order</th><th>Used</th><th>Expires</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{coupons.length === 0 && <tr><td colSpan="7" className="muted">No coupons yet.</td></tr>}
              {coupons.map((c) => (
                <tr key={c._id}>
                  <td><strong>{c.code}</strong><div className="small muted">{c.description}</div></td>
                  <td>{c.discountType === 'percent' ? `${c.discountValue}%${c.maxDiscountAmount ? ` (max ${money(c.maxDiscountAmount)})` : ''}` : money(c.discountValue)}</td>
                  <td>{c.minOrderAmount ? money(c.minOrderAmount) : 'None'}</td>
                  <td>{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                  <td>{c.expiresAt ? formatDate(c.expiresAt) : 'Never'}</td>
                  <td><span className={`badge ${c.isActive ? 'badge-success' : ''}`}>{c.isActive ? 'Active' : 'Paused'}</span></td>
                  <td><div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}><button type="button" className="btn btn-secondary btn-sm" onClick={() => toggle(c)}>{c.isActive ? 'Pause' : 'Activate'}</button><button type="button" className="btn btn-outline-danger btn-sm" onClick={() => remove(c)} aria-label={`Delete ${c.code}`}><Icon name="trash" size={14} /></button></div></td>
                </tr>))}
            </tbody>
          </table></div>
        )}
      </div>
    </>
  );
}
