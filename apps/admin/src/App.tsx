import React, { useState, useEffect, useCallback } from 'react';

const API = '/api';

function api(path: string, opts?: RequestInit) {
  const token = localStorage.getItem('token');
  return fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...opts,
  }).then((r) => r.json());
}

// ── Types ──────────────────────────────────────────────────────
interface Product { id: string; name: string; sku: string; price: string; stock: number; created_at: string; }
interface User { id: string; email: string; name: string; role: string; created_at: string; }

// ── Login Page ─────────────────────────────────────────────────
function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [form, setForm] = useState({ email: '', name: '', password: '' });
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const body = mode === 'login'
        ? { email: form.email, password: form.password }
        : { email: form.email, name: form.name, password: form.password };
      const res = await api(mode === 'login' ? '/auth/login' : '/auth/register', {
        method: 'POST', body: JSON.stringify(body),
      });
      if (!res.success) { setError(res.error); return; }
      localStorage.setItem('token', res.data.token);
      onLogin();
    } catch { setError('Network error'); }
    finally { setLoading(false); }
  }

  return (
    <div style={s.center}>
      <div style={s.card}>
        <h2 style={{ margin: '0 0 20px', color: '#1e293b' }}>☁️ CloudERP Admin</h2>
        <div style={s.tabs}>
          <button style={{ ...s.tab, ...(mode === 'login' ? s.tabActive : {}) }} onClick={() => setMode('login')}>Login</button>
          <button style={{ ...s.tab, ...(mode === 'register' ? s.tabActive : {}) }} onClick={() => setMode('register')}>Register</button>
        </div>
        <form onSubmit={submit}>
          {mode === 'register' && (
            <input style={s.input} placeholder="Name" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          )}
          <input style={s.input} placeholder="Email" type="email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input style={s.input} placeholder="Password" type="password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          {error && <p style={s.err}>{error}</p>}
          <button style={s.btn} disabled={loading}>{loading ? '...' : mode === 'login' ? 'Login' : 'Register'}</button>
        </form>
      </div>
    </div>
  );
}

// ── Products Tab ───────────────────────────────────────────────
function ProductsTab() {
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState({ name: '', sku: '', price: '', stock: '' });
  const [editing, setEditing] = useState<Product | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(() =>
    api('/products').then((r) => r.success && setProducts(r.data)), []);

  useEffect(() => { load(); }, [load]);

  function flash(m: string) { setMsg(m); setTimeout(() => setMsg(''), 2500); }

  async function create(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const res = await api('/products', { method: 'POST', body: JSON.stringify({ name: form.name, sku: form.sku, price: Number(form.price), stock: Number(form.stock) }) });
    if (!res.success) { setError(res.error); return; }
    setForm({ name: '', sku: '', price: '', stock: '' });
    flash('Product created'); load();
  }

  async function update(e: React.FormEvent) {
    e.preventDefault(); if (!editing) return;
    const res = await api(`/products/${editing.id}`, { method: 'PUT', body: JSON.stringify({ name: form.name, price: Number(form.price), stock: Number(form.stock) }) });
    if (!res.success) { setError(res.error); return; }
    setEditing(null); setForm({ name: '', sku: '', price: '', stock: '' });
    flash('Product updated'); load();
  }

  async function del(id: string) {
    if (!confirm('Delete this product?')) return;
    await api(`/products/${id}`, { method: 'DELETE' });
    flash('Product deleted'); load();
  }

  function startEdit(p: Product) {
    setEditing(p);
    setForm({ name: p.name, sku: p.sku, price: p.price, stock: String(p.stock) });
  }

  return (
    <div>
      <h3 style={s.sectionTitle}>Products</h3>
      <form onSubmit={editing ? update : create} style={s.row}>
        <input style={s.input2} placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input style={s.input2} placeholder="SKU" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required={!editing} disabled={!!editing} />
        <input style={s.input2} placeholder="Price" type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
        <input style={s.input2} placeholder="Stock" type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required />
        <button style={s.btn2}>{editing ? 'Update' : 'Add'}</button>
        {editing && <button type="button" style={{ ...s.btn2, background: '#64748b' }} onClick={() => { setEditing(null); setForm({ name: '', sku: '', price: '', stock: '' }); }}>Cancel</button>}
      </form>
      {error && <p style={s.err}>{error}</p>}
      {msg && <p style={s.ok}>{msg}</p>}
      <table style={s.table}>
        <thead><tr>{['Name', 'SKU', 'Price', 'Stock', 'Created', 'Actions'].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} style={s.tr}>
              <td style={s.td}>{p.name}</td>
              <td style={s.td}><code>{p.sku}</code></td>
              <td style={s.td}>${Number(p.price).toFixed(2)}</td>
              <td style={s.td}>{p.stock}</td>
              <td style={s.td}>{new Date(p.created_at).toLocaleDateString()}</td>
              <td style={s.td}>
                <button style={s.btnEdit} onClick={() => startEdit(p)}>Edit</button>
                <button style={s.btnDel} onClick={() => del(p.id)}>Delete</button>
              </td>
            </tr>
          ))}
          {products.length === 0 && <tr><td colSpan={6} style={{ ...s.td, textAlign: 'center', color: '#94a3b8' }}>No products yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// ── Users Tab ──────────────────────────────────────────────────
function UsersTab() {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/users').then((r) => {
      if (r.success) setUsers(r.data);
      else setError(r.error || 'Access denied — admin role required');
    });
  }, []);

  return (
    <div>
      <h3 style={s.sectionTitle}>Users</h3>
      {error && <p style={s.err}>{error}</p>}
      <table style={s.table}>
        <thead><tr>{['Name', 'Email', 'Role', 'Joined'].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} style={s.tr}>
              <td style={s.td}>{u.name}</td>
              <td style={s.td}>{u.email}</td>
              <td style={s.td}><span style={{ ...s.badge, background: u.role === 'admin' ? '#7c3aed' : '#0ea5e9' }}>{u.role}</span></td>
              <td style={s.td}>{new Date(u.created_at).toLocaleDateString()}</td>
            </tr>
          ))}
          {users.length === 0 && !error && <tr><td colSpan={4} style={{ ...s.td, textAlign: 'center', color: '#94a3b8' }}>No users</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// ── Health Tab ─────────────────────────────────────────────────
function HealthTab() {
  const [health, setHealth] = useState<any>(null);

  useEffect(() => { api('/health').then(setHealth); }, []);

  return (
    <div>
      <h3 style={s.sectionTitle}>API Health</h3>
      {health && (
        <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 8, padding: 20 }}>
          <p style={{ margin: 0, color: '#16a34a', fontWeight: 600 }}>✅ Status: {health.status}</p>
          <p style={{ margin: '8px 0 0', color: '#64748b', fontSize: 13 }}>Timestamp: {health.timestamp}</p>
        </div>
      )}
    </div>
  );
}

// ── Dashboard ──────────────────────────────────────────────────
function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<'products' | 'users' | 'health'>('products');

  return (
    <div style={s.page}>
      <div style={s.navbar}>
        <span style={{ fontWeight: 700, fontSize: 18 }}>☁️ CloudERP Admin</span>
        <button style={s.logoutBtn} onClick={onLogout}>Logout</button>
      </div>
      <div style={s.container}>
        <div style={s.tabBar}>
          {(['products', 'users', 'health'] as const).map((t) => (
            <button key={t} style={{ ...s.navTab, ...(tab === t ? s.navTabActive : {}) }} onClick={() => setTab(t)}>
              {t === 'products' ? '📦 Products' : t === 'users' ? '👥 Users' : '💚 Health'}
            </button>
          ))}
        </div>
        <div style={s.content}>
          {tab === 'products' && <ProductsTab />}
          {tab === 'users' && <UsersTab />}
          {tab === 'health' && <HealthTab />}
        </div>
      </div>
    </div>
  );
}

// ── App ────────────────────────────────────────────────────────
export default function App() {
  const [authed, setAuthed] = useState(!!localStorage.getItem('token'));

  return authed
    ? <Dashboard onLogout={() => { localStorage.removeItem('token'); setAuthed(false); }} />
    : <LoginPage onLogin={() => setAuthed(true)} />;
}

// ── Styles ─────────────────────────────────────────────────────
const s: Record<string, React.CSSProperties> = {
  center: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', fontFamily: 'system-ui,sans-serif' },
  card: { background: '#fff', borderRadius: 12, padding: 32, width: 360, boxShadow: '0 4px 24px rgba(0,0,0,.08)' },
  tabs: { display: 'flex', marginBottom: 16, background: '#f1f5f9', borderRadius: 8, padding: 3 },
  tab: { flex: 1, padding: '8px 0', border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: 6, fontWeight: 500 },
  tabActive: { background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,.1)' },
  input: { width: '100%', padding: '10px 12px', marginBottom: 12, border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' },
  btn: { width: '100%', padding: '11px 0', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer', fontSize: 15 },
  err: { color: '#ef4444', fontSize: 13, margin: '0 0 10px' },
  ok: { color: '#16a34a', fontSize: 13, margin: '4px 0' },
  page: { minHeight: '100vh', background: '#f8fafc', fontFamily: 'system-ui,sans-serif' },
  navbar: { background: '#6366f1', color: '#fff', padding: '14px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  logoutBtn: { padding: '6px 16px', background: 'rgba(255,255,255,.2)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 500 },
  container: { maxWidth: 1100, margin: '0 auto', padding: '24px 16px' },
  tabBar: { display: 'flex', gap: 8, marginBottom: 20 },
  navTab: { padding: '8px 20px', border: 'none', background: '#e2e8f0', borderRadius: 8, cursor: 'pointer', fontWeight: 500, fontSize: 14 },
  navTabActive: { background: '#6366f1', color: '#fff' },
  content: { background: '#fff', borderRadius: 12, padding: 24, boxShadow: '0 1px 6px rgba(0,0,0,.06)' },
  sectionTitle: { margin: '0 0 16px', color: '#1e293b', fontSize: 18 },
  row: { display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  input2: { padding: '8px 12px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, flex: 1, minWidth: 100 },
  btn2: { padding: '8px 20px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 14 },
  th: { textAlign: 'left', padding: '10px 12px', background: '#f8fafc', color: '#64748b', fontWeight: 600, borderBottom: '2px solid #e2e8f0' },
  td: { padding: '10px 12px', borderBottom: '1px solid #f1f5f9' },
  tr: { transition: 'background .15s' },
  btnEdit: { padding: '4px 12px', background: '#e0e7ff', color: '#4f46e5', border: 'none', borderRadius: 6, cursor: 'pointer', marginRight: 6, fontWeight: 500 },
  btnDel: { padding: '4px 12px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 500 },
  badge: { padding: '2px 10px', borderRadius: 20, color: '#fff', fontSize: 12, fontWeight: 600 },
};
