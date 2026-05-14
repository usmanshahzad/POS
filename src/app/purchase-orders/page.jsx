'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import { FiPlus, FiTruck, FiTrash2, FiPlusCircle, FiPackage, FiCheck } from 'react-icons/fi';

const STATUS_COLORS = { draft:'badge-accent', ordered:'badge-warning', partial:'badge-teal', received:'badge-success', cancelled:'badge-danger' };

export default function PurchaseOrdersPage() {
  const { apiFetch } = useApi();
  const [orders,           setOrders]           = useState([]);
  const [suppliers,        setSuppliers]        = useState([]);
  const [products,         setProducts]         = useState([]);
  const [showCreateModal,  setShowCreateModal]  = useState(false);
  const [showSupModal,     setShowSupModal]     = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [receiveOrder,     setReceiveOrder]     = useState(null);
  const [receiveItems,     setReceiveItems]     = useState([]);
  const [form,  setForm]  = useState({ supplier:'', expectedDate:'', notes:'', items:[] });
  const [supForm, setSupForm] = useState({ name:'', contactPerson:'', email:'', phone:'', address:'' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    try {
      const [o, s, p] = await Promise.all([
        apiFetch('/api/purchase-orders'),
        apiFetch('/api/suppliers'),
        apiFetch('/api/products?limit=200'),
      ]);
      setOrders(o.orders); setSuppliers(s.suppliers); setProducts(p.products);
    } catch {}
  };

  /* ---- Create PO ---- */
  const addItem    = () => setForm(f => ({ ...f, items: [...f.items, { product:'', productName:'', quantity:1, unitCost:0, total:0 }] }));
  const removeItem = (i) => setForm(f => ({ ...f, items: f.items.filter((_,idx) => idx!==i) }));
  const updateItem = (i, field, value) => {
    setForm(f => {
      const items = [...f.items];
      items[i] = { ...items[i], [field]: value };
      if (field === 'product') {
        const prod = products.find(p => p._id === value);
        if (prod) { items[i].productName = prod.name; items[i].unitCost = prod.costPrice; }
      }
      items[i].total = (parseFloat(items[i].quantity)||0) * (parseFloat(items[i].unitCost)||0);
      return { ...f, items };
    });
  };
  const poTotal = form.items.reduce((s,i) => s + (i.total||0), 0);

  const handleCreate = async () => {
    if (!form.supplier)       return toast.error('Select a supplier');
    if (!form.items.length)   return toast.error('Add at least one item');
    if (form.items.some(i => !i.product)) return toast.error('Select a product for every item');
    setSaving(true);
    try {
      await apiFetch('/api/purchase-orders', { method:'POST', body: JSON.stringify({ ...form, totalAmount: poTotal }) });
      toast.success('Purchase order created!');
      setShowCreateModal(false); setForm({ supplier:'', expectedDate:'', notes:'', items:[] }); loadAll();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  /* ---- Add Supplier ---- */
  const handleAddSupplier = async () => {
    if (!supForm.name) return toast.error('Supplier name required');
    setSaving(true);
    try {
      await apiFetch('/api/suppliers', { method:'POST', body: JSON.stringify(supForm) });
      toast.success('Supplier added!');
      setShowSupModal(false); setSupForm({ name:'', contactPerson:'', email:'', phone:'', address:'' }); loadAll();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  /* ---- Update Status ---- */
  const updateStatus = async (orderId, status) => {
    try {
      await apiFetch(`/api/purchase-orders/${orderId}`, { method:'PUT', body: JSON.stringify({ status }) });
      toast.success(`Status → ${status}`); loadAll();
    } catch (e) { toast.error(e.message); }
  };

  const handleDelete = async (orderId) => {
    if (!confirm('Delete this purchase order?')) return;
    try { await apiFetch(`/api/purchase-orders/${orderId}`, { method:'DELETE' }); toast.success('Deleted'); loadAll(); }
    catch (e) { toast.error(e.message); }
  };

  /* ---- Receive Stock ---- */
  const openReceive = (order) => {
    setReceiveOrder(order);
    setReceiveItems(order.items.map(i => ({ ...i, newReceived: i.receivedQuantity || 0 })));
    setShowReceiveModal(true);
  };

  const handleReceive = async () => {
    setSaving(true);
    try {
      await apiFetch(`/api/purchase-orders/${receiveOrder._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          receivedItems: receiveItems.map(i => ({ itemId: i._id, receivedQuantity: parseInt(i.newReceived)||0 })),
        }),
      });
      toast.success('Stock added to inventory!');
      setShowReceiveModal(false); loadAll();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  return (
    <AppLayout>
      <div className="fade-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">Purchase Orders</h1>
            <p style={{ color:'var(--text-muted)', fontSize:'0.875rem', marginTop:4 }}>{orders.length} purchase orders</p>
          </div>
          <div style={{ display:'flex', gap:10 }}>
            <button className="btn btn-ghost" onClick={() => setShowSupModal(true)}><FiPlusCircle size={15}/> Add Supplier</button>
            <button className="btn btn-primary" onClick={() => { setShowCreateModal(true); setForm({ supplier:'', expectedDate:'', notes:'', items:[] }); }}>
              <FiPlus size={16}/> New PO
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>PO #</th><th>Supplier</th><th>Items</th><th>Total</th><th>Expected</th><th>Status</th><th>Change Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o._id}>
                  <td style={{ fontFamily:'monospace', fontSize:'0.82rem', color:'var(--accent)', fontWeight:600 }}>{o.poNumber}</td>
                  <td style={{ fontWeight:600 }}>{o.supplier?.name}</td>
                  <td style={{ textAlign:'center' }}>{o.items?.length}</td>
                  <td style={{ fontWeight:700 }}>${o.totalAmount?.toFixed(2)}</td>
                  <td style={{ color:'var(--text-muted)', fontSize:'0.82rem' }}>{o.expectedDate ? new Date(o.expectedDate).toLocaleDateString() : '—'}</td>
                  <td><span className={`badge ${STATUS_COLORS[o.status]||'badge-accent'}`} style={{ textTransform:'capitalize' }}>{o.status}</span></td>
                  <td>
                    {o.status !== 'received' && o.status !== 'cancelled' && (
                      <div style={{ display:'flex', gap:4', flexWrap:'wrap' }}>
                        {o.status === 'draft'    && <button className="btn btn-sm btn-ghost" style={{ fontSize:'0.72rem' }} onClick={() => updateStatus(o._id,'ordered')}>→ Ordered</button>}
                        {o.status === 'ordered'  && <button className="btn btn-sm btn-ghost" style={{ fontSize:'0.72rem' }} onClick={() => openReceive(o)}>→ Receive Stock</button>}
                        {o.status === 'partial'  && <button className="btn btn-sm btn-ghost" style={{ fontSize:'0.72rem' }} onClick={() => openReceive(o)}>→ Receive More</button>}
                        <button className="btn btn-sm btn-ghost" style={{ fontSize:'0.72rem', color:'var(--danger)' }} onClick={() => updateStatus(o._id,'cancelled')}>→ Cancel</button>
                      </div>
                    )}
                  </td>
                  <td>
                    <div style={{ display:'flex', gap:6 }}>
                      {(o.status==='ordered'||o.status==='partial') && (
                        <button className="btn btn-sm btn-success" onClick={() => openReceive(o)} title="Receive Stock">
                          <FiPackage size={13}/> Receive
                        </button>
                      )}
                      {o.status !== 'received' && (
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(o._id)}><FiTrash2 size={13}/></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={8} style={{ textAlign:'center', padding:40, color:'var(--text-muted)' }}>
                  <FiTruck size={28} style={{ display:'block', margin:'0 auto 8px' }}/>No purchase orders yet
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Create PO Modal ── */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setShowCreateModal(false)}>
          <div className="modal slide-up" style={{ maxWidth:700 }}>
            <div className="modal-header">
              <h3 style={{ fontFamily:'Syne, sans-serif' }}>New Purchase Order</h3>
              <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div className="grid-2" style={{ gap:14 }}>
                <div className="input-group">
                  <label>Supplier *</label>
                  <select className="input" value={form.supplier} onChange={e => setForm({...form, supplier:e.target.value})}>
                    <option value="">Select supplier</option>
                    {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>Expected Delivery Date</label>
                  <input type="date" className="input" value={form.expectedDate} onChange={e => setForm({...form, expectedDate:e.target.value})}/>
                </div>
              </div>

              <div>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
                  <label>Order Items</label>
                  <button className="btn btn-sm btn-secondary" onClick={addItem}><FiPlus size={13}/> Add Item</button>
                </div>
                {form.items.map((item,i) => (
                  <div key={i} style={{ display:'grid', gridTemplateColumns:'2fr 80px 100px 80px 36px', gap:8, marginBottom:8, alignItems:'end' }}>
                    <div className="input-group" style={{ margin:0 }}>
                      {i===0&&<label>Product</label>}
                      <select className="input" value={item.product} onChange={e => updateItem(i,'product',e.target.value)}>
                        <option value="">Select product</option>
                        {products.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
                      </select>
                    </div>
                    <div className="input-group" style={{ margin:0 }}>
                      {i===0&&<label>Qty</label>}
                      <input type="number" className="input" min="1" value={item.quantity} onChange={e => updateItem(i,'quantity',e.target.value)}/>
                    </div>
                    <div className="input-group" style={{ margin:0 }}>
                      {i===0&&<label>Unit Cost</label>}
                      <input type="number" className="input" min="0" step="0.01" value={item.unitCost} onChange={e => updateItem(i,'unitCost',e.target.value)}/>
                    </div>
                    <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                      {i===0&&<label>Total</label>}
                      <div style={{ height:40, display:'flex', alignItems:'center', fontWeight:700, color:'var(--accent)' }}>${item.total?.toFixed(2)}</div>
                    </div>
                    <button className="btn btn-icon btn-sm btn-danger" style={{ height:40 }} onClick={() => removeItem(i)}><FiTrash2 size={13}/></button>
                  </div>
                ))}
                {form.items.length===0 && (
                  <div style={{ textAlign:'center', padding:20, color:'var(--text-muted)', background:'var(--bg)', borderRadius:10, fontSize:'0.875rem' }}>
                    Click "Add Item" to add products to this order
                  </div>
                )}
              </div>

              {form.items.length > 0 && (
                <div style={{ display:'flex', justifyContent:'flex-end', alignItems:'center', gap:12, padding:'10px 14px', background:'var(--accent-light)', borderRadius:10 }}>
                  <span style={{ color:'var(--text-muted)' }}>Order Total:</span>
                  <span style={{ fontFamily:'Syne, sans-serif', fontWeight:800, fontSize:'1.2rem', color:'var(--accent)' }}>${poTotal.toFixed(2)}</span>
                </div>
              )}

              <div className="input-group">
                <label>Notes</label>
                <textarea className="input" rows={2} value={form.notes} onChange={e => setForm({...form, notes:e.target.value})} placeholder="Optional notes..."/>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Creating...' : 'Create Purchase Order'}</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Add Supplier Modal ── */}
      {showSupModal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setShowSupModal(false)}>
          <div className="modal slide-up">
            <div className="modal-header">
              <h3 style={{ fontFamily:'Syne, sans-serif' }}>Add Supplier</h3>
              <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setShowSupModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="grid-2" style={{ gap:14 }}>
                <div className="input-group" style={{ gridColumn:'1/-1' }}>
                  <label>Company Name *</label>
                  <input className="input" value={supForm.name} onChange={e => setSupForm({...supForm,name:e.target.value})} placeholder="ABC Distributors"/>
                </div>
                <div className="input-group"><label>Contact Person</label><input className="input" value={supForm.contactPerson} onChange={e => setSupForm({...supForm,contactPerson:e.target.value})}/></div>
                <div className="input-group"><label>Phone</label><input className="input" value={supForm.phone} onChange={e => setSupForm({...supForm,phone:e.target.value})}/></div>
                <div className="input-group"><label>Email</label><input type="email" className="input" value={supForm.email} onChange={e => setSupForm({...supForm,email:e.target.value})}/></div>
                <div className="input-group"><label>Address</label><input className="input" value={supForm.address} onChange={e => setSupForm({...supForm,address:e.target.value})}/></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowSupModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddSupplier} disabled={saving}>{saving ? 'Saving...' : 'Add Supplier'}</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Receive Stock Modal ── */}
      {showReceiveModal && receiveOrder && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setShowReceiveModal(false)}>
          <div className="modal slide-up" style={{ maxWidth:640 }}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontFamily:'Syne, sans-serif' }}>Receive Stock</h3>
                <p style={{ color:'var(--text-muted)', fontSize:'0.8rem', marginTop:2 }}>PO: {receiveOrder.poNumber} — {receiveOrder.supplier?.name}</p>
              </div>
              <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setShowReceiveModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ color:'var(--text-muted)', fontSize:'0.83rem', marginBottom:16 }}>
                Enter the quantity received for each item. Stock will be added to inventory automatically and a stock adjustment log will be created.
              </p>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th style={{ textAlign:'center' }}>Ordered</th>
                      <th style={{ textAlign:'center' }}>Previously Received</th>
                      <th style={{ textAlign:'center' }}>Receiving Now</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receiveItems.map((item,i) => {
                      const remaining = item.quantity - (item.receivedQuantity||0);
                      return (
                        <tr key={i}>
                          <td style={{ fontWeight:600 }}>{item.productName}</td>
                          <td style={{ textAlign:'center' }}>{item.quantity}</td>
                          <td style={{ textAlign:'center', color:'var(--text-muted)' }}>{item.receivedQuantity||0}</td>
                          <td style={{ textAlign:'center' }}>
                            <input
                              type="number" className="input" min="0" max={item.quantity}
                              style={{ width:80, textAlign:'center' }}
                              value={item.newReceived}
                              onChange={e => {
                                const val = Math.min(parseInt(e.target.value)||0, item.quantity);
                                setReceiveItems(prev => prev.map((it,idx) => idx===i ? {...it, newReceived:val} : it));
                              }}
                            />
                            {remaining > 0 && (
                              <div style={{ fontSize:'0.72rem', color:'var(--warning)', marginTop:2 }}>{remaining} remaining</div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop:16, padding:'12px 14px', background:'var(--success-light)', borderRadius:10, border:'1px solid var(--success)' }}>
                <div style={{ fontSize:'0.83rem', color:'var(--success)', fontWeight:600 }}>
                  ✅ Quantities entered will be added to product inventory automatically
                </div>
                <div style={{ fontSize:'0.78rem', color:'var(--success)', marginTop:4, opacity:0.85 }}>
                  A stock adjustment log entry will be created for audit purposes
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowReceiveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleReceive} disabled={saving}>
                <FiCheck size={15}/>{saving ? 'Updating...' : 'Confirm Receipt & Add to Inventory'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
