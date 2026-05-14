'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import { printReceipt } from '@/lib/receipt';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { FiSearch, FiEye, FiPrinter, FiCalendar, FiShoppingCart } from 'react-icons/fi';

export default function SalesHistoryPage() {
  const { apiFetch } = useApi();
  const [sales,     setSales]     = useState([]);
  const [total,     setTotal]     = useState(0);
  const [page,      setPage]      = useState(1);
  const [search,    setSearch]    = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate,   setEndDate]   = useState('');
  const [status,    setStatus]    = useState('');
  const [loading,   setLoading]   = useState(true);

  useEffect(() => { loadSales(); }, [page, search, startDate, endDate, status]);

  const loadSales = async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({ page: String(page), limit: '20' });
      if (search)    p.set('search',    search);
      if (startDate) p.set('startDate', startDate);
      if (endDate)   p.set('endDate',   endDate);
      if (status)    p.set('status',    status);
      const res = await apiFetch(`/api/sales?${p}`);
      setSales(res.sales); setTotal(res.total);
    } catch (e) { toast.error(e.message); } finally { setLoading(false); }
  };

  const handlePrint = async (saleId, e) => {
    e.preventDefault();
    try { const sale = await apiFetch(`/api/sales/${saleId}`); printReceipt(sale); }
    catch (e) { toast.error(e.message); }
  };

  const totalPages = Math.ceil(total / 20);
  const statusColors = { completed:'badge-success', refunded:'badge-danger', partial_refund:'badge-warning', void:'badge-danger' };

  return (
    <AppLayout>
      <div className="fade-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">Sales History</h1>
            <p style={{ color:'var(--text-muted)', fontSize:'0.875rem', marginTop:4 }}>{total} invoices total</p>
          </div>
          <Link href="/sales" className="btn btn-primary"><FiShoppingCart size={16}/> New Sale</Link>
        </div>

        {/* Filters */}
        <div className="card" style={{ marginBottom:16, padding:'14px 16px' }}>
          <div style={{ display:'flex', gap:12, flexWrap:'wrap' }}>
            <div style={{ position:'relative', flex:1, minWidth:200 }}>
              <FiSearch size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)' }}/>
              <input className="input" style={{ paddingLeft:36 }} placeholder="Search invoice number..."
                value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}/>
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <FiCalendar size={15} color="var(--text-muted)"/>
              <input type="date" className="input" style={{ width:148 }} value={startDate} onChange={e => { setStartDate(e.target.value); setPage(1); }}/>
              <span style={{ color:'var(--text-muted)' }}>—</span>
              <input type="date" className="input" style={{ width:148 }} value={endDate} onChange={e => { setEndDate(e.target.value); setPage(1); }}/>
            </div>
            <select className="input" style={{ width:150 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="refunded">Refunded</option>
              <option value="void">Void</option>
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Invoice #</th><th>Date & Time</th><th>Customer</th><th>Cashier</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} style={{ textAlign:'center', padding:40, color:'var(--text-muted)' }}>Loading...</td></tr>
              ) : sales.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign:'center', padding:40, color:'var(--text-muted)' }}>
                  <FiShoppingCart size={28} style={{ display:'block', margin:'0 auto 8px' }}/>No sales found
                </td></tr>
              ) : sales.map(s => (
                <tr key={s._id}>
                  <td>
                    <Link href={`/invoices/${s._id}`} style={{ color:'var(--accent)', textDecoration:'none', fontFamily:'monospace', fontSize:'0.82rem', fontWeight:600 }}>
                      {s.invoiceNumber}
                    </Link>
                  </td>
                  <td style={{ color:'var(--text-muted)', fontSize:'0.82rem' }}>
                    <div>{new Date(s.createdAt).toLocaleDateString()}</div>
                    <div style={{ fontSize:'0.75rem' }}>{new Date(s.createdAt).toLocaleTimeString()}</div>
                  </td>
                  <td>{s.customer?.name || <span style={{ color:'var(--text-dim)' }}>Walk-in</span>}</td>
                  <td style={{ color:'var(--text-muted)' }}>{s.cashier?.name}</td>
                  <td style={{ textAlign:'center' }}>{s.items?.length}</td>
                  <td style={{ fontWeight:700, color:'var(--accent)' }}>${s.total?.toFixed(2)}</td>
                  <td style={{ textTransform:'capitalize', color:'var(--text-muted)', fontSize:'0.82rem' }}>{s.payments?.[0]?.method}</td>
                  <td><span className={`badge ${statusColors[s.status]||'badge-accent'}`} style={{ textTransform:'capitalize' }}>{s.status}</span></td>
                  <td>
                    <div style={{ display:'flex', gap:6 }}>
                      <Link href={`/invoices/${s._id}`} className="btn btn-sm btn-secondary" title="View Invoice"><FiEye size={13}/></Link>
                      <button className="btn btn-sm btn-ghost" title="Print Receipt" onClick={e => handlePrint(s._id, e)}><FiPrinter size={13}/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div style={{ display:'flex', justifyContent:'center', gap:8, marginTop:16 }}>
            <button className="btn btn-sm btn-ghost" disabled={page===1} onClick={() => setPage(p => p-1)}>← Prev</button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i+1).map(p => (
              <button key={p} className={`btn btn-sm ${page===p?'btn-primary':'btn-ghost'}`} onClick={() => setPage(p)}>{p}</button>
            ))}
            <button className="btn btn-sm btn-ghost" disabled={page===totalPages} onClick={() => setPage(p => p+1)}>Next →</button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
