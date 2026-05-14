'use client';
import { useState, useEffect, useRef } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useApi } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import { FiSearch, FiPlus, FiMinus, FiTrash2, FiUser, FiPrinter, FiX, FiCheck, FiCreditCard, FiDollarSign, FiShoppingCart, FiSmartphone, FiRefreshCw, FiBarcode } from 'react-icons/fi';

const PAYMENT_METHODS = [
  { id: 'cash', label: 'Cash', icon: FiDollarSign },
  { id: 'card', label: 'Card', icon: FiCreditCard },
  { id: 'wallet', label: 'Wallet', icon: FiSmartphone },
  { id: 'credit', label: 'Credit', icon: FiUser },
];

function calcItem(item) {
  const discounted = item.discountType === 'percent'
    ? item.unitPrice * (1 - item.discount / 100)
    : item.unitPrice - item.discount;
  const taxAmount = discounted * item.quantity * (item.taxRate / 100);
  const total = discounted * item.quantity + taxAmount;
  return { ...item, taxAmount: parseFloat(taxAmount.toFixed(2)), total: parseFloat(total.toFixed(2)) };
}

export default function SalesPage() {
  const { apiFetch } = useApi();
  const barcodeRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerResults, setCustomerResults] = useState([]);
  const [overallDiscount, setOverallDiscount] = useState(0);
  const [overallDiscountType, setOverallDiscountType] = useState('percent');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [lastSale, setLastSale] = useState(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const subtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const itemDiscounts = cart.reduce((sum, i) => {
    const d = i.discountType === 'percent' ? i.unitPrice * i.quantity * (i.discount / 100) : i.discount * i.quantity;
    return sum + d;
  }, 0);
  const afterItemDiscount = subtotal - itemDiscounts;
  const overallDiscountAmt = overallDiscountType === 'percent' ? afterItemDiscount * (overallDiscount / 100) : overallDiscount;
  const taxTotal = cart.reduce((sum, i) => sum + i.taxAmount, 0);
  const total = afterItemDiscount - overallDiscountAmt + taxTotal;
  const change = parseFloat(amountPaid || '0') - total;

  useEffect(() => {
    loadProducts();
    loadCategories();
    barcodeRef.current?.focus();
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadProducts, 300);
    return () => clearTimeout(timer);
  }, [search, selectedCategory]);

  const loadProducts = async () => {
    try {
      const params = new URLSearchParams({ limit: '48' });
      if (search) params.set('search', search);
      if (selectedCategory) params.set('category', selectedCategory);
      const res = await apiFetch(`/api/products?${params}`);
      setProducts(res.products);
    } catch {}
  };

  const loadCategories = async () => {
    try {
      const res = await apiFetch('/api/categories');
      setCategories(res.categories);
    } catch {}
  };

  const searchCustomers = async (q) => {
    if (!q) return setCustomerResults([]);
    try {
      const res = await apiFetch(`/api/customers?search=${q}&limit=5`);
      setCustomerResults(res.customers);
    } catch {}
  };

  const addToCart = (product) => {
    if (product.stock === 0) return toast.error('Out of stock!');
    setCart(prev => {
      const existing = prev.find(i => i.product === product._id);
      if (existing) {
        if (existing.quantity >= product.stock) { toast.error('Not enough stock!'); return prev; }
        return prev.map(i => i.product === product._id ? calcItem({ ...i, quantity: i.quantity + 1 }) : i);
      }
      return [...prev, calcItem({ product: product._id, productName: product.name, sku: product.sku, quantity: 1, unitPrice: product.salePrice, costPrice: product.costPrice, discount: 0, discountType: 'percent', taxRate: product.taxRate, taxAmount: 0, total: 0, stock: product.stock })];
    });
  };

  const updateQty = (productId, delta) => {
    setCart(prev => prev.map(i => {
      if (i.product !== productId) return i;
      const newQty = i.quantity + delta;
      if (newQty <= 0) return i;
      if (newQty > i.stock) { toast.error('Not enough stock!'); return i; }
      return calcItem({ ...i, quantity: newQty });
    }));
  };

  const updateItemDiscount = (productId, discount, type) => {
    setCart(prev => prev.map(i => i.product === productId ? calcItem({ ...i, discount, discountType: type }) : i));
  };

  const removeFromCart = (productId) => setCart(prev => prev.filter(i => i.product !== productId));

  const clearCart = () => {
    setCart([]); setCustomer(null); setOverallDiscount(0);
    setAmountPaid(''); setNotes('');
  };

  const handleBarcode = (e) => {
    if (e.key === 'Enter') {
      const val = e.target.value.trim();
      if (!val) return;
      const found = products.find(p => p.barcode === val || p.sku === val);
      if (found) { addToCart(found); setSearch(''); }
      else toast.error(`Product not found: ${val}`);
    }
  };

  const handleCheckout = async (printReceipt = false) => {
    if (cart.length === 0) return toast.error('Cart is empty');
    if (paymentMethod === 'cash' && parseFloat(amountPaid || '0') < total) return toast.error('Insufficient payment amount');
    setLoading(true);
    try {
      const saleData = {
        customer: customer?._id,
        items: cart.map(({ stock, ...i }) => i),
        subtotal: parseFloat(subtotal.toFixed(2)),
        discountAmount: parseFloat(overallDiscountAmt.toFixed(2)),
        discountType: overallDiscountType,
        taxAmount: parseFloat(taxTotal.toFixed(2)),
        total: parseFloat(total.toFixed(2)),
        payments: [{ method: paymentMethod, amount: parseFloat(amountPaid || total.toFixed(2)) }],
        amountPaid: parseFloat(amountPaid || total.toFixed(2)),
        change: Math.max(0, change),
        notes,
      };
      const sale = await apiFetch('/api/sales', { method: 'POST', body: JSON.stringify(saleData) });
      if (printReceipt) printReceipt(sale);
      setLastSale(sale);
      toast.success(`Sale complete! Invoice: ${sale.invoiceNumber}`);
      clearCart();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="pos-layout" style={{ height: 'calc(100vh - 48px)' }}>
        {/* LEFT: Products */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
          <div style={{ position: 'relative' }}>
            {/* <FiBarcode size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} /> */}
            <input ref={barcodeRef} className="input" style={{ paddingLeft: 36 }} placeholder="Search products or scan barcode + Enter..." value={search} onChange={e => setSearch(e.target.value)} onKeyDown={handleBarcode} />
          </div>

          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
            <button className={`btn btn-sm ${!selectedCategory ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSelectedCategory('')}>All</button>
            {(categories || []).map(c => (
              <button key={c._id} className={`btn btn-sm ${selectedCategory === c._id ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSelectedCategory(selectedCategory === c._id ? '' : c._id)} style={{ whiteSpace: 'nowrap' }}>{c.name}</button>
            ))}
          </div>

          <div className="product-grid" style={{ flex: 1, overflowY: 'auto' }}>
            {products.map(product => (
              <div key={product._id} className={`product-card ${product.stock === 0 ? 'out-of-stock' : ''}`} onClick={() => addToCart(product)}>
                <div style={{ height: 40, borderRadius: 8, background: product.category?.color ? `${product.category.color}22` : 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>📦</div>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, lineHeight: 1.3 }}>{product.name}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--accent)', fontWeight: 700, fontSize: '0.95rem' }}>${product.salePrice.toFixed(2)}</span>
                  <span style={{ fontSize: '0.72rem', color: product.stock > 0 ? 'var(--text-dim)' : 'var(--danger)' }}>{product.stock > 0 ? `${product.stock} left` : 'Out of stock'}</span>
                </div>
              </div>
            ))}
            {products.length === 0 && <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No products found</div>}
          </div>
        </div>

        {/* RIGHT: Cart */}
        <div className="cart-panel">
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FiShoppingCart size={17} />
              <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.95rem' }}>Cart</span>
              {cart.length > 0 && <span className="badge badge-accent" style={{ fontSize: '0.7rem' }}>{cart.length}</span>}
            </div>
            {cart.length > 0 && <button className="btn btn-sm btn-ghost" onClick={clearCart}><FiRefreshCw size={13} /> Clear</button>}
          </div>

          {/* Customer */}
          <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', position: 'relative' }}>
            {customer ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', fontWeight: 700, fontSize: '0.8rem' }}>{customer.name.charAt(0)}</div>
                  <div>
                    <div style={{ fontSize: '0.83rem', fontWeight: 600 }}>{customer.name}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{customer.loyaltyPoints} pts · ${customer.creditBalance.toFixed(2)} credit</div>
                  </div>
                </div>
                <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setCustomer(null)}><FiX size={14} /></button>
              </div>
            ) : (
              <div style={{ position: 'relative' }}>
                <FiUser size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input className="input" style={{ paddingLeft: 32, fontSize: '0.82rem', height: 36 }} placeholder="Search customer..." value={customerSearch} onChange={e => { setCustomerSearch(e.target.value); searchCustomers(e.target.value); }} />
                {customerResults.length > 0 && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, zIndex: 50, overflow: 'hidden', marginTop: 4 }}>
                    {customerResults.map(c => (
                      <div key={c._id} style={{ padding: '8px 12px', cursor: 'pointer', fontSize: '0.83rem' }} onClick={() => { setCustomer(c); setCustomerSearch(''); setCustomerResults([]); }} onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <div style={{ fontWeight: 600 }}>{c.name}</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{c.phone}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cart Items */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {cart.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12, color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '2rem' }}>🛒</div>
                <div style={{ fontSize: '0.875rem' }}>Cart is empty</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Click products to add them</div>
              </div>
            ) : cart.map(item => (
              <div key={item.product} style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.83rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.productName}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>${item.unitPrice.toFixed(2)} each</div>
                  </div>
                  <button style={{ color: 'var(--danger)', background: 'var(--danger-light)', borderRadius: 6, padding: 4, border: 'none', cursor: 'pointer', display: 'flex' }} onClick={() => removeFromCart(item.product)}><FiTrash2 size={12} /></button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button className="btn btn-icon btn-sm btn-ghost" style={{ padding: 4, borderRadius: 6 }} onClick={() => updateQty(item.product, -1)}><FiMinus size={12} /></button>
                    <span style={{ fontSize: '0.875rem', fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{item.quantity}</span>
                    <button className="btn btn-icon btn-sm btn-ghost" style={{ padding: 4, borderRadius: 6 }} onClick={() => updateQty(item.product, 1)}><FiPlus size={12} /></button>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input type="number" min="0" className="input" style={{ width: 52, padding: '3px 6px', fontSize: '0.78rem', height: 28 }} value={item.discount || ''} placeholder="0" onChange={e => updateItemDiscount(item.product, parseFloat(e.target.value) || 0, item.discountType)} />
                    <button className="btn btn-icon btn-sm btn-ghost" style={{ padding: '3px 6px', borderRadius: 6, fontSize: '0.72rem' }} onClick={() => updateItemDiscount(item.product, item.discount, item.discountType === 'percent' ? 'amount' : 'percent')}>{item.discountType === 'percent' ? '%' : '$'}</button>
                  </div>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent)', minWidth: 52, textAlign: 'right' }}>${item.total.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Totals & Checkout */}
          {cart.length > 0 && (
            <div style={{ borderTop: '1px solid var(--border)', padding: '12px 16px' }}>
              <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
                <input type="number" className="input" style={{ flex: 1, height: 32, fontSize: '0.82rem' }} placeholder="Overall discount" value={overallDiscount || ''} onChange={e => setOverallDiscount(parseFloat(e.target.value) || 0)} />
                <button className="btn btn-sm btn-ghost" onClick={() => setOverallDiscountType(t => t === 'percent' ? 'amount' : 'percent')} style={{ minWidth: 40 }}>{overallDiscountType === 'percent' ? '%' : '$'}</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.83rem', marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                {itemDiscounts > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}><span>Item Discounts</span><span>-${itemDiscounts.toFixed(2)}</span></div>}
                {overallDiscountAmt > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}><span>Discount</span><span>-${overallDiscountAmt.toFixed(2)}</span></div>}
                {taxTotal > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}><span>Tax</span><span>+${taxTotal.toFixed(2)}</span></div>}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.1rem', paddingTop: 6, borderTop: '1px solid var(--border)', marginTop: 4 }}>
                  <span style={{ fontFamily: 'Syne, sans-serif' }}>Total</span>
                  <span style={{ color: 'var(--accent)' }}>${total.toFixed(2)}</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 10 }}>
                {PAYMENT_METHODS.map(m => (
                  <button key={m.id} className={`btn btn-sm ${paymentMethod === m.id ? 'btn-primary' : 'btn-ghost'}`} style={{ justifyContent: 'center' }} onClick={() => setPaymentMethod(m.id)}>
                    <m.icon size={13} /> {m.label}
                  </button>
                ))}
              </div>

              {paymentMethod === 'cash' && (
                <div style={{ marginBottom: 8 }}>
                  <input type="number" className="input" style={{ height: 36, fontSize: '0.9rem' }} placeholder={`Amount tendered (min $${total.toFixed(2)})`} value={amountPaid} onChange={e => setAmountPaid(e.target.value)} />
                  {parseFloat(amountPaid) >= total && (
                    <div style={{ marginTop: 4, fontSize: '0.8rem', color: 'var(--success)', textAlign: 'right' }}>Change: ${Math.max(0, change).toFixed(2)}</div>
                  )}
                </div>
              )}

              <button className="btn btn-success" style={{ width: '100%', justifyContent: 'center', fontSize: '0.95rem', padding: '12px' }} onClick={handleCheckout} disabled={loading}>
                <FiCheck size={17} />{loading ? 'Processing...' : `Charge $${total.toFixed(2)}`}
              </button>
            </div>
          )}

          {lastSale && (
            <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center' }}>
              <button className="btn btn-sm btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => window.print()}>
                <FiPrinter size={14} /> Print Receipt
              </button>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{lastSale.invoiceNumber}</div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
