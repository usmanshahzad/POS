'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import { FiCalendar } from 'react-icons/fi';

const COLORS = ['#6c63ff','#00d4aa','#ffa94d','#ff4d6d','#51cf66','#a78bfa','#38bdf8'];

export default function ReportsPage() {
  const { apiFetch } = useApi();
  const [tab, setTab] = useState('sales');
  const [startDate, setStartDate] = useState(() => { const d = new Date(); d.setDate(d.getDate()-29); return d.toISOString().slice(0,10); });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0,10));
  const [salesData, setSalesData] = useState(null);
  const [topProducts, setTopProducts] = useState([]);
  const [inventory, setInventory] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadReport(); }, [tab, startDate, endDate]);

  const loadReport = async () => {
    setLoading(true);
    try {
      const params = `startDate=${startDate}&endDate=${endDate}`;
      if (tab === 'sales') { const res = await apiFetch(`/api/reports?type=sales&${params}`); setSalesData(res); }
      else if (tab === 'products') { const res = await apiFetch(`/api/reports?type=topProducts&${params}`); setTopProducts(res.topProducts); }
      else { const res = await apiFetch('/api/reports?type=inventory'); setInventory(res); }
    } catch { toast.error('Failed to load report'); } finally { setLoading(false); }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="card" style={{ padding: '10px 14px', minWidth: 160 }}>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6 }}>{label}</div>
        {payload.map((p, i) => <div key={i} style={{ fontSize: '0.83rem', color: p.color, fontWeight: 600 }}>{p.name}: {p.name === 'transactions' ? p.value : `$${p.value?.toFixed(2)}`}</div>)}
      </div>
    );
  };

  const s = salesData?.summary;

  return (
    <AppLayout>
      <div className="fade-in">
        <div className="page-header">
          <h1 className="page-title">Reports & Analytics</h1>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <FiCalendar size={15} color="var(--text-muted)" />
            <input type="date" className="input" style={{ width: 150 }} value={startDate} onChange={e => setStartDate(e.target.value)} />
            <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>to</span>
            <input type="date" className="input" style={{ width: 150 }} value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {[{ id: 'sales', label: '💰 Sales Report' }, { id: 'products', label: '📦 Top Products' }, { id: 'inventory', label: '🗃️ Inventory' }].map(t => (
            <button key={t.id} className={`btn ${tab === t.id ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </div>

        {loading && <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Loading report...</div>}

        {!loading && tab === 'sales' && salesData && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="grid-4">
              {[
                { label: 'Total Revenue', value: `$${s?.totalRevenue?.toFixed(2)||'0.00'}`, color: 'var(--accent)' },
                { label: 'Transactions', value: s?.totalTransactions||0, color: 'var(--accent2)' },
                { label: 'Total Discounts', value: `$${s?.totalDiscount?.toFixed(2)||'0.00'}`, color: 'var(--warning)' },
                { label: 'Tax Collected', value: `$${s?.totalTax?.toFixed(2)||'0.00'}`, color: 'var(--success)' },
              ].map((st, i) => <div key={i} className="stat-card"><div className="stat-value" style={{ color: st.color, fontSize: '1.4rem' }}>{st.value}</div><div className="stat-label">{st.label}</div></div>)}
            </div>
            <div className="card">
              <h3 style={{ fontFamily: 'Syne, sans-serif', fontSize: '1rem', marginBottom: 20 }}>Daily Revenue</h3>
              {salesData.salesData?.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={salesData.salesData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="_id" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="revenue" name="revenue" fill="#6c63ff" radius={[6,6,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No data for this period</div>}
            </div>
            {salesData.salesData?.length > 0 && (
              <div className="card">
                <h3 style={{ fontFamily: 'Syne, sans-serif', fontSize: '1rem', marginBottom: 20 }}>Revenue vs Profit</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={salesData.salesData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="_id" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" name="revenue" stroke="#6c63ff" strokeWidth={2.5} dot={false} />
                    <Line type="monotone" dataKey="profit" name="profit" stroke="#00d4aa" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        {!loading && tab === 'products' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="grid-2" style={{ gap: 20 }}>
              <div className="card">
                <h3 style={{ fontFamily: 'Syne, sans-serif', fontSize: '1rem', marginBottom: 20 }}>Revenue by Product</h3>
                {topProducts.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={topProducts} layout="vertical" margin={{ left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                      <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} />
                      <YAxis dataKey="name" type="category" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} width={100} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="revenue" name="revenue" fill="#6c63ff" radius={[0,6,6,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No data</div>}
              </div>
              <div className="card">
                <h3 style={{ fontFamily: 'Syne, sans-serif', fontSize: '1rem', marginBottom: 20 }}>Sales Distribution</h3>
                {topProducts.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie data={topProducts} dataKey="revenue" nameKey="name" cx="50%" cy="50%" outerRadius={110} label={({ percent }) => `${(percent*100).toFixed(0)}%`}>
                        {topProducts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={v => `$${v.toFixed(2)}`} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No data</div>}
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>#</th><th>Product</th><th>Qty Sold</th><th>Revenue</th></tr></thead>
                <tbody>
                  {topProducts.map((p, i) => <tr key={p._id}><td style={{ color: 'var(--text-muted)', fontWeight: 700 }}>#{i+1}</td><td style={{ fontWeight: 600 }}>{p.name}</td><td>{p.quantity}</td><td style={{ color: 'var(--accent)', fontWeight: 700 }}>${p.revenue.toFixed(2)}</td></tr>)}
                  {topProducts.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No sales data for this period</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && tab === 'inventory' && inventory && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="grid-3">
              {[{ label: 'Total Products', value: inventory.inventory?.length||0, color: 'var(--accent)' }, { label: 'Stock Value', value: `$${inventory.totalValue?.toFixed(2)||'0.00'}`, color: 'var(--accent2)' }, { label: 'Out of Stock', value: inventory.outOfStock?.length||0, color: 'var(--danger)' }].map((st, i) => <div key={i} className="stat-card"><div className="stat-value" style={{ color: st.color, fontSize: '1.4rem' }}>{st.value}</div><div className="stat-label">{st.label}</div></div>)}
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Stock</th><th>Min Stock</th><th>Cost</th><th>Value</th><th>Status</th></tr></thead>
                <tbody>
                  {inventory.inventory?.map(p => {
                    const isOut = p.stock === 0; const isLow = p.stock <= p.minStock && !isOut;
                    return <tr key={p._id}><td style={{ fontWeight: 600 }}>{p.name}</td><td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{p.sku}</td><td style={{ color: 'var(--text-muted)' }}>{p.category?.name||'—'}</td><td style={{ fontWeight: 700, color: isOut ? 'var(--danger)' : isLow ? 'var(--warning)' : 'var(--success)' }}>{p.stock}</td><td style={{ color: 'var(--text-muted)' }}>{p.minStock}</td><td style={{ color: 'var(--text-muted)' }}>${p.costPrice?.toFixed(2)}</td><td style={{ fontWeight: 600 }}>${(p.stock * p.costPrice).toFixed(2)}</td><td>{isOut ? <span className="badge badge-danger">Out of Stock</span> : isLow ? <span className="badge badge-warning">Low Stock</span> : <span className="badge badge-success">In Stock</span>}</td></tr>;
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
