'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import { FiTrendingUp, FiTrendingDown, FiEdit3 } from 'react-icons/fi';

export default function InventoryPage() {
  const { apiFetch } = useApi();
  const [data, setData] = useState(null);
  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ type: 'increase', quantity: '', reason: '' });
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('all');

  useEffect(() => { loadInventory(); }, []);

  const loadInventory = async () => {
    try { const res = await apiFetch('/api/reports?type=inventory'); setData(res); } catch {}
  };

  const handleAdjust = async () => {
    if (!adjustForm.quantity || !adjustForm.reason) return toast.error('Fill all fields');
    setSaving(true);
    try {
      await apiFetch('/api/inventory/adjust', { method: 'POST', body: JSON.stringify({ productId: adjustModal._id, type: adjustForm.type, quantity: parseInt(adjustForm.quantity), reason: adjustForm.reason }) });
      toast.success('Stock adjusted!'); setAdjustModal(null); loadInventory();
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const displayList = tab === 'low' ? data?.lowStock : tab === 'out' ? data?.outOfStock : data?.inventory;

  return (
    <AppLayout>
      <div className="fade-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">Inventory</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>Total Value: ${data?.totalValue?.toFixed(2) || '0.00'}</p>
          </div>
        </div>

        <div className="grid-3" style={{ marginBottom: 20 }}>
          {[
            { label: 'Total Products', value: data?.inventory?.length || 0, color: 'var(--accent)' },
            { label: 'Low Stock', value: data?.lowStock?.length || 0, color: 'var(--warning)' },
            { label: 'Out of Stock', value: data?.outOfStock?.length || 0, color: 'var(--danger)' },
          ].map((s, i) => (
            <div key={i} className="stat-card">
              <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {[['all','All Stock'],['low','⚠️ Low Stock'],['out','🚫 Out of Stock']].map(([id, label]) => (
            <button key={id} className={`btn btn-sm ${tab === id ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Stock</th><th>Min Stock</th><th>Cost</th><th>Value</th><th>Status</th><th>Adjust</th></tr></thead>
            <tbody>
              {displayList?.map(p => {
                const isLow = p.stock <= p.minStock && p.stock > 0;
                const isOut = p.stock === 0;
                return (
                  <tr key={p._id}>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{p.sku}</td>
                    <td>{p.category?.name || '—'}</td>
                    <td style={{ fontWeight: 700, color: isOut ? 'var(--danger)' : isLow ? 'var(--warning)' : 'var(--success)' }}>{p.stock}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{p.minStock}</td>
                    <td style={{ color: 'var(--text-muted)' }}>${p.costPrice?.toFixed(2)}</td>
                    <td>${(p.stock * p.costPrice).toFixed(2)}</td>
                    <td>{isOut ? <span className="badge badge-danger">Out of Stock</span> : isLow ? <span className="badge badge-warning">Low Stock</span> : <span className="badge badge-success">In Stock</span>}</td>
                    <td><button className="btn btn-sm btn-secondary" onClick={() => { setAdjustModal(p); setAdjustForm({ type: 'increase', quantity: '', reason: '' }); }}><FiEdit3 size={13} /> Adjust</button></td>
                  </tr>
                );
              })}
              {!displayList?.length && <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No products found</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {adjustModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setAdjustModal(null)}>
          <div className="modal slide-up">
            <div className="modal-header">
              <div>
                <h3 style={{ fontFamily: 'Syne, sans-serif' }}>Adjust Stock</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: 2 }}>{adjustModal.name} · Current: {adjustModal.stock}</p>
              </div>
              <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setAdjustModal(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="input-group">
                <label>Adjustment Type</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[{ id: 'increase', label: '+ Increase', icon: FiTrendingUp }, { id: 'decrease', label: '− Decrease', icon: FiTrendingDown }, { id: 'set', label: '= Set to', icon: FiEdit3 }].map(t => (
                    <button key={t.id} className={`btn btn-sm ${adjustForm.type === t.id ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setAdjustForm({ ...adjustForm, type: t.id })}><t.icon size={13} /> {t.label}</button>
                  ))}
                </div>
              </div>
              <div className="input-group">
                <label>Quantity</label>
                <input type="number" className="input" value={adjustForm.quantity} onChange={e => setAdjustForm({ ...adjustForm, quantity: e.target.value })} placeholder="Enter quantity" min="0" />
              </div>
              <div className="input-group">
                <label>Reason</label>
                <select className="input" value={adjustForm.reason} onChange={e => setAdjustForm({ ...adjustForm, reason: e.target.value })}>
                  <option value="">Select reason</option>
                  {['Receiving new stock','Stock count correction','Damaged goods','Theft / loss','Return from customer','Transfer from another store','Other'].map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setAdjustModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdjust} disabled={saving}>{saving ? 'Saving...' : 'Apply Adjustment'}</button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
