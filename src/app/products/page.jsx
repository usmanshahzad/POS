'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import { FiPlus, FiEdit2, FiTrash2, FiSearch, FiPackage, FiAlertTriangle } from 'react-icons/fi';

const emptyForm = { name: '', sku: '', barcode: '', category: '', costPrice: '', salePrice: '', taxRate: '0', stock: '0', minStock: '5', unit: 'pcs', description: '' };

export default function ProductsPage() {
  const { apiFetch } = useApi();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadProducts(); }, [search, filterCat, page]);
  useEffect(() => { loadCategories(); }, []);

  const loadProducts = async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (filterCat) params.set('category', filterCat);
      const res = await apiFetch(`/api/products?${params}`);
      setProducts(res.products); setTotal(res.total);
    } catch {}
  };

  const loadCategories = async () => {
    try { const res = await apiFetch('/api/categories'); setCategories(res.categories); } catch {}
  };

  const openAdd = () => { setEditProduct(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (p) => {
    setEditProduct(p);
    setForm({ name: p.name, sku: p.sku, barcode: p.barcode || '', category: p.category?._id || '', costPrice: p.costPrice, salePrice: p.salePrice, taxRate: p.taxRate, stock: p.stock, minStock: p.minStock, unit: p.unit, description: p.description || '' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.salePrice || !form.category) return toast.error('Name, price, and category are required');
    setSaving(true);
    try {
      const payload = { ...form, costPrice: parseFloat(form.costPrice) || 0, salePrice: parseFloat(form.salePrice), taxRate: parseFloat(form.taxRate) || 0, stock: parseInt(form.stock) || 0, minStock: parseInt(form.minStock) || 5 };
      if (editProduct) {
        await apiFetch(`/api/products/${editProduct._id}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success('Product updated');
      } else {
        await apiFetch('/api/products', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('Product created');
      }
      setShowModal(false); loadProducts();
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    try { await apiFetch(`/api/products/${id}`, { method: 'DELETE' }); toast.success('Deleted'); loadProducts(); } catch (err) { toast.error(err.message); }
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <AppLayout>
      <div className="fade-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">Products</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>{total} products in catalog</p>
          </div>
          <button className="btn btn-primary" onClick={openAdd}><FiPlus size={16} /> Add Product</button>
        </div>

        <div className="card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <FiSearch size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input className="input" style={{ paddingLeft: 36 }} placeholder="Search by name, SKU or barcode..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <select className="input" style={{ maxWidth: 180 }} value={filterCat} onChange={e => setFilterCat(e.target.value)}>
              <option value="">All Categories</option>
              {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Cost</th><th>Price</th><th>Tax</th><th>Stock</th><th>Actions</th></tr></thead>
            <tbody>
              {products.map(p => (
                <tr key={p._id}>
                  <td><div style={{ fontWeight: 600 }}>{p.name}</div>{p.barcode && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>🔲 {p.barcode}</div>}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{p.sku}</td>
                  <td>{p.category && <span className="badge" style={{ background: `${p.category.color}22`, color: p.category.color }}>{p.category.name}</span>}</td>
                  <td style={{ color: 'var(--text-muted)' }}>${p.costPrice.toFixed(2)}</td>
                  <td style={{ fontWeight: 600, color: 'var(--accent)' }}>${p.salePrice.toFixed(2)}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{p.taxRate}%</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {p.stock <= p.minStock && p.stock > 0 && <FiAlertTriangle size={13} color="var(--warning)" />}
                      <span style={{ color: p.stock === 0 ? 'var(--danger)' : p.stock <= p.minStock ? 'var(--warning)' : 'var(--success)', fontWeight: 600 }}>{p.stock} {p.unit}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-sm btn-secondary" onClick={() => openEdit(p)}><FiEdit2 size={13} /></button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(p._id)}><FiTrash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}><FiPackage size={32} style={{ display: 'block', margin: '0 auto 8px' }} />No products found</td></tr>}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 16 }}>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button key={p} className={`btn btn-sm ${page === p ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setPage(p)}>{p}</button>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal slide-up" style={{ maxWidth: 620 }}>
            <div className="modal-header">
              <h3 style={{ fontFamily: 'Syne, sans-serif' }}>{editProduct ? 'Edit Product' : 'Add Product'}</h3>
              <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="grid-2" style={{ gap: 14 }}>
                <div className="input-group" style={{ gridColumn: '1/-1' }}><label>Product Name *</label><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Wireless Headphones" /></div>
                <div className="input-group"><label>SKU</label><input className="input" value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} placeholder="Auto-generated if empty" /></div>
                <div className="input-group"><label>Barcode</label><input className="input" value={form.barcode} onChange={e => setForm({ ...form, barcode: e.target.value })} placeholder="EAN-13, UPC, etc." /></div>
                <div className="input-group"><label>Category *</label><select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}><option value="">Select category</option>{categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select></div>
                <div className="input-group"><label>Unit</label><select className="input" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })}>{['pcs','kg','g','l','ml','box','pack','m','cm'].map(u => <option key={u}>{u}</option>)}</select></div>
                <div className="input-group"><label>Cost Price</label><input type="number" className="input" value={form.costPrice} onChange={e => setForm({ ...form, costPrice: e.target.value })} placeholder="0.00" min="0" step="0.01" /></div>
                <div className="input-group"><label>Sale Price *</label><input type="number" className="input" value={form.salePrice} onChange={e => setForm({ ...form, salePrice: e.target.value })} placeholder="0.00" min="0" step="0.01" /></div>
                <div className="input-group"><label>Tax Rate (%)</label><input type="number" className="input" value={form.taxRate} onChange={e => setForm({ ...form, taxRate: e.target.value })} placeholder="0" min="0" max="100" /></div>
                <div className="input-group"><label>Current Stock</label><input type="number" className="input" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} placeholder="0" min="0" /></div>
                <div className="input-group"><label>Min Stock Alert</label><input type="number" className="input" value={form.minStock} onChange={e => setForm({ ...form, minStock: e.target.value })} placeholder="5" min="0" /></div>
                <div className="input-group" style={{ gridColumn: '1/-1' }}><label>Description</label><textarea className="input" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional description" /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : editProduct ? 'Update Product' : 'Create Product'}</button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
