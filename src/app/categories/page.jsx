'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import { FiPlus, FiEdit2, FiTrash2, FiSearch, FiPackage, FiAlertTriangle } from 'react-icons/fi';

const emptyForm = { name: '', slug: '', color: '#000000', description: '' };

export default function CategoriesPage() {
  const { apiFetch } = useApi();
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editCategory, setEditCategory] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadCategories(); }, [search, page]);

  const loadCategories = async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      const res = await apiFetch(`/api/categories?${params}`);
      setCategories(res.categories); setTotal(res.total);
    } catch {}
  };

  const openAdd = () => { setEditCategory(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (c) => {
    setEditCategory(c);
    setForm({ name: c.name, slug: c.slug, color: c.color, description: c.description || '' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name) return toast.error('Name is required');
    setSaving(true);
    try {
      const payload = { ...form };
      if (editCategory) {
        await apiFetch(`/api/Categories/${editCategory._id}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success('Category updated');
      } else {
        await apiFetch('/api/categories', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('Category created');
      }
      setShowModal(false); loadCategories();
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this category?')) return;
    try { await apiFetch(`/api/categories/${id}`, { method: 'DELETE' }); toast.success('Deleted'); loadCategories(); } catch (err) { toast.error(err.message); }
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <AppLayout>
      <div className="fade-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">Categories</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>{total} categories in catalog</p>
          </div>
          <button className="btn btn-primary" onClick={openAdd}><FiPlus size={16} /> Add Category</button>
        </div>

        <div className="card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <FiSearch size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input className="input" style={{ paddingLeft: 36 }} placeholder="Search by name or slug..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr><th>Category</th><th>Slug</th><th>Description</th><th>Color</th><th>Actions</th></tr></thead>
            <tbody>
              {categories.map(c => (
                <tr key={c._id}>
                  <td><div style={{ fontWeight: 600 }}>{c.name}</div></td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{c.slug}</td>
                  <td><div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.description}</div></td>
                  <td><div style={{ width: 20, height: 20, borderRadius: 4, background: c.color }}></div></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-sm btn-secondary" onClick={() => openEdit(c)}><FiEdit2 size={13} /></button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(c._id)}><FiTrash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {categories.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}><FiPackage size={32} style={{ display: 'block', margin: '0 auto 8px' }} />No categories found</td></tr>}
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
              <h3 style={{ fontFamily: 'Syne, sans-serif' }}>{editCategory ? 'Edit Category' : 'Add Category'}</h3>
              <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="grid-2" style={{ gap: 14 }}>
                <div className="input-group" style={{ gridColumn: '1/-1' }}><label>Category Name *</label><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Electronics" /></div>
                <div className="input-group"><label>Slug</label><input className="input" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="Auto-generated if empty" /></div>
                <div className="input-group"><label>Color</label><input type="color" className="input" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} /></div>
                <div className="input-group" style={{ gridColumn: '1/-1' }}><label>Description</label><textarea className="input" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional description" /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : editCategory ? 'Update Category' : 'Create Category'}</button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}