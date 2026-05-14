'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { FiPlus, FiEdit2, FiTrash2, FiSearch, FiUser, FiPhone, FiMail, FiStar, FiEye } from 'react-icons/fi';

const emptyForm = { name: '', email: '', phone: '', address: '', notes: '', creditBalance: '0' };

export default function CustomersPage() {
  const { apiFetch } = useApi();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editCustomer, setEditCustomer] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadCustomers(); }, [search, page]);

  const loadCustomers = async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      const res = await apiFetch(`/api/customers?${params}`);
      setCustomers(res.customers); setTotal(res.total);
    } catch {}
  };

  const openAdd = () => { setEditCustomer(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (c) => {
    setEditCustomer(c);
    setForm({ name: c.name, email: c.email||'', phone: c.phone||'', address: c.address||'', notes: c.notes||'', creditBalance: c.creditBalance });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name) return toast.error('Name is required');
    setSaving(true);
    try {
      const payload = { ...form, creditBalance: parseFloat(form.creditBalance)||0 };
      if (editCustomer) {
        await apiFetch(`/api/customers/${editCustomer._id}`, { method:'PUT', body: JSON.stringify(payload) });
        toast.success('Customer updated');
      } else {
        await apiFetch('/api/customers', { method:'POST', body: JSON.stringify(payload) });
        toast.success('Customer added');
      }
      setShowModal(false); loadCustomers();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this customer?')) return;
    try { await apiFetch(`/api/customers/${id}`, { method:'DELETE' }); toast.success('Deleted'); loadCustomers(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <AppLayout>
      <div className="fade-in">
        <div className="page-header">
          <div><h1 className="page-title">Customers</h1><p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>{total} customers registered</p></div>
          <button className="btn btn-primary" onClick={openAdd}><FiPlus size={16} /> Add Customer</button>
        </div>

        <div className="card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div style={{ position: 'relative' }}>
            <FiSearch size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="input" style={{ paddingLeft: 36 }} placeholder="Search by name, email or phone..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr><th>Customer</th><th>Contact</th><th>Purchases</th><th>Total Spent</th><th>Credit</th><th>Loyalty Pts</th><th>Actions</th></tr></thead>
            <tbody>
              {customers.map(c => (
                <tr key={c._id}>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <div style={{ width:34, height:34, borderRadius:8, background:'var(--accent-light)', color:'var(--accent)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:'0.875rem', flexShrink:0 }}>
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight:600 }}>{c.name}</div>
                        {c.address && <div style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>{c.address}</div>}
                      </div>
                    </div>
                  </td>
                  <td>
                    {c.phone && <div style={{ display:'flex', alignItems:'center', gap:5, fontSize:'0.82rem', color:'var(--text-muted)' }}><FiPhone size={12}/> {c.phone}</div>}
                    {c.email && <div style={{ display:'flex', alignItems:'center', gap:5, fontSize:'0.82rem', color:'var(--text-muted)' }}><FiMail size={12}/> {c.email}</div>}
                  </td>
                  <td style={{ fontWeight:600 }}>{c.totalPurchases}</td>
                  <td style={{ fontWeight:600, color:'var(--accent)' }}>${c.totalSpent?.toFixed(2)}</td>
                  <td style={{ color: c.creditBalance>0 ? 'var(--warning)' : 'var(--text-muted)', fontWeight: c.creditBalance>0 ? 600 : 400 }}>
                    ${c.creditBalance?.toFixed(2)}
                  </td>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:4 }}>
                      <FiStar size={13} color="var(--warning)"/>
                      <span style={{ fontWeight:600 }}>{c.loyaltyPoints}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display:'flex', gap:6 }}>
                      <Link href={`/customers/${c._id}`} className="btn btn-sm btn-ghost" title="View Profile & History">
                        <FiEye size={13}/>
                      </Link>
                      <button className="btn btn-sm btn-secondary" onClick={() => openEdit(c)}><FiEdit2 size={13}/></button>
                      <button className="btn btn-sm btn-danger"    onClick={() => handleDelete(c._id)}><FiTrash2 size={13}/></button>
                    </div>
                  </td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign:'center', padding:40, color:'var(--text-muted)' }}>
                  <FiUser size={32} style={{ display:'block', margin:'0 auto 8px' }}/>No customers found
                </td></tr>
              )}
            </tbody>
          </table>
        </div>

        {Math.ceil(total/20) > 1 && (
          <div style={{ display:'flex', justifyContent:'center', gap:8, marginTop:16 }}>
            {Array.from({ length: Math.ceil(total/20) }, (_,i) => i+1).map(p => (
              <button key={p} className={`btn btn-sm ${page===p?'btn-primary':'btn-ghost'}`} onClick={() => setPage(p)}>{p}</button>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div className="modal slide-up">
            <div className="modal-header">
              <h3 style={{ fontFamily:'Syne, sans-serif' }}>{editCustomer ? 'Edit Customer' : 'Add Customer'}</h3>
              <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="grid-2" style={{ gap:14 }}>
                <div className="input-group" style={{ gridColumn:'1/-1' }}>
                  <label>Full Name *</label>
                  <input className="input" value={form.name} onChange={e => setForm({...form, name:e.target.value})} placeholder="John Doe"/>
                </div>
                <div className="input-group">
                  <label>Phone</label>
                  <input className="input" value={form.phone} onChange={e => setForm({...form, phone:e.target.value})} placeholder="+1 555 0123"/>
                </div>
                <div className="input-group">
                  <label>Email</label>
                  <input type="email" className="input" value={form.email} onChange={e => setForm({...form, email:e.target.value})} placeholder="john@example.com"/>
                </div>
                <div className="input-group" style={{ gridColumn:'1/-1' }}>
                  <label>Address</label>
                  <input className="input" value={form.address} onChange={e => setForm({...form, address:e.target.value})} placeholder="Street, City, State"/>
                </div>
                <div className="input-group">
                  <label>Credit Balance ($)</label>
                  <input type="number" className="input" value={form.creditBalance} onChange={e => setForm({...form, creditBalance:e.target.value})} placeholder="0.00"/>
                </div>
                <div className="input-group">
                  <label>Notes</label>
                  <input className="input" value={form.notes} onChange={e => setForm({...form, notes:e.target.value})} placeholder="Any special notes..."/>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : editCustomer ? 'Update' : 'Add Customer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
