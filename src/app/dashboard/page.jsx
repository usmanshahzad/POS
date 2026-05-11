'use client';
import { useState, useEffect } from 'react';
import { useAuth, useApi } from '@/hooks/useAuth';
import AppLayout from '@/components/layout/AppLayout';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { FiTrendingUp, FiShoppingCart, FiAlertTriangle, FiPackage, FiArrowRight } from 'react-icons/fi';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function DashboardPage() {
  const { user } = useAuth();
  const { apiFetch } = useApi();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/reports?type=dashboard')
      .then(setData)
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  const fmt = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="card" style={{ padding: '10px 14px', minWidth: 140 }}>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
        <div style={{ fontWeight: 700, color: 'var(--accent)' }}>{fmt(payload[0]?.value || 0)}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{payload[1]?.value || 0} transactions</div>
      </div>
    );
  };

  if (loading) return <AppLayout><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: 'var(--text-muted)' }}>Loading dashboard...</div></AppLayout>;

  const stats = [
    { label: "Today's Revenue", value: fmt(data?.todayRevenue || 0), icon: FiTrendingUp, color: 'var(--accent)', bg: 'var(--accent-light)', sub: `${data?.todayTransactions || 0} transactions` },
    { label: 'Total Revenue', value: fmt(data?.totalRevenue || 0), icon: FiShoppingCart, color: 'var(--accent2)', bg: 'var(--accent2-light)', sub: `${data?.totalTransactions || 0} all time` },
    { label: 'Low Stock Items', value: data?.lowStockCount || 0, icon: FiAlertTriangle, color: 'var(--warning)', bg: 'var(--warning-light)', sub: 'Need restocking' },
    { label: 'Days Tracked', value: data?.chartData?.length || 7, icon: FiPackage, color: 'var(--success)', bg: 'var(--success-light)', sub: 'In chart' },
  ];

  return (
    <AppLayout>
      <div className="fade-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>Welcome back, {user?.name} 👋</p>
          </div>
          <Link href="/sales" className="btn btn-primary"><FiShoppingCart size={16} /> New Sale</Link>
        </div>

        <div className="grid-4" style={{ marginBottom: 24 }}>
          {stats.map((s, i) => (
            <div key={i} className="stat-card">
              <div style={{ width: 40, height: 40, borderRadius: 10, background: s.bg, color: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <s.icon size={18} />
              </div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 4 }}>{s.sub}</div>
            </div>
          ))}
        </div>

        <div className="card" style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <h3 style={{ fontFamily: 'Syne, sans-serif', fontSize: '1rem' }}>Revenue — Last 7 Days</h3>
            <Link href="/reports" style={{ fontSize: '0.8rem', color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>Full Report <FiArrowRight size={14} /></Link>
          </div>
          {data?.chartData?.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={data.chartData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6c63ff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6c63ff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => new Date(v).toLocaleDateString('en', { weekday: 'short' })} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="total" stroke="#6c63ff" strokeWidth={2.5} fill="url(#revenueGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No sales data yet. Make your first sale!</div>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontFamily: 'Syne, sans-serif', fontSize: '1rem', marginBottom: 16 }}>Quick Actions</h3>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {[
              { href: '/sales', label: '🛒 New Sale', primary: true },
              { href: '/products', label: '📦 Add Product' },
              { href: '/customers', label: '👤 Add Customer' },
              { href: '/purchase-orders', label: '📋 Create PO' },
              { href: '/inventory', label: '⚠️ Low Stock' },
              { href: '/reports', label: '📊 View Reports' },
            ].map(a => (
              <Link key={a.href} href={a.href} className={`btn ${a.primary ? 'btn-primary' : 'btn-ghost'}`}>{a.label}</Link>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
