'use client';
import { useState, useEffect, use } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import { printReceipt } from '@/lib/receipt';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { FiArrowLeft, FiShoppingBag, FiStar, FiDollarSign, FiPackage, FiEye, FiPrinter } from 'react-icons/fi';

export default function CustomerProfilePage({ params }) {
  const { id }           = use(params);
  const { apiFetch }     = useApi();
  const [customer,       setCustomer]       = useState(null);
  const [sales,          setSales]          = useState([]);
  const [productSummary, setProductSummary] = useState([]);
  const [total,          setTotal]          = useState(0);
  const [page,           setPage]           = useState(1);
  const [tab,            setTab]            = useState('invoices');
  const [loading,        setLoading]        = useState(true);

  useEffect(() => { loadCustomer(); }, [id]);
  useEffect(() => { loadHistory(); }, [id, page]);

  const loadCustomer = async () => {
    try { setCustomer(await apiFetch(`/api/customers/${id}`)); } catch (e) { toast.error(e.message); }
  };

  const loadHistory = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/customers/${id}/history?page=${page}&limit=15`);
      setSales(res.sales); setTotal(res.total); setProductSummary(res.productSummary);
    } catch (e) { toast.error(e.message); } finally { setLoading(false); }
  };

  const handlePrint = async (saleId, e) => {
    e.preventDefault();
    try { printReceipt(await apiFetch(`/api/sales/${saleId}`)); } catch (e) { toast.error(e.message); }
  };

  const totalPages   = Math.ceil(total / 15);
  const statusColors = { completed:'badge-success', refunded:'badge-danger', partial_refund:'badge-warning', void:'badge-danger' };

  return (
    <AppLayout>
      <div className="fade-in">
        <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:24 }}>
          <Link href="/customers" className="btn btn-ghost btn-sm"><FiArrowLeft size={15}/></Link>
          <h1 className="page-title">{customer?.name || 'Customer Profile'}</h1>
        </div>

        {customer && (
          <>
            {/* Stats */}
            <div className="grid-4" style={{ marginBottom:20 }}>
              {[
                { label:'Total Purchases', value: customer.totalPurchases,                          icon:FiShoppingBag, color:'var(--accent)',  bg:'var(--accent-light)'  },
                { label:'Total Spent',     value:`$${customer.totalSpent?.toFixed(2)}`,             icon:FiDollarSign, color:'var(--accent2)', bg:'var(--accent2-light)' },
                { label:'Loyalty Points',  value: customer.loyaltyPoints,                           icon:FiStar,       color:'var(--warning)', bg:'var(--warning-light)' },
                { label:'Credit Balance',  value:`$${customer.creditBalance?.toFixed(2)}`,          icon:FiDollarSign, color: customer.creditBalance>0?'var(--danger)':'var(--success)', bg: customer.creditBalance>0?'var(--danger-light)':'var(--success-light)' },
              ].map((s,i) => (
                <div key={i} className="stat-card">
                  <div style={{ width:38, height:38, borderRadius:10, background:s.bg, color:s.color, display:'flex', alignItems:'center', justifyContent:'center', marginBottom:10 }}>
                    <s.icon size={17}/>
                  </div>
                  <div className="stat-value" style={{ fontSize:'1.4rem', color:s.color }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Info */}
            <div className="card" style={{ marginBottom:20 }}>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:16, fontSize:'0.875rem' }}>
                {[
                  { label:'Phone',   value: customer.phone   || '—' },
                  { label:'Email',   value: customer.email   || '—' },
                  { label:'Address', value: customer.address || '—' },
                  { label:'Notes',   value: customer.notes   || '—' },
                ].map((f,i) => (
                  <div key={i}>
                    <div style={{ color:'var(--text-muted)', fontSize:'0.75rem', marginBottom:3 }}>{f.label.toUpperCase()}</div>
                    <div style={{ wordBreak:'break-word' }}>{f.value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tabs */}
            <div style={{ display:'flex', gap:8, marginBottom:16 }}>
              <button className={`btn ${tab==='invoices'?'btn-primary':'btn-ghost'}`} onClick={() => setTab('invoices')}>🧾 Invoice History ({total})</button>
              <button className={`btn ${tab==='products'?'btn-primary':'btn-ghost'}`} onClick={() => setTab('products')}>📦 Product Summary ({productSummary.length})</button>
            </div>

            {/* Invoices tab */}
            {tab === 'invoices' && (
              <>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Invoice #</th><th>Date</th><th>Products Purchased</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan={6} style={{ textAlign:'center', padding:32, color:'var(--text-muted)' }}>Loading...</td></tr>
                      ) : sales.length === 0 ? (
                        <tr><td colSpan={6} style={{ textAlign:'center', padding:40, color:'var(--text-muted)' }}>No purchases yet</td></tr>
                      ) : sales.map(s => (
                        <tr key={s._id}>
                          <td>
                            <Link href={`/invoices/${s._id}`} style={{ color:'var(--accent)', textDecoration:'none', fontFamily:'monospace', fontSize:'0.82rem', fontWeight:600 }}>
                              {s.invoiceNumber}
                            </Link>
                          </td>
                          <td style={{ fontSize:'0.82rem', color:'var(--text-muted)' }}>
                            <div>{new Date(s.createdAt).toLocaleDateString()}</div>
                            <div style={{ fontSize:'0.75rem' }}>{new Date(s.createdAt).toLocaleTimeString()}</div>
                          </td>
                          <td style={{ fontSize:'0.8rem', color:'var(--text-muted)', maxWidth:220 }}>
                            {s.items?.map(i => `${i.productName} ×${i.quantity}`).slice(0,3).join(', ')}
                            {s.items?.length > 3 && ` +${s.items.length-3} more`}
                          </td>
                          <td style={{ fontWeight:700, color:'var(--accent)' }}>${s.total?.toFixed(2)}</td>
                          <td><span className={`badge ${statusColors[s.status]||'badge-accent'}`} style={{ textTransform:'capitalize' }}>{s.status}</span></td>
                          <td>
                            <div style={{ display:'flex', gap:6 }}>
                              <Link href={`/invoices/${s._id}`} className="btn btn-sm btn-secondary" title="View"><FiEye size={13}/></Link>
                              <button className="btn btn-sm btn-ghost" title="Print" onClick={e => handlePrint(s._id, e)}><FiPrinter size={13}/></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {totalPages > 1 && (
                  <div style={{ display:'flex', justifyContent:'center', gap:8, marginTop:16 }}>
                    <button className="btn btn-sm btn-ghost" disabled={page===1} onClick={() => setPage(p=>p-1)}>← Prev</button>
                    {Array.from({ length: totalPages }, (_,i) => i+1).map(p => (
                      <button key={p} className={`btn btn-sm ${page===p?'btn-primary':'btn-ghost'}`} onClick={() => setPage(p)}>{p}</button>
                    ))}
                    <button className="btn btn-sm btn-ghost" disabled={page===totalPages} onClick={() => setPage(p=>p+1)}>Next →</button>
                  </div>
                )}
              </>
            )}

            {/* Products tab */}
            {tab === 'products' && (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>#</th><th>Product</th><th>SKU</th><th>Total Qty Bought</th><th>Total Spent</th><th>Last Purchased</th></tr></thead>
                  <tbody>
                    {productSummary.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign:'center', padding:40, color:'var(--text-muted)' }}>
                        <FiPackage size={28} style={{ display:'block', margin:'0 auto 8px' }}/>No products purchased yet
                      </td></tr>
                    ) : productSummary.map((p,i) => (
                      <tr key={p.productId}>
                        <td style={{ color:'var(--text-muted)', fontWeight:700 }}>#{i+1}</td>
                        <td style={{ fontWeight:600 }}>{p.productName}</td>
                        <td style={{ fontFamily:'monospace', fontSize:'0.8rem', color:'var(--text-muted)' }}>{p.sku}</td>
                        <td>
                          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                            <div style={{ height:6, borderRadius:3, background:'var(--accent)', width:`${Math.min(100,(p.totalQty/(productSummary[0]?.totalQty||1))*100)}%`, minWidth:4 }}/>
                            <span style={{ fontWeight:700 }}>{p.totalQty}</span>
                          </div>
                        </td>
                        <td style={{ fontWeight:700, color:'var(--accent)' }}>${p.totalSpent?.toFixed(2)}</td>
                        <td style={{ color:'var(--text-muted)', fontSize:'0.82rem' }}>
                          {p.lastPurchased ? new Date(p.lastPurchased).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
