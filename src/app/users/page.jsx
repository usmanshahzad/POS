'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import { FiPlus, FiEdit2, FiTrash2, FiUserCheck, FiShield } from 'react-icons/fi';

const ROLES = [
  { id: 'admin',   label: 'Admin',   desc: 'Full access to everything',          color: 'var(--danger)'  },
  { id: 'manager', label: 'Manager', desc: 'Reports, inventory, products',        color: 'var(--warning)' },
  { id: 'cashier', label: 'Cashier', desc: 'Sales and basic operations',          color: 'var(--accent2)' },
];

const PERMISSIONS = [
  'view_reports','manage_products','manage_inventory',
  'manage_customers','process_refunds','apply_discounts',
  'void_sales','manage_users','view_cost_price',
];

const emptyForm = { name: '', email: '', password: '', role: 'cashier', permissions: [] };

export default function UsersPage() {
  const { apiFetch } = useApi();
  const [users,      setUsers]      = useState([]);
  const [showModal,  setShowModal]  = useState(false);
  const [editUser,   setEditUser]   = useState(null);
  const [form,       setForm]       = useState(emptyForm);
  const [saving,     setSaving]     = useState(false);

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    try { const res = await apiFetch('/api/users'); setUsers(res.users); } catch {}
  };

  const openAdd  = () => { setEditUser(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (u) => {
    setEditUser(u);
    setForm({ name: u.name, email: u.email, password: '', role: u.role, permissions: u.permissions || [] });
    setShowModal(true);
  };

  const togglePerm = (p) => setForm(f => ({
    ...f,
    permissions: f.permissions.includes(p)
      ? f.permissions.filter(x => x !== p)
      : [...f.permissions, p],
  }));

  const handleSave = async () => {
    if (!form.name || !form.email) return toast.error('Name and email required');
    if (!editUser && !form.password) return toast.error('Password required for new users');
    setSaving(true);
    try {
      const payload = { name: form.name, email: form.email, role: form.role, permissions: form.permissions };
      if (form.password) payload.password = form.password;

      if (editUser) {
        await apiFetch(`/api/users/${editUser._id}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success('User updated');
      } else {
        await apiFetch('/api/users', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('User created');
      }
      setShowModal(false); loadUsers();
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Deactivate this user?')) return;
    try { await apiFetch(`/api/users/${id}`, { method: 'DELETE' }); toast.success('User deactivated'); loadUsers(); }
    catch (err) { toast.error(err.message); }
  };

  const roleColors = { admin: 'badge-danger', manager: 'badge-warning', cashier: 'badge-teal' };

  return (
    <AppLayout>
      <div className="fade-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">Users &amp; Roles</h1>
            <p style={{ color:'var(--text-muted)', fontSize:'0.875rem', marginTop:4 }}>{users.length} users registered</p>
          </div>
          <button className="btn btn-primary" onClick={openAdd}><FiPlus size={16}/> Add User</button>
        </div>

        {/* Role legend */}
        <div className="grid-3" style={{ marginBottom:20 }}>
          {ROLES.map(r => (
            <div key={r.id} className="card" style={{ borderLeft:`3px solid ${r.color}` }}>
              <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                <FiShield size={16} color={r.color}/>
                <span style={{ fontWeight:700, color:r.color }}>{r.label}</span>
              </div>
              <div style={{ fontSize:'0.82rem', color:'var(--text-muted)' }}>{r.desc}</div>
            </div>
          ))}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>User</th><th>Email</th><th>Role</th><th>Last Login</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id}>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <div style={{ width:34, height:34, borderRadius:8, background:'var(--accent-light)', color:'var(--accent)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:'0.875rem', flexShrink:0 }}>
                        {u.name?.charAt(0).toUpperCase()}
                      </div>
                      <span style={{ fontWeight:600 }}>{u.name}</span>
                    </div>
                  </td>
                  <td style={{ color:'var(--text-muted)' }}>{u.email}</td>
                  <td><span className={`badge ${roleColors[u.role]||'badge-accent'}`} style={{ textTransform:'capitalize' }}>{u.role}</span></td>
                  <td style={{ color:'var(--text-muted)', fontSize:'0.82rem' }}>{u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : 'Never'}</td>
                  <td><span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                  <td>
                    <div style={{ display:'flex', gap:6 }}>
                      <button className="btn btn-sm btn-secondary" onClick={() => openEdit(u)}><FiEdit2 size={13}/></button>
                      <button className="btn btn-sm btn-danger"    onClick={() => handleDelete(u._id)}><FiTrash2 size={13}/></button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign:'center', padding:40, color:'var(--text-muted)' }}>
                  <FiUserCheck size={32} style={{ display:'block', margin:'0 auto 8px' }}/>No users found
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal slide-up" style={{ maxWidth:560 }}>
            <div className="modal-header">
              <h3 style={{ fontFamily:'Syne, sans-serif' }}>{editUser ? 'Edit User' : 'Add User'}</h3>
              <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:14 }}>
              <div className="grid-2" style={{ gap:14 }}>
                <div className="input-group" style={{ gridColumn:'1/-1' }}>
                  <label>Full Name *</label>
                  <input className="input" value={form.name} onChange={e => setForm({...form, name:e.target.value})} placeholder="Jane Smith"/>
                </div>
                <div className="input-group">
                  <label>Email *</label>
                  <input type="email" className="input" value={form.email} onChange={e => setForm({...form, email:e.target.value})} placeholder="jane@store.com"/>
                </div>
                <div className="input-group">
                  <label>{editUser ? 'New Password (leave blank to keep)' : 'Password *'}</label>
                  <input type="password" className="input" value={form.password} onChange={e => setForm({...form, password:e.target.value})} placeholder="••••••••"/>
                </div>
                <div className="input-group" style={{ gridColumn:'1/-1' }}>
                  <label>Role</label>
                  <div style={{ display:'flex', gap:8 }}>
                    {ROLES.map(r => (
                      <button key={r.id} className={`btn btn-sm ${form.role === r.id ? 'btn-primary' : 'btn-ghost'}`}
                        onClick={() => setForm({...form, role:r.id})}>{r.label}</button>
                    ))}
                  </div>
                </div>
              </div>

              {form.role !== 'admin' && (
                <div>
                  <label style={{ display:'block', marginBottom:10 }}>Permissions</label>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                    {PERMISSIONS.map(p => (
                      <label key={p} style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer', padding:'8px 10px', borderRadius:8, fontSize:'0.82rem', background: form.permissions.includes(p) ? 'var(--accent-light)' : 'var(--bg)', border:`1px solid ${form.permissions.includes(p) ? 'var(--accent)' : 'var(--border)'}`, textTransform:'none', letterSpacing:'normal', fontWeight:400, color: form.permissions.includes(p) ? 'var(--accent)' : 'var(--text-muted)' }}>
                        <input type="checkbox" checked={form.permissions.includes(p)} onChange={() => togglePerm(p)} style={{ accentColor:'var(--accent)' }}/>
                        {p.replace(/_/g,' ')}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : editUser ? 'Update User' : 'Create User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
