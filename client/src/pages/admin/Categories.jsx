import { useState } from 'react';
import Icon from '../../components/Icon';
import { TextField } from '../../components/FormField';
import { TableSkeleton } from '../../components/Skeletons';
import { ErrorState } from '../../components/EmptyState';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { categoryApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

export default function Categories() {
  useDocumentTitle('Manage categories');
  const toast = useToast();
  const confirm = useConfirm();
  const { data, loading, error, reload } = useAsync(() => categoryApi.list(), []);
  const [editing, setEditing] = useState(null); // null | 'new' | category
  const [form, setForm] = useState({ name: '', description: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const cats = data?.data.categories || [];

  const open = (c) => { setErrors({}); setForm(c ? { name: c.name, description: c.description || '' } : { name: '', description: '' }); setEditing(c || 'new'); };
  const save = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setErrors({ name: 'Enter a category name' });
    setBusy(true);
    try {
      if (editing === 'new') await categoryApi.create({ name: form.name.trim(), description: form.description.trim() }); else await categoryApi.update(editing._id, { name: form.name.trim(), description: form.description.trim() });
      toast.success('Category saved'); setEditing(null); reload();
    } catch (ex) { setErrors(ex.fieldErrors || { name: ex.message }); } finally { setBusy(false); }
    return undefined;
  };
  const remove = async (c) => {
    if (!(await confirm({ title: `Delete “${c.name}”?`, message: 'This only works when no products use the category.', confirmText: 'Delete category', danger: true }))) return;
    try { await categoryApi.remove(c._id); toast.success('Category deleted'); reload(); } catch (ex) { toast.error(ex.message); }
  };

  return (
    <>
      <div className="page-head"><h1>Categories</h1>{!editing && <button type="button" className="btn btn-primary" onClick={() => open(null)}><Icon name="plus" size={16} /> Add category</button>}</div>
      {editing && (
        <form className="card" onSubmit={save} noValidate style={{ marginBottom: 20, maxWidth: 560 }}>
          <h3>{editing === 'new' ? 'New category' : `Edit ${editing.name}`}</h3>
          <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
          <TextField label="Description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} error={errors.description} />
          <div className="row"><button type="submit" className="btn btn-primary" disabled={busy}>{busy && <span className="spinner" />} Save category</button><button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button></div>
        </form>
      )}
      <div className="card card-flush">
        {loading && <TableSkeleton rows={4} />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {!loading && !error && (
          <div className="table-wrap"><table className="table"><thead><tr><th>Name</th><th>Slug</th><th className="num">Products</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{cats.map((c) => (
              <tr key={c._id}><td><strong>{c.name}</strong><div className="small muted">{c.description}</div></td><td>{c.slug}</td><td className="num">{c.productCount}</td>
                <td><div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}><button type="button" className="btn btn-secondary btn-sm" onClick={() => open(c)}><Icon name="edit" size={14} /> Edit</button><button type="button" className="btn btn-outline-danger btn-sm" onClick={() => remove(c)} aria-label={`Delete ${c.name}`}><Icon name="trash" size={14} /></button></div></td></tr>
            ))}</tbody></table></div>
        )}
      </div>
    </>
  );
}
