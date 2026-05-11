'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import { FiPlus, FiTruck, FiTrash2, FiPlusCircle } from 'react-icons/fi';

export default function PurchaseOrdersPage() {
  const { apiFetch } = useApi();
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [form, setForm] = useState({ supplier: '', expectedDate: '', notes: '', items: [] });
  const [supplierForm, setSupplierForm] = useState({ name: '', contactPerson: '', email: '', phone: '', address: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadOrders(); loadSuppliers(); loadProducts(); }, []);

  const loadOrders = async () => { try { const res = await apiFetch('/api/purchase-orders'); setOrders(res.orders); } catch {} };
  const loadSuppliers = async () => { try { const res = await apiFetch('/api/suppliers'); setSuppliers(res.suppliers); } catch {} };
  const loadProducts = async () => { try { const res = await apiFetch('/api/products?limit=200'); setProducts(res.products); } catch {} };

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { product: '', productName: '', quantity: 1, unitCost: 0, total: 0 }] }));

  const updateItem = (i, field, value) => {
    setForm(f => {
      const items = [...f.items];
      items[i] = { ...items[i], [field]: value };
      if (field === 'product') { const prod = products.find(p => p._id === value); if (prod) { items[i].productName = prod.name; items[i].unitCost = prod.costPrice; } }
      items[i].total = (parseFloat(items[i].quantity)||0) * (parseFloat(items[i].unitCost)||0);
      return { ...f, items };
    });
  };

  const removeItem = (i) => setForm(f => ({ ...f, items: f.items.filter((_,idx) => idx !== i) }));
  const totalAmount = form.items.reduce((s, i) => s + (i.total||0), 0);

  const handleSave = async () => {
    if (!form.supplier) return toast.error('Select a supplier');
    if (form.items.length === 0) return toast.error('Add at least one item');
    if (form.items.some(i => !i.product)) return toast.error('Select a product for each item');
    setSaving(true);
    try {
      await apiFetch('/api/purchase-orders', { method: 'POST', body: JSON.stringify({ ...form, totalAmount }) });
      toast.success('Purchase order created!'); setShowModal(false); setForm({ supplier: '', expectedDate: '', notes: '', items: [] }); loadOrders();
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const handleAddSupplier = async () => {
    if (!supplierForm.name) return toast.error('Supplier name required');
    setSaving(true);
    try {
      await apiFetch('/api/suppliers', { method: 'POST', body: JSON.stringify(supplierForm) });
      toast.success('Supplier added!'); setShowSupplierModal(false); setSupplierForm({ name: '', contactPerson: '', email: '', phone: '', address: '' }); loadSuppliers();
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const statusColor = { draft: 'badge-accent', ordered: 'badge-warning', partial: 'badge-teal', received: 'badge-success', cancelled: 'badge-danger' };

  return (
    <AppLayout>
      <div className="fade-in">
        <div className="page-header">
          <div><h1 className="page-title">Purchase Orders</h1><p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>{orders.length} purchase orders</p></div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-ghost" onClick={() => setShowSupplierModal(true)}><FiPlusCircle size={15} /> Add Supplier</button>
            <button className="btn btn-primary" onClick={() => { setShowModal(true); setForm({ supplier: '', expectedDate: '', notes: '', items: [] }); }}><FiPlus size={16} /> New PO</button>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr><th>PO Number</th><th>Supplier</th><th>Items</th><th>Total</th><th>Expected</th><th>Status</th><th>Created</th></tr></thead>
            <tbody>
              {orders.map(o => (
                <tr key={o._id}>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'var(--accent)' }}>{o.poNumber}</td>
                  <td style={{ fontWeight: 600 }}>{o.supplier?.name}</td>
                  <td>{o.items?.length} item(s)</td>
                  <td style={{ fontWeight: 700 }}>${o.totalAmount?.toFixed(2)}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{o.expectedDate ? new Date(o.expectedDate).toLocaleDateString() : '—'}</td>
                  <td><span className={`badge ${statusColor[o.status]||'badge-accent'}`} style={{ textTransform: 'capitalize' }}>{o.status}</span></td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{new Date(o.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}><FiTruck size={28} style={{ display: 'block', margin: '0 auto 8px' }} />No purchase orders yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal slide-up" style={{ maxWidth: 700 }}>
            <div className="modal-header"><h3 style={{ fontFamily: 'Syne, sans-serif' }}>New Purchase Order</h3><button className="btn btn-icon btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="grid-2" style={{ gap: 14 }}>
                <div className="input-group"><label>Supplier *</label><select className="input" value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })}><option value="">Select supplier</option>{suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select></div>
                <div className="input-group"><label>Expected Delivery</label><input type="date" className="input" value={form.expectedDate} onChange={e => setForm({ ...form, expectedDate: e.target.value })} /></div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <label>Order Items</label>
                  <button className="btn btn-sm btn-secondary" onClick={addItem}><FiPlus size={13} /> Add Item</button>
                </div>
                {form.items.map((item, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 80px 100px 80px 36px', gap: 8, marginBottom: 8, alignItems: 'end' }}>
                    <div className="input-group" style={{ margin: 0 }}>{i===0&&<label>Product</label>}<select className="input" value={item.product} onChange={e => updateItem(i,'product',e.target.value)}><option value="">Select product</option>{products.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}</select></div>
                    <div className="input-group" style={{ margin: 0 }}>{i===0&&<label>Qty</label>}<input type="number" className="input" min="1" value={item.quantity} onChange={e => updateItem(i,'quantity',e.target.value)} /></div>
                    <div className="input-group" style={{ margin: 0 }}>{i===0&&<label>Unit Cost</label>}<input type="number" className="input" min="0" step="0.01" value={item.unitCost} onChange={e => updateItem(i,'unitCost',e.target.value)} /></div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{i===0&&<label>Total</label>}<div style={{ height: 40, display: 'flex', alignItems: 'center', fontWeight: 700, color: 'var(--accent)', fontSize: '0.9rem' }}>${item.total?.toFixed(2)}</div></div>
                    <button className="btn btn-icon btn-sm btn-danger" style={{ height: 40 }} onClick={() => removeItem(i)}><FiTrash2 size={13} /></button>
                  </div>
                ))}
                {form.items.length === 0 && <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', background: 'var(--bg)', borderRadius: 10, fontSize: '0.875rem' }}>Click "Add Item" to add products</div>}
              </div>
              {form.items.length > 0 && <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12, padding: '10px 14px', background: 'var(--accent-light)', borderRadius: 10 }}><span style={{ color: 'var(--text-muted)' }}>Order Total:</span><span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: '1.2rem', color: 'var(--accent)' }}>${totalAmount.toFixed(2)}</span></div>}
              <div className="input-group"><label>Notes</label><textarea className="input" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes..." /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Creating...' : 'Create Purchase Order'}</button></div>
          </div>
        </div>
      )}

      {showSupplierModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowSupplierModal(false)}>
          <div className="modal slide-up">
            <div className="modal-header"><h3 style={{ fontFamily: 'Syne, sans-serif' }}>Add Supplier</h3><button className="btn btn-icon btn-ghost btn-sm" onClick={() => setShowSupplierModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="grid-2" style={{ gap: 14 }}>
                <div className="input-group" style={{ gridColumn: '1/-1' }}><label>Company Name *</label><input className="input" value={supplierForm.name} onChange={e => setSupplierForm({ ...supplierForm, name: e.target.value })} placeholder="ABC Distributors" /></div>
                <div className="input-group"><label>Contact Person</label><input className="input" value={supplierForm.contactPerson} onChange={e => setSupplierForm({ ...supplierForm, contactPerson: e.target.value })} /></div>
                <div className="input-group"><label>Phone</label><input className="input" value={supplierForm.phone} onChange={e => setSupplierForm({ ...supplierForm, phone: e.target.value })} /></div>
                <div className="input-group"><label>Email</label><input type="email" className="input" value={supplierForm.email} onChange={e => setSupplierForm({ ...supplierForm, email: e.target.value })} /></div>
                <div className="input-group"><label>Address</label><input className="input" value={supplierForm.address} onChange={e => setSupplierForm({ ...supplierForm, address: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-ghost" onClick={() => setShowSupplierModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleAddSupplier} disabled={saving}>{saving ? 'Saving...' : 'Add Supplier'}</button></div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
