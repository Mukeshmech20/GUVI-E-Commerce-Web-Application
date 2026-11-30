import { useEffect, useState } from 'react';
import Pagination from '../../components/Pagination';
import EmptyState, { ErrorState } from '../../components/EmptyState';
import { TableSkeleton } from '../../components/Skeletons';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { adminApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { formatDate } from '../../utils/format';

export default function Users() {
  useDocumentTitle('Manage users');
  const { user: me } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const dq = useDebounce(q.trim(), 300);
  useEffect(() => setPage(1), [dq, role]);
  const { data, loading, error, reload } = useAsync(() => adminApi.users({ page, q: dq || undefined, role: role || undefined, limit: 10 }), [page, dq, role]);
  const users = data?.data.users || [];

  const change = async (u, body, title, message) => {
    if (!(await confirm({ title, message, confirmText: 'Yes, continue', cancelText: 'Cancel', danger: body.isActive === false }))) return;
    try { await adminApi.updateUser(u._id, body); toast.success('User updated'); reload(); } catch (e) { toast.error(e.message); }
  };

  return (
    <>
      <div className="page-head"><h1>Users</h1></div>
      <div className="card card-flush">
        <div className="toolbar">
          <div className="field" style={{ margin: 0, flex: 1, minWidth: 200 }}><label className="sr-only" htmlFor="au-q">Search users</label><input id="au-q" className="input" type="search" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="field" style={{ margin: 0 }}><label className="sr-only" htmlFor="au-r">Role</label><select id="au-r" className="select" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option><option value="user">Customers</option><option value="admin">Admins</option></select></div>
        </div>
        {loading && <TableSkeleton />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {!loading && !error && users.length === 0 && <EmptyState icon="users" title="No users found">Try a different search.</EmptyState>}
        {!loading && users.length > 0 && (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{users.map((u) => {
              const self = u._id === me._id;
              return (
                <tr key={u._id}>
                  <td><strong>{u.name}</strong>{self && <span className="badge" style={{ marginLeft: 6 }}>You</span>}<div className="small muted">{u.email}</div></td>
                  <td><span className={`badge ${u.role === 'admin' ? 'badge-brand' : ''}`}>{u.role === 'admin' ? 'Admin' : 'Customer'}</span></td>
                  <td><span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>{u.isActive ? 'Active' : 'Deactivated'}</span></td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td><div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                    <button type="button" className="btn btn-secondary btn-sm" disabled={self} onClick={() => change(u, { role: u.role === 'admin' ? 'user' : 'admin' }, u.role === 'admin' ? `Remove admin access for ${u.name}?` : `Make ${u.name} an admin?`, u.role === 'admin' ? 'They will lose access to the admin area.' : 'Admins can manage products, orders and users.')}>{u.role === 'admin' ? 'Make customer' : 'Make admin'}</button>
                    <button type="button" className={`btn btn-sm ${u.isActive ? 'btn-outline-danger' : 'btn-secondary'}`} disabled={self} onClick={() => change(u, { isActive: !u.isActive }, u.isActive ? `Deactivate ${u.name}?` : `Reactivate ${u.name}?`, u.isActive ? 'They will not be able to log in until reactivated.' : 'They will be able to log in again.')}>{u.isActive ? 'Deactivate' : 'Reactivate'}</button>
                  </div></td>
                </tr>);
            })}</tbody>
          </table></div>
        )}
      </div>
      <Pagination pagination={data?.pagination} onChange={setPage} />
    </>
  );
}
