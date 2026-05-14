'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  FiShoppingCart, FiPackage, FiBarChart2, FiUsers, FiUserCheck,
  FiTrendingUp, FiRefreshCw, FiTruck, FiSettings, FiLogOut, FiShoppingBag, FiLayers, FiList
} from 'react-icons/fi';

const navItems = [
  { href: '/dashboard', icon: FiTrendingUp, label: 'Dashboard' },
  { href: '/sales', icon: FiShoppingCart, label: 'POS / Sales' },
  { href:'/sales/history', icon: FiList, label:'Sales History' },
  { href: '/categories', icon: FiPackage, label: 'Categories' },
  { href: '/products', icon: FiPackage, label: 'Products' },
  { href: '/inventory', icon: FiLayers, label: 'Inventory' },
  { href: '/customers', icon: FiUsers, label: 'Customers' },
  { href: '/purchase-orders', icon: FiTruck, label: 'Purchase Orders' },
  { href: '/returns', icon: FiRefreshCw, label: 'Returns' },
  { href: '/reports', icon: FiBarChart2, label: 'Reports' },
  { href: '/users', icon: FiUserCheck, label: 'Users', adminOnly: true },
  { href: '/settings', icon: FiSettings, label: 'Settings', adminOnly: true },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="sidebar">
      <div style={{ padding: '20px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, var(--accent), #a78bfa)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FiShoppingBag size={18} color="white" />
          </div>
          <div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: '1rem', color: 'var(--text)' }}>SwiftPOS</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>v1.0.0</div>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto' }}>
        {navItems.map((item) => {
          if (item.adminOnly && user?.role !== 'admin') return null;
          const isActive = pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: 10, marginBottom: 2, textDecoration: 'none', fontSize: '0.875rem', fontWeight: isActive ? 600 : 400, color: isActive ? 'var(--accent)' : 'var(--text-muted)', background: isActive ? 'var(--accent-light)' : 'transparent', transition: 'all 0.15s' }}>
              <item.icon size={17} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div style={{ padding: '16px', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', fontWeight: 700, fontSize: '0.875rem' }}>
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{user?.role}</div>
          </div>
        </div>
        <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center' }} onClick={logout}>
          <FiLogOut size={15} /> Sign Out
        </button>
      </div>
    </aside>
  );
}
