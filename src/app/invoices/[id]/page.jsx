'use client';
import { useState, useEffect, use } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import { printReceipt } from '@/lib/receipt';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { FiArrowLeft, FiPrinter, FiEdit2, FiSave, FiX, FiPlus, FiMinus, FiTrash2, FiCheck } from 'react-icons/fi';
import { useParams } from 'next/navigation';

function calcItem(item) {
  const disc      = item.discountType === 'percent' ? item.unitPrice * (1 - (item.discount||0)/100) : item.unitPrice - (item.discount||0);
  const taxAmount = disc * item.quantity * ((item.taxRate||0)/100);
  const total     = disc * item.quantity + taxAmount;
  return { ...item, taxAmount: parseFloat(taxAmount.toFixed(2)), total: parseFloat(total.toFixed(2)) };
}

export default function InvoicePage({ params }) {
  const { id } = useParams();
  const { apiFetch }  = useApi();
  const [sale,        setSale]        = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [editing,     setEditing]     = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [cart,        setCart]        = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [productResults, setProductResults] = useState([]);
  const [overallDiscount,     setOverallDiscount]     = useState(0);
  const [overallDiscountType, setOverallDiscountType] = useState('percent');
  const [notes, setNotes] = useState('');

  useEffect(() => { loadSale(); }, [id]);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (!productSearch) return setProductResults([]);
      try { const r = await apiFetch(`/api/products?search=${productSearch}&limit=6`); setProductResults(r.products); } catch {}
    }, 300);
    return () => clearTimeout(t);
  }, [productSearch]);

  const loadSale = async () => {
    try {
      const res = await apiFetch(`/api/sales/${id}`);
      setSale(res);
      setCart(res.items.map(i => ({ ...i, stock: 9999 })));
      setOverallDiscount(res.discountAmount || 0);
      setOverallDiscountType(res.discountType || 'percent');
      setNotes(res.notes || '');
    } catch (e) { toast.error(e.message); } finally { setLoading(false); }
  };

  const addToCart = (product) => {
    setCart(prev => {
      const ex = prev.find(i => i.product?.toString() === product._id);
      if (ex) return prev.map(i => i.product?.toString() === product._id ? calcItem({ ...i, quantity: i.quantity+1 }) : i);
      return [...prev, calcItem({ product: product._id, productName: product.name, sku: product.sku, quantity: 1, unitPrice: product.salePrice, costPrice: product.costPrice, discount: 0, discountType: 'percent', taxRate: product.taxRate, taxAmount: 0, total: 0, stock: product.stock })];
    });
    setProductSearch(''); setProductResults([]);
  };

  const updateQty      = (idx, d)       => setCart(prev => prev.map((item,i) => i===idx ? calcItem({ ...item, quantity: Math.max(1, item.quantity+d) }) : item));
  const updateDiscount = (idx, disc, t) => setCart(prev => prev.map((item,i) => i===idx ? calcItem({ ...item, discount: parseFloat(disc)||0, discountType: t }) : item));
  const removeItem     = (idx)          => setCart(prev => prev.filter((_,i) => i!==idx));

  const subtotal       = cart.reduce((s,i) => s + i.unitPrice * i.quantity, 0);
  const itemDiscounts  = cart.reduce((s,i) => s + (i.discountType==='percent' ? i.unitPrice*i.quantity*(i.discount/100) : (i.discount||0)*i.quantity), 0);
  const afterItemDisc  = subtotal - itemDiscounts;
  const overallDiscAmt = overallDiscountType==='percent' ? afterItemDisc*(overallDiscount/100) : overallDiscount;
  const taxTotal       = cart.reduce((s,i) => s + i.taxAmount, 0);
  const total          = afterItemDisc - overallDiscAmt + taxTotal;

  const handleSave = async () => {
    if (!cart.length) return toast.error('Cart cannot be empty');
    setSaving(true);
    try {
      const updated = await apiFetch(`/api/sales/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          items:          cart.map(({ stock, ...i }) => i),
          subtotal:       parseFloat(subtotal.toFixed(2)),
          discountAmount: parseFloat(overallDiscAmt.toFixed(2)),
          discountType:   overallDiscountType,
          taxAmount:      parseFloat(taxTotal.toFixed(2)),
          total:          parseFloat(total.toFixed(2)),
          amountPaid:     parseFloat(total.toFixed(2)),
          payments:       sale.payments,
          notes,
        }),
      });
      setSale(updated);
      setCart(updated.items.map(i => ({ ...i, stock: 9999 })));
      setEditing(false);
      toast.success('Invoice updated');
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  const cancelEdit = () => {
    setCart(sale.items.map(i => ({ ...i, stock: 9999 })));
    setOverallDiscount(sale.discountAmount || 0);
    setOverallDiscountType(sale.discountType || 'percent');
    setNotes(sale.notes || '');
    setEditing(false);
  };

  if (loading) return <AppLayout><div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300, color:'var(--text-muted)' }}>Loading invoice...</div></AppLayout>;
  if (!sale)   return <AppLayout><div style={{ textAlign:'center', padding:60, color:'var(--text-muted)' }}>Invoice not found.</div></AppLayout>;

  const statusColors = { completed:'badge-success', refunded:'badge-danger', partial_refund:'badge-warning', void:'badge-danger' };

  return (
    <AppLayout>
      <div className="fade-in">
        {/* Header */}
        <div className="page-header" style={{ flexWrap:'wrap', gap:12 }}>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <Link href="/sales/history" className="btn btn-ghost btn-sm"><FiArrowLeft size={15}/></Link>
            <div>
              <h1 className="page-title" style={{ fontSize:'1.3rem' }}>{sale.invoiceNumber}</h1>
              <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:4 }}>
                <span className={`badge ${statusColors[sale.status]||'badge-accent'}`} style={{ textTransform:'capitalize' }}>{sale.status}</span>
                <span style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{new Date(sale.createdAt).toLocaleString()}</span>
              </div>
            </div>
          </div>
          <div style={{ display:'flex', gap:10 }}>
            <button className="btn btn-ghost" onClick={() => printReceipt(sale)}><FiPrinter size={15}/> Print Receipt</button>
            {sale.status !== 'refunded' && !editing && (
              <button className="btn btn-secondary" onClick={() => setEditing(true)}><FiEdit2 size={15}/> Edit Invoice</button>
            )}
            {editing && (
              <>
                <button className="btn btn-ghost" onClick={cancelEdit}><FiX size={15}/> Cancel</button>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}><FiSave size={15}/>{saving ? 'Saving...' : 'Save Changes'}</button>
              </>
            )}
          </div>
        </div>

        <div className="grid-2" style={{ gap:20, alignItems:'start' }}>
          {/* LEFT */}
          <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
            {/* Details card */}
            <div className="card">
              <h3 style={{ fontFamily:'Syne, sans-serif', fontSize:'0.95rem', marginBottom:14 }}>Invoice Details</h3>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, fontSize:'0.875rem' }}>
                <div>
                  <div style={{ color:'var(--text-muted)', fontSize:'0.75rem', marginBottom:3 }}>CUSTOMER</div>
                  {sale.customer ? (
                    <>
                      <div style={{ fontWeight:600 }}>{sale.customer.name}</div>
                      {sale.customer.phone && <div style={{ color:'var(--text-muted)' }}>{sale.customer.phone}</div>}
                      {sale.customer.email && <div style={{ color:'var(--text-muted)' }}>{sale.customer.email}</div>}
                    </>
                  ) : <div style={{ color:'var(--text-dim)' }}>Walk-in Customer</div>}
                </div>
                <div>
                  <div style={{ color:'var(--text-muted)', fontSize:'0.75rem', marginBottom:3 }}>CASHIER</div>
                  <div style={{ fontWeight:600 }}>{sale.cashier?.name || '—'}</div>
                </div>
                <div>
                  <div style={{ color:'var(--text-muted)', fontSize:'0.75rem', marginBottom:3 }}>DATE</div>
                  <div>{new Date(sale.createdAt).toLocaleDateString('en-US',{ year:'numeric', month:'long', day:'numeric' })}</div>
                </div>
                <div>
                  <div style={{ color:'var(--text-muted)', fontSize:'0.75rem', marginBottom:3 }}>TIME</div>
                  <div>{new Date(sale.createdAt).toLocaleTimeString()}</div>
                </div>
              </div>
            </div>

            {/* Items card */}
            <div className="card">
              <h3 style={{ fontFamily:'Syne, sans-serif', fontSize:'0.95rem', marginBottom:14 }}>
                Items
                {editing && <span style={{ fontSize:'0.75rem', color:'var(--accent)', fontWeight:400, marginLeft:8 }}>editing mode</span>}
              </h3>

              {/* Product search — edit mode only */}
              {editing && (
                <div style={{ position:'relative', marginBottom:14 }}>
                  <input className="input" placeholder="Search and add a product..." value={productSearch} onChange={e => setProductSearch(e.target.value)}/>
                  {productResults.length > 0 && (
                    <div style={{ position:'absolute', top:'100%', left:0, right:0, background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:10, zIndex:50, overflow:'hidden', marginTop:4 }}>
                      {productResults.map(p => (
                        <div key={p._id} onClick={() => addToCart(p)}
                          style={{ padding:'10px 14px', cursor:'pointer', display:'flex', justifyContent:'space-between', fontSize:'0.875rem' }}
                          onMouseEnter={e => e.currentTarget.style.background='var(--bg-hover)'}
                          onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                          <div>
                            <div style={{ fontWeight:600 }}>{p.name}</div>
                            <div style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>Stock: {p.stock} · {p.sku}</div>
                          </div>
                          <div style={{ fontWeight:700, color:'var(--accent)' }}>${p.salePrice?.toFixed(2)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th style={{ textAlign:'center' }}>Qty</th>
                      <th style={{ textAlign:'right' }}>Price</th>
                      <th style={{ textAlign:'right' }}>Discount</th>
                      <th style={{ textAlign:'right' }}>Total</th>
                      {editing && <th></th>}
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((item, idx) => (
                      <tr key={idx}>
                        <td>
                          <div style={{ fontWeight:600, fontSize:'0.875rem' }}>{item.productName}</div>
                          <div style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>{item.sku}</div>
                        </td>
                        <td style={{ textAlign:'center' }}>
                          {editing ? (
                            <div style={{ display:'flex', alignItems:'center', gap:6, justifyContent:'center' }}>
                              <button className="btn btn-icon btn-sm btn-ghost" style={{ padding:4 }} onClick={() => updateQty(idx,-1)}><FiMinus size={11}/></button>
                              <span style={{ fontWeight:700, minWidth:20 }}>{item.quantity}</span>
                              <button className="btn btn-icon btn-sm btn-ghost" style={{ padding:4 }} onClick={() => updateQty(idx,1)}><FiPlus size={11}/></button>
                            </div>
                          ) : item.quantity}
                        </td>
                        <td style={{ textAlign:'right' }}>${item.unitPrice?.toFixed(2)}</td>
                        <td style={{ textAlign:'right' }}>
                          {editing ? (
                            <div style={{ display:'flex', gap:4, justifyContent:'flex-end' }}>
                              <input type="number" min="0" className="input" style={{ width:52, padding:'3px 6px', fontSize:'0.78rem', height:28 }}
                                value={item.discount||''} placeholder="0"
                                onChange={e => updateDiscount(idx, e.target.value, item.discountType)}/>
                              <button className="btn btn-sm btn-ghost" style={{ padding:'3px 6px', fontSize:'0.72rem' }}
                                onClick={() => updateDiscount(idx, item.discount, item.discountType==='percent'?'amount':'percent')}>
                                {item.discountType==='percent'?'%':'$'}
                              </button>
                            </div>
                          ) : (
                            item.discount > 0
                              ? <span style={{ color:'var(--success)' }}>-{item.discountType==='percent'?`${item.discount}%`:`$${item.discount}`}</span>
                              : <span style={{ color:'var(--text-dim)' }}>—</span>
                          )}
                        </td>
                        <td style={{ textAlign:'right', fontWeight:700, color:'var(--accent)' }}>${item.total?.toFixed(2)}</td>
                        {editing && (
                          <td><button className="btn btn-sm btn-danger" onClick={() => removeItem(idx)}><FiTrash2 size={12}/></button></td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {editing && (
                <div className="input-group" style={{ marginTop:14 }}>
                  <label>Notes</label>
                  <textarea className="input" rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional notes..."/>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT */}
          <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
            {/* Summary */}
            <div className="card">
              <h3 style={{ fontFamily:'Syne, sans-serif', fontSize:'0.95rem', marginBottom:14 }}>Summary</h3>

              {editing && (
                <div style={{ display:'flex', gap:6, marginBottom:14 }}>
                  <input type="number" className="input" style={{ flex:1, height:34 }} placeholder="Overall discount"
                    value={overallDiscount||''} onChange={e => setOverallDiscount(parseFloat(e.target.value)||0)}/>
                  <button className="btn btn-sm btn-ghost" style={{ minWidth:40 }}
                    onClick={() => setOverallDiscountType(t => t==='percent'?'amount':'percent')}>
                    {overallDiscountType==='percent'?'%':'$'}
                  </button>
                </div>
              )}

              <div style={{ display:'flex', flexDirection:'column', gap:8, fontSize:'0.875rem' }}>
                <div style={{ display:'flex', justifyContent:'space-between', color:'var(--text-muted)' }}>
                  <span>Subtotal</span><span>${(editing ? subtotal : sale.subtotal)?.toFixed(2)}</span>
                </div>
                {(editing ? overallDiscAmt : sale.discountAmount) > 0 && (
                  <div style={{ display:'flex', justifyContent:'space-between', color:'var(--success)' }}>
                    <span>Discount</span><span>-${(editing ? overallDiscAmt : sale.discountAmount)?.toFixed(2)}</span>
                  </div>
                )}
                {(editing ? taxTotal : sale.taxAmount) > 0 && (
                  <div style={{ display:'flex', justifyContent:'space-between', color:'var(--text-muted)' }}>
                    <span>Tax</span><span>+${(editing ? taxTotal : sale.taxAmount)?.toFixed(2)}</span>
                  </div>
                )}
                <div style={{ display:'flex', justifyContent:'space-between', fontWeight:800, fontSize:'1.2rem', paddingTop:8, borderTop:'1px solid var(--border)', marginTop:4 }}>
                  <span style={{ fontFamily:'Syne, sans-serif' }}>Total</span>
                  <span style={{ color:'var(--accent)' }}>${(editing ? total : sale.total)?.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Payments */}
            <div className="card">
              <h3 style={{ fontFamily:'Syne, sans-serif', fontSize:'0.95rem', marginBottom:14 }}>Payments</h3>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {sale.payments?.map((p,i) => (
                  <div key={i} style={{ display:'flex', justifyContent:'space-between', fontSize:'0.875rem' }}>
                    <span style={{ textTransform:'capitalize', color:'var(--text-muted)' }}>{p.method}</span>
                    <span style={{ fontWeight:600 }}>${p.amount?.toFixed(2)}</span>
                  </div>
                ))}
                {sale.change > 0 && (
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.875rem', color:'var(--text-muted)' }}>
                    <span>Change</span><span>${sale.change?.toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Loyalty */}
            {sale.loyaltyPointsEarned > 0 && (
              <div className="card" style={{ borderColor:'var(--warning)', background:'var(--warning-light)' }}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.875rem' }}>
                  <span style={{ color:'var(--warning)', fontWeight:600 }}>⭐ Loyalty Points Earned</span>
                  <span style={{ fontWeight:700, color:'var(--warning)' }}>+{sale.loyaltyPointsEarned} pts</span>
                </div>
              </div>
            )}

            <button className="btn btn-primary" style={{ width:'100%', justifyContent:'center', padding:14 }} onClick={() => printReceipt(sale)}>
              <FiPrinter size={17}/> Print Thermal Receipt
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
