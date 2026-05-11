'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import { FiPlus, FiTrash2, FiSave, FiTag, FiSettings } from 'react-icons/fi';

const CATEGORY_COLORS = ['#6c63ff','#00d4aa','#ff4d6d','#ffa94d','#51cf66','#38bdf8','#a78bfa','#f687b3'];

export default function SettingsPage() {
  const { apiFetch } = useApi();
  const [tab,        setTab]        = useState('store');
  const [categories, setCategories] = useState([]);
  const [catForm,    setCatForm]    = useState({ name:'', color:'#6c63ff', description:'' });
  const [saving,     setSaving]     = useState(false);

  useEffect(() => { loadCategories(); }, []);

  const loadCategories = async () => {
    try { const res = await apiFetch('/api/categories'); setCategories(res.categories); } catch {}
  };

  const handleAddCategory = async () => {
    if (!catForm.name) return toast.error('Category name required');
    setSaving(true);
    try {
      await apiFetch('/api/categories', { method:'POST', body: JSON.stringify(catForm) });
      toast.success('Category added!');
      setCatForm({ name:'', color:'#6c63ff', description:'' });
      loadCategories();
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const handleDeleteCategory = async (id) => {
    if (!confirm('Delete this category?')) return;
    try {
      await apiFetch(`/api/categories/${id}`, { method:'DELETE' });
      toast.success('Category deleted');
      loadCategories();
    } catch (err) { toast.error(err.message); }
  };

  return (
    <AppLayout>
      <div className="fade-in">
        <div className="page-header"><h1 className="page-title">Settings</h1></div>

        <div style={{ display:'flex', gap:8, marginBottom:24 }}>
          {[{ id:'store', label:'🏬 Store Settings' }, { id:'categories', label:'🏷️ Categories' }].map(t => (
            <button key={t.id} className={`btn ${tab === t.id ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </div>

        {tab === 'store' && (
          <div className="grid-2" style={{ gap:20 }}>
            <div className="card" style={{ gridColumn:'1/-1' }}>
              <h3 style={{ fontFamily:'Syne, sans-serif', fontSize:'1rem', marginBottom:20 }}>
                <FiSettings size={16} style={{ verticalAlign:'middle', marginRight:8 }}/>Store Information
              </h3>
              <div className="grid-2" style={{ gap:14 }}>
                <div className="input-group"><label>Store Name</label><input className="input" defaultValue="Main Store"/></div>
                <div className="input-group"><label>Tax Number (GST/VAT)</label><input className="input" placeholder="e.g. GST 123456789"/></div>
                <div className="input-group"><label>Phone</label><input className="input" placeholder="+1 555 0100"/></div>
                <div className="input-group"><label>Email</label><input type="email" className="input" placeholder="store@example.com"/></div>
                <div className="input-group" style={{ gridColumn:'1/-1' }}><label>Address</label><input className="input" placeholder="123 Main Street, City, State, ZIP"/></div>
                <div className="input-group">
                  <label>Currency</label>
                  <select className="input">
                    {['USD - US Dollar','EUR - Euro','GBP - British Pound','INR - Indian Rupee','PKR - Pakistani Rupee','CAD - Canadian Dollar','AUD - Australian Dollar'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="input-group"><label>Default Tax Rate (%)</label><input type="number" className="input" defaultValue="0" min="0" max="100"/></div>
              </div>
              <div style={{ marginTop:20, display:'flex', justifyContent:'flex-end' }}>
                <button className="btn btn-primary" onClick={() => toast.success('Settings saved!')}><FiSave size={15}/> Save Settings</button>
              </div>
            </div>

            <div className="card">
              <h3 style={{ fontFamily:'Syne, sans-serif', fontSize:'1rem', marginBottom:16 }}>Receipt Settings</h3>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {[
                  { label:'Show logo on receipt',           checked:true  },
                  { label:'Show tax breakdown',             checked:true  },
                  { label:'Show cashier name',              checked:false },
                  { label:'Print receipt automatically',    checked:false },
                  { label:'Show loyalty points on receipt', checked:true  },
                ].map((opt,i) => (
                  <label key={i} style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer', fontSize:'0.875rem', color:'var(--text)', textTransform:'none', letterSpacing:'normal', fontWeight:400 }}>
                    <input type="checkbox" defaultChecked={opt.checked} style={{ accentColor:'var(--accent)', width:16, height:16 }}/>{opt.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 style={{ fontFamily:'Syne, sans-serif', fontSize:'1rem', marginBottom:16 }}>Notification Preferences</h3>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {[
                  { label:'Low stock alerts',         checked:true  },
                  { label:'Daily sales summary',      checked:false },
                  { label:'New sale notification',    checked:false },
                  { label:'Failed login attempts',    checked:true  },
                ].map((opt,i) => (
                  <label key={i} style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer', fontSize:'0.875rem', color:'var(--text)', textTransform:'none', letterSpacing:'normal', fontWeight:400 }}>
                    <input type="checkbox" defaultChecked={opt.checked} style={{ accentColor:'var(--accent)', width:16, height:16 }}/>{opt.label}
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'categories' && (
          <div className="grid-2" style={{ gap:20 }}>
            {/* Add */}
            <div className="card">
              <h3 style={{ fontFamily:'Syne, sans-serif', fontSize:'1rem', marginBottom:20 }}>
                <FiTag size={15} style={{ verticalAlign:'middle', marginRight:8 }}/>Add Category
              </h3>
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                <div className="input-group">
                  <label>Category Name *</label>
                  <input className="input" value={catForm.name} onChange={e => setCatForm({...catForm, name:e.target.value})} placeholder="e.g. Electronics" onKeyDown={e => e.key==='Enter' && handleAddCategory()}/>
                </div>
                <div className="input-group">
                  <label>Color</label>
                  <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                    {CATEGORY_COLORS.map(c => (
                      <div key={c} onClick={() => setCatForm({...catForm, color:c})}
                        style={{ width:28, height:28, borderRadius:'50%', background:c, cursor:'pointer', outline: catForm.color===c ? '3px solid white' : 'none', outlineOffset:2, border: catForm.color===c ? `2px solid ${c}` : '2px solid transparent' }}/>
                    ))}
                  </div>
                </div>
                <div className="input-group">
                  <label>Description</label>
                  <input className="input" value={catForm.description} onChange={e => setCatForm({...catForm, description:e.target.value})} placeholder="Optional description"/>
                </div>
                <button className="btn btn-primary" onClick={handleAddCategory} disabled={saving}>
                  <FiPlus size={15}/>{saving ? 'Adding...' : 'Add Category'}
                </button>
              </div>
            </div>

            {/* List */}
            <div className="card">
              <h3 style={{ fontFamily:'Syne, sans-serif', fontSize:'1rem', marginBottom:20 }}>All Categories ({categories.length})</h3>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {categories.map(c => (
                  <div key={c._id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 14px', background:'var(--bg)', borderRadius:10, border:'1px solid var(--border)' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <div style={{ width:16, height:16, borderRadius:'50%', background:c.color, flexShrink:0 }}/>
                      <div>
                        <div style={{ fontWeight:600, fontSize:'0.875rem' }}>{c.name}</div>
                        {c.description && <div style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>{c.description}</div>}
                      </div>
                    </div>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDeleteCategory(c._id)}><FiTrash2 size={13}/></button>
                  </div>
                ))}
                {categories.length === 0 && (
                  <div style={{ textAlign:'center', padding:'30px', color:'var(--text-muted)', fontSize:'0.875rem' }}>No categories yet. Add one!</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
