import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import Img from '../../components/Img';
import Pagination from '../../components/Pagination';
import { FormField, TextField } from '../../components/FormField';
import { TableSkeleton } from '../../components/Skeletons';
import EmptyState, { ErrorState } from '../../components/EmptyState';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { categoryApi, productApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { money } from '../../utils/format';

const blank = { name: '', description: '', price: '', discountPrice: '', category: '', brand: '', sku: '', stock: '', images: '', tags: '', isFeatured: false };

function ProductForm({ product, categories, onDone, onCancel }) {
  const toast = useToast();
  const [form, setForm] = useState(product ? {
    name: product.name, description: product.description, price: product.price, discountPrice: product.discountPrice ?? '', category: product.category?._id || '',
    brand: product.brand || '', sku: product.sku, stock: product.stock, images: product.images.join('\n'), tags: (product.tags || []).join(', '), isFeatured: product.isFeatured,
  } : { ...blank, category: categories[0]?._id || '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const images = form.images.split('\n').map((s) => s.trim()).filter(Boolean);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Enter a product name';
    if (form.description.trim().length < 10) errs.description = 'Write at least 10 characters';
    if (!(Number(form.price) >= 1)) errs.price = 'Enter a price of 1 or more';
    if (form.discountPrice !== '' && !(Number(form.discountPrice) >= 1 && Number(form.discountPrice) < Number(form.price))) errs.discountPrice = 'Must be lower than the price';
    if (!form.category) errs.category = 'Choose a category';
    if (!/^[A-Za-z0-9_-]{3,30}$/.test(form.sku.trim())) errs.sku = '3-30 letters, numbers, - or _';
    if (form.stock === '' || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) errs.stock = 'Enter a whole number, 0 or more';
    if (!images.length) errs.images = 'Add at least one image URL';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const body = {
      name: form.name.trim(), description: form.description.trim(), price: Number(form.price), discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
      category: form.category, brand: form.brand.trim(), sku: form.sku.trim(), stock: Number(form.stock), images,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean), isFeatured: form.isFeatured,
    };
    setBusy(true);
    try {
      const r = product ? await productApi.update(product._id, body) : await productApi.create(body);
      toast.success(r.message); onDone();
    } catch (ex) { setErrors(ex.fieldErrors || {}); toast.error(ex.message); } finally { setBusy(false); }
  };

  return (
    <form className="card" onSubmit={submit} noValidate>
      <div className="row" style={{ justifyContent: 'space-between' }}><h3>{product ? `Edit: ${product.name}` : 'Add a product'}</h3><button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button></div>
      <div className="form-grid">
        <TextField label="Name" full value={form.name} onChange={set('name')} error={errors.name} />
        <FormField label="Description" full error={errors.description}>{(a) => <textarea className="textarea" value={form.description} onChange={set('description')} {...a} />}</FormField>
        <TextField label="Price (₹)" type="number" min="1" step="0.01" value={form.price} onChange={set('price')} error={errors.price} />
        <TextField label="Discount price (₹, optional)" type="number" min="1" step="0.01" value={form.discountPrice} onChange={set('discountPrice')} error={errors.discountPrice} hint="Leave empty for no discount" />
        <FormField label="Category" error={errors.category}>{(a) => <select className="select" value={form.category} onChange={set('category')} {...a}><option value="">Choose…</option>{categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>}</FormField>
        <TextField label="Brand" value={form.brand} onChange={set('brand')} error={errors.brand} />
        <TextField label="SKU" value={form.sku} onChange={set('sku')} error={errors.sku} />
        <TextField label="Stock quantity" type="number" min="0" step="1" value={form.stock} onChange={set('stock')} error={errors.stock} />
        <FormField label="Image URLs (one per line, up to 8)" full error={errors.images} hint="Use full https:// links or site paths such as /products/example-1.svg">{(a) => <textarea className="textarea" rows={4} value={form.images} onChange={set('images')} {...a} />}</FormField>
        {images.length > 0 && <div className="full row" style={{ marginBottom: 14 }}>{images.slice(0, 8).map((src, i) => <Img key={`${src}${i}`} src={src} alt={`Preview ${i + 1}`} className="thumb" />)}</div>}
        <TextField label="Tags (comma separated)" full value={form.tags} onChange={set('tags')} />
        <div className="field full"><label className="check"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Show in Featured</label></div>
      </div>
      <div className="row"><button type="submit" className="btn btn-primary" disabled={busy}>{busy && <span className="spinner" />} {product ? 'Save changes' : 'Create product'}</button><button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

export default function AdminProducts() {
  useDocumentTitle('Manage products');
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null | 'new' | product
  const dq = useDebounce(q.trim(), 300);
  useEffect(() => { setPage(1); }, [dq, category]);
  const cats = useAsync(() => categoryApi.list(), []);
  const { data, loading, error, reload } = useAsync(() => productApi.list({ q: dq || undefined, category: category || undefined, page, limit: 10, sort: 'newest' }), [dq, category, page]);
  const categories = cats.data?.data.categories || [];
  const products = data?.data.products || [];

  const remove = async (p) => {
    if (!(await confirm({ title: `Delete “${p.name}”?`, message: 'It will disappear from the shop, carts, wishlists and reviews. Past orders keep their own record of it.', confirmText: 'Delete product', danger: true }))) return;
    try { await productApi.remove(p._id); toast.success('Product deleted'); reload(); } catch (e) { toast.error(e.message); }
  };

  if (editing) return <><div className="page-head"><h1>Products</h1></div><ProductForm product={editing === 'new' ? null : editing} categories={categories} onCancel={() => setEditing(null)} onDone={() => { setEditing(null); reload(); }} /></>;

  return (
    <>
      <div className="page-head"><h1>Products</h1><button type="button" className="btn btn-primary" onClick={() => setEditing('new')} disabled={!categories.length}><Icon name="plus" size={16} /> Add product</button></div>
      {!categories.length && !cats.loading && <div className="alert alert-warning">Create a category first, then you can add products.</div>}
      <div className="card card-flush">
        <div className="toolbar">
          <div className="field" style={{ margin: 0, flex: 1, minWidth: 200 }}><label className="sr-only" htmlFor="ap-q">Search products</label><input id="ap-q" className="input" type="search" placeholder="Search name, SKU or brand" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="field" style={{ margin: 0 }}><label className="sr-only" htmlFor="ap-c">Category</label><select id="ap-c" className="select" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}</select></div>
        </div>
        {loading && <TableSkeleton />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {!loading && !error && products.length === 0 && <EmptyState icon="box" title="No products found">Try a different search or add a new product.</EmptyState>}
        {!loading && products.length > 0 && (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th className="num">Price</th><th className="num">Stock</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{products.map((p) => (
              <tr key={p._id}>
                <td><div className="row" style={{ flexWrap: 'nowrap' }}><Img src={p.images[0]} alt="" className="thumb" /><div><strong>{p.name}</strong>{p.isFeatured && <span className="badge badge-brand" style={{ marginLeft: 6 }}>Featured</span>}</div></div></td>
                <td>{p.sku}</td><td>{p.category?.name}</td>
                <td className="num">{money(p.finalPrice)}{p.discountPrice != null && <><br /><s className="small muted">{money(p.price)}</s></>}</td>
                <td className="num"><span className={`badge ${p.stock === 0 ? 'badge-danger' : p.stock <= 5 ? 'badge-warning' : 'badge-success'}`}>{p.stock}</span></td>
                <td><div className="row" style={{ flexWrap: 'nowrap', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}><Icon name="edit" size={14} /> Edit</button>
                  <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => remove(p)} aria-label={`Delete ${p.name}`}><Icon name="trash" size={14} /></button>
                </div></td>
              </tr>))}</tbody>
          </table></div>
        )}
      </div>
      <Pagination pagination={data?.pagination} onChange={setPage} />
    </>
  );
}
