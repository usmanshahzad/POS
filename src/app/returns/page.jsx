'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import { FiSearch, FiRefreshCw, FiPlus, FiCheck } from 'react-icons/fi';

export default function ReturnsPage() {
  const { apiFetch } = useApi();
  const [returns, setReturns] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [foundSale, setFoundSale] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [refundMethod, setRefundMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadReturns(); }, []);

  const loadReturns = async () => {
    try { const res = await apiFetch('/api/returns'); setReturns(res.returns); } catch {}
  };

  const searchInvoice = async () => {
    if (!invoiceSearch.trim()) return toast.error('Enter an invoice number');
    try {
      const res = await apiFetch(`/api/sales?search=${invoiceSearch}`);
      const sale = res.sales?.find(s => s.invoiceNumber.toLowerCase().includes(invoiceSearch.toLowerCase()));
      if (!sale) return toast.error('Invoice not found');
      if (sale.status === 'refunded') return toast.error('Already refunded');
      setFoundSale(sale);
      setSelectedItems(sale.items.map(item => ({ ...item, returnQty: 0, reason: '', selected: false })));
    } catch (err) { toast.error(err.message); }
  };

  const handleReturn = async () => {
    const itemsToReturn = selectedItems.filter(i => i.selected && i.returnQty > 0);
    if (itemsToReturn.length === 0) return toast.error('Select items and quantities to return');
    setSaving(true);
    try {
      await apiFetch('/api/returns', { method: 'POST', body: JSON.stringify({ saleId: foundSale._id, items: itemsToReturn.map(i => ({ product: i.product, productName: i.productName, quantity: parseInt(i.returnQty), unitPrice: i.unitPrice, reason: i.reason })), refundMethod, notes }) });
      toast.success('Return processed!'); setShowModal(false); setFoundSale(null); setInvoiceSearch(''); loadReturns();
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const refundTotal = selectedItems.filter(i => i.selected && i.returnQty > 0).reduce((sum, i) => sum + i.unitPrice * parseInt(i.returnQty || 0), 0);

  return (
    <AppLayout>
      <div className="fade-in">
        <div className="page-header">
          <div><h1 className="page-title">Returns & Refunds</h1><p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>{returns.length} returns processed</p></div>
          <button className="btn btn-primary" onClick={() => { setShowModal(true); setFoundSale(null); setInvoiceSearch(''); }}><FiPlus size={16} /> Process Return</button>
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr><th>Return #</th><th>Original Invoice</th><th>Customer</th><th>Items</th><th>Refund</th><th>Method</th><th>Date</th><th>Status</th></tr></thead>
            <tbody>
              {returns.map(r => (
                <tr key={r._id}>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'var(--accent)' }}>{r.returnNumber}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>{r.originalSale?.invoiceNumber}</td>
                  <td>{r.customer?.name || <span style={{ color: 'var(--text-dim)' }}>Walk-in</span>}</td>
                  <td>{r.items?.length} item(s)</td>
                  <td style={{ fontWeight: 600, color: 'var(--danger)' }}>-${r.refundAmount?.toFixed(2)}</td>
                  <td style={{ textTransform: 'capitalize' }}>{r.refundMethod}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                  <td><span className="badge badge-success">{r.status}</span></td>
                </tr>
              ))}
              {returns.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}><FiRefreshCw size={28} style={{ display: 'block', margin: '0 auto 8px' }} />No returns yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal slide-up" style={{ maxWidth: 640 }}>
            <div className="modal-header"><h3 style={{ fontFamily: 'Syne, sans-serif' }}>Process Return</h3><button className="btn btn-icon btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>Find Invoice</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="input" placeholder="Enter invoice number (e.g. INV-20250101-1234)" value={invoiceSearch} onChange={e => setInvoiceSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && searchInvoice()} />
                  <button className="btn btn-secondary" onClick={searchInvoice}><FiSearch size={15} /> Find</button>
                </div>
              </div>

              {foundSale && (
                <>
                  <div style={{ padding: '12px 14px', background: 'var(--bg)', borderRadius: 10, fontSize: '0.83rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span style={{ color: 'var(--text-muted)' }}>Invoice</span><span style={{ fontWeight: 600, color: 'var(--accent)' }}>{foundSale.invoiceNumber}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>Original Total</span><span style={{ fontWeight: 600 }}>${foundSale.total?.toFixed(2)}</span></div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 8 }}>Select Items to Return</label>
                    {selectedItems.map((item, i) => (
                      <div key={i} style={{ padding: '10px 12px', background: 'var(--bg)', borderRadius: 8, marginBottom: 8, border: `1px solid ${item.selected ? 'var(--accent)' : 'var(--border)'}` }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: item.selected ? 10 : 0 }}>
                          <input type="checkbox" checked={item.selected} onChange={e => setSelectedItems(prev => prev.map((it, idx) => idx === i ? { ...it, selected: e.target.checked } : it))} style={{ accentColor: 'var(--accent)', width: 16, height: 16 }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{item.productName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Purchased: {item.quantity} × ${item.unitPrice?.toFixed(2)}</div>
                          </div>
                        </div>
                        {item.selected && (
                          <div className="grid-2" style={{ gap: 8, paddingLeft: 26 }}>
                            <div className="input-group"><label>Return Qty (max {item.quantity})</label><input type="number" className="input" min="1" max={item.quantity} value={item.returnQty} onChange={e => setSelectedItems(prev => prev.map((it, idx) => idx === i ? { ...it, returnQty: Math.min(parseInt(e.target.value)||0, item.quantity) } : it))} /></div>
                            <div className="input-group"><label>Reason</label><select className="input" value={item.reason} onChange={e => setSelectedItems(prev => prev.map((it, idx) => idx === i ? { ...it, reason: e.target.value } : it))}><option value="">Select reason</option>{['Defective / damaged','Wrong item','Customer changed mind','Not as described','Other'].map(r => <option key={r}>{r}</option>)}</select></div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="grid-2" style={{ gap: 12 }}>
                    <div className="input-group"><label>Refund Method</label><select className="input" value={refundMethod} onChange={e => setRefundMethod(e.target.value)}><option value="cash">Cash</option><option value="card">Card</option><option value="store_credit">Store Credit</option><option value="credit">Account Credit</option></select></div>
                    <div className="input-group"><label>Notes</label><input className="input" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional notes..." /></div>
                  </div>

                  {refundTotal > 0 && (
                    <div style={{ padding: '12px 16px', borderRadius: 10, background: 'var(--danger-light)', border: '1px solid var(--danger)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600, color: 'var(--danger)' }}>Refund Amount</span>
                      <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: '1.2rem', color: 'var(--danger)' }}>-${refundTotal.toFixed(2)}</span>
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              {foundSale && <button className="btn btn-danger" onClick={handleReturn} disabled={saving || refundTotal === 0}><FiCheck size={15} />{saving ? 'Processing...' : `Process Refund${refundTotal > 0 ? ` $${refundTotal.toFixed(2)}` : ''}`}</button>}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
