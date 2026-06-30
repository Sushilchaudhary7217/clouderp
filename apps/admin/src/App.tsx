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

interface DashboardStats {
  total_users: number;
  total_products: number;
  active_employees: number;
  active_customers: number;
  total_orders: number;
  total_revenue: number;
  paid_invoices: number;
}

interface Department { id: string; name: string; created_at: string; }

interface Employee {
  id: string;
  employee_code: string;
  name: string;
  email: string;
  designation: string;
  join_date: string;
  salary: string;
  created_at: string;
}

interface Leave {
  id: string;
  employee_id: string;
  employee_name: string;
  leave_type: 'Annual' | 'Sick' | 'Casual';
  from_date: string;
  to_date: string;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  city: string;
  created_at: string;
}

interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  status: 'pending' | 'confirmed' | 'delivered' | 'cancelled';
  total_amount: string;
  created_at: string;
}

interface Invoice {
  id: string;
  invoice_number: string;
  customer_name: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  total_amount: string;
  due_date: string;
  created_at: string;
}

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

// ── Dashboard Stats Tab ────────────────────────────────────────
function DashboardTab() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/dashboard/stats').then((r) => {
      if (r.success) setStats(r.data);
      else setError(r.error || 'Failed to load stats');
    }).catch(() => setError('Network error'));
  }, []);

  const cards: { key: keyof DashboardStats; label: string; emoji: string; color: string; bg: string }[] = [
    { key: 'total_users',       label: 'Total Users',        emoji: '👥', color: '#4f46e5', bg: '#eef2ff' },
    { key: 'total_products',    label: 'Total Products',     emoji: '📦', color: '#0369a1', bg: '#e0f2fe' },
    { key: 'active_employees',  label: 'Active Employees',   emoji: '👔', color: '#0f766e', bg: '#ccfbf1' },
    { key: 'active_customers',  label: 'Active Customers',   emoji: '🤝', color: '#b45309', bg: '#fef3c7' },
    { key: 'total_orders',      label: 'Total Orders',       emoji: '🛒', color: '#7c3aed', bg: '#f5f3ff' },
    { key: 'total_revenue',     label: 'Total Revenue',      emoji: '💰', color: '#15803d', bg: '#f0fdf4' },
    { key: 'paid_invoices',     label: 'Paid Invoices',      emoji: '🧾', color: '#c2410c', bg: '#fff7ed' },
  ];

  return (
    <div>
      <h3 style={s.sectionTitle}>📊 Dashboard Overview</h3>
      {error && <p style={s.err}>{error}</p>}
      {!stats && !error && <p style={{ color: '#94a3b8' }}>Loading stats…</p>}
      {stats && (
        <div style={s.statsGrid}>
          {cards.map(({ key, label, emoji, color, bg }) => (
            <div key={key} style={{ ...s.statCard, background: bg, borderColor: color + '33' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>{emoji}</div>
              <div style={{ fontSize: 28, fontWeight: 700, color }}>{
                key === 'total_revenue'
                  ? `$${Number(stats[key]).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : stats[key].toLocaleString()
              }</div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 4, fontWeight: 500 }}>{label}</div>
            </div>
          ))}
        </div>
      )}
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

// ── HRMS — Departments ─────────────────────────────────────────
function DepartmentsTab() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() =>
    api('/departments').then((r) => r.success && setDepartments(r.data)), []);

  useEffect(() => { load(); }, [load]);

  function flash(m: string) { setMsg(m); setTimeout(() => setMsg(''), 2500); }

  async function add(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const res = await api('/departments', { method: 'POST', body: JSON.stringify({ name }) });
    if (!res.success) { setError(res.error); return; }
    setName(''); flash('Department added'); load();
  }

  async function del(id: string) {
    if (!confirm('Delete this department?')) return;
    await api(`/departments/${id}`, { method: 'DELETE' });
    flash('Department deleted'); load();
  }

  return (
    <div>
      <form onSubmit={add} style={s.row}>
        <input style={s.input2} placeholder="Department name" value={name}
          onChange={(e) => setName(e.target.value)} required />
        <button style={s.btn2}>Add Department</button>
      </form>
      {error && <p style={s.err}>{error}</p>}
      {msg && <p style={s.ok}>{msg}</p>}
      <table style={s.table}>
        <thead><tr>{['Name', 'Created', 'Actions'].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
        <tbody>
          {departments.map((d) => (
            <tr key={d.id} style={s.tr}>
              <td style={s.td}>{d.name}</td>
              <td style={s.td}>{new Date(d.created_at).toLocaleDateString()}</td>
              <td style={s.td}><button style={s.btnDel} onClick={() => del(d.id)}>Delete</button></td>
            </tr>
          ))}
          {departments.length === 0 && <tr><td colSpan={3} style={{ ...s.td, textAlign: 'center', color: '#94a3b8' }}>No departments yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// ── HRMS — Employees ──────────────────────────────────────────
function EmployeesTab() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState({ employee_code: '', name: '', email: '', designation: '', join_date: '', salary: '' });
  const [editing, setEditing] = useState<Employee | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() =>
    api('/employees').then((r) => r.success && setEmployees(r.data)), []);

  useEffect(() => { load(); }, [load]);

  function flash(m: string) { setMsg(m); setTimeout(() => setMsg(''), 2500); }
  function resetForm() { setForm({ employee_code: '', name: '', email: '', designation: '', join_date: '', salary: '' }); setEditing(null); }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const body = { ...form, salary: Number(form.salary) };
    const res = editing
      ? await api(`/employees/${editing.id}`, { method: 'PUT', body: JSON.stringify(body) })
      : await api('/employees', { method: 'POST', body: JSON.stringify(body) });
    if (!res.success) { setError(res.error); return; }
    resetForm(); flash(editing ? 'Employee updated' : 'Employee added'); load();
  }

  async function del(id: string) {
    if (!confirm('Delete this employee?')) return;
    await api(`/employees/${id}`, { method: 'DELETE' });
    flash('Employee deleted'); load();
  }

  function startEdit(emp: Employee) {
    setEditing(emp);
    setForm({ employee_code: emp.employee_code, name: emp.name, email: emp.email, designation: emp.designation, join_date: emp.join_date.slice(0, 10), salary: emp.salary });
  }

  return (
    <div>
      <form onSubmit={save} style={{ ...s.row, flexWrap: 'wrap' }}>
        <input style={s.input2} placeholder="Code" value={form.employee_code} onChange={(e) => setForm({ ...form, employee_code: e.target.value })} required={!editing} disabled={!!editing} />
        <input style={s.input2} placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input style={s.input2} placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input style={s.input2} placeholder="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} required />
        <input style={s.input2} placeholder="Join Date" type="date" value={form.join_date} onChange={(e) => setForm({ ...form, join_date: e.target.value })} required />
        <input style={s.input2} placeholder="Salary" type="number" step="0.01" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} required />
        <button style={s.btn2}>{editing ? 'Update' : 'Add'}</button>
        {editing && <button type="button" style={{ ...s.btn2, background: '#64748b' }} onClick={resetForm}>Cancel</button>}
      </form>
      {error && <p style={s.err}>{error}</p>}
      {msg && <p style={s.ok}>{msg}</p>}
      <table style={s.table}>
        <thead><tr>{['Code', 'Name', 'Email', 'Designation', 'Join Date', 'Salary', 'Actions'].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
        <tbody>
          {employees.map((emp) => (
            <tr key={emp.id} style={s.tr}>
              <td style={s.td}><code>{emp.employee_code}</code></td>
              <td style={s.td}>{emp.name}</td>
              <td style={s.td}>{emp.email}</td>
              <td style={s.td}>{emp.designation}</td>
              <td style={s.td}>{new Date(emp.join_date).toLocaleDateString()}</td>
              <td style={s.td}>${Number(emp.salary).toLocaleString()}</td>
              <td style={s.td}>
                <button style={s.btnEdit} onClick={() => startEdit(emp)}>Edit</button>
                <button style={s.btnDel} onClick={() => del(emp.id)}>Delete</button>
              </td>
            </tr>
          ))}
          {employees.length === 0 && <tr><td colSpan={7} style={{ ...s.td, textAlign: 'center', color: '#94a3b8' }}>No employees yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// ── HRMS — Leaves ─────────────────────────────────────────────
function LeavesTab() {
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [form, setForm] = useState({ employee_id: '', leave_type: 'Annual' as Leave['leave_type'], from_date: '', to_date: '', days: '', reason: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() =>
    api('/leaves').then((r) => r.success && setLeaves(r.data)), []);

  useEffect(() => { load(); }, [load]);

  function flash(m: string) { setMsg(m); setTimeout(() => setMsg(''), 2500); }

  async function apply(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const res = await api('/leaves', { method: 'POST', body: JSON.stringify({ ...form, days: Number(form.days) }) });
    if (!res.success) { setError(res.error); return; }
    setForm({ employee_id: '', leave_type: 'Annual', from_date: '', to_date: '', days: '', reason: '' });
    flash('Leave applied'); load();
  }

  async function updateStatus(id: string, status: 'approved' | 'rejected') {
    const res = await api(`/leaves/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
    if (res.success) { flash(`Leave ${status}`); load(); }
  }

  const statusColors: Record<Leave['status'], { bg: string; color: string }> = {
    pending:  { bg: '#fef9c3', color: '#a16207' },
    approved: { bg: '#dcfce7', color: '#15803d' },
    rejected: { bg: '#fee2e2', color: '#dc2626' },
  };

  return (
    <div>
      <form onSubmit={apply} style={{ ...s.row, flexWrap: 'wrap' }}>
        <input style={s.input2} placeholder="Employee ID" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} required />
        <select style={s.input2} value={form.leave_type} onChange={(e) => setForm({ ...form, leave_type: e.target.value as Leave['leave_type'] })}>
          <option value="Annual">Annual</option>
          <option value="Sick">Sick</option>
          <option value="Casual">Casual</option>
        </select>
        <input style={s.input2} placeholder="From" type="date" value={form.from_date} onChange={(e) => setForm({ ...form, from_date: e.target.value })} required />
        <input style={s.input2} placeholder="To" type="date" value={form.to_date} onChange={(e) => setForm({ ...form, to_date: e.target.value })} required />
        <input style={s.input2} placeholder="Days" type="number" min="1" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} required />
        <input style={s.input2} placeholder="Reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required />
        <button style={s.btn2}>Apply Leave</button>
      </form>
      {error && <p style={s.err}>{error}</p>}
      {msg && <p style={s.ok}>{msg}</p>}
      <table style={s.table}>
        <thead><tr>{['Employee', 'Type', 'From', 'To', 'Days', 'Status', 'Actions'].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
        <tbody>
          {leaves.map((l) => (
            <tr key={l.id} style={s.tr}>
              <td style={s.td}>{l.employee_name}</td>
              <td style={s.td}>{l.leave_type}</td>
              <td style={s.td}>{new Date(l.from_date).toLocaleDateString()}</td>
              <td style={s.td}>{new Date(l.to_date).toLocaleDateString()}</td>
              <td style={s.td}>{l.days}</td>
              <td style={s.td}>
                <span style={{ ...s.badge, background: statusColors[l.status].bg, color: statusColors[l.status].color }}>
                  {l.status}
                </span>
              </td>
              <td style={s.td}>
                {l.status === 'pending' && (
                  <>
                    <button style={{ ...s.btnEdit, background: '#dcfce7', color: '#15803d' }} onClick={() => updateStatus(l.id, 'approved')}>Approve</button>
                    <button style={s.btnDel} onClick={() => updateStatus(l.id, 'rejected')}>Reject</button>
                  </>
                )}
              </td>
            </tr>
          ))}
          {leaves.length === 0 && <tr><td colSpan={7} style={{ ...s.td, textAlign: 'center', color: '#94a3b8' }}>No leave requests</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// ── HRMS Tab (parent with sub-tabs) ───────────────────────────
type HrmsSubTab = 'departments' | 'employees' | 'leaves';

function HrmsTab() {
  const [sub, setSub] = useState<HrmsSubTab>('departments');

  return (
    <div>
      <h3 style={s.sectionTitle}>👔 HRMS</h3>
      <div style={s.subTabBar}>
        {(['departments', 'employees', 'leaves'] as HrmsSubTab[]).map((t) => (
          <button key={t} style={{ ...s.subTab, ...(sub === t ? s.subTabActive : {}) }} onClick={() => setSub(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      <div style={{ marginTop: 16 }}>
        {sub === 'departments' && <DepartmentsTab />}
        {sub === 'employees' && <EmployeesTab />}
        {sub === 'leaves' && <LeavesTab />}
      </div>
    </div>
  );
}

// ── Customers Tab ─────────────────────────────────────────────
function CustomersTab() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', city: '' });
  const [editing, setEditing] = useState<Customer | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() =>
    api('/customers').then((r) => r.success && setCustomers(r.data)), []);

  useEffect(() => { load(); }, [load]);

  function flash(m: string) { setMsg(m); setTimeout(() => setMsg(''), 2500); }
  function resetForm() { setForm({ name: '', email: '', phone: '', company: '', city: '' }); setEditing(null); }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const res = editing
      ? await api(`/customers/${editing.id}`, { method: 'PUT', body: JSON.stringify(form) })
      : await api('/customers', { method: 'POST', body: JSON.stringify(form) });
    if (!res.success) { setError(res.error); return; }
    resetForm(); flash(editing ? 'Customer updated' : 'Customer added'); load();
  }

  async function del(id: string) {
    if (!confirm('Delete this customer?')) return;
    await api(`/customers/${id}`, { method: 'DELETE' });
    flash('Customer deleted'); load();
  }

  function startEdit(c: Customer) {
    setEditing(c);
    setForm({ name: c.name, email: c.email, phone: c.phone, company: c.company, city: c.city });
  }

  return (
    <div>
      <h3 style={s.sectionTitle}>Customers</h3>
      <form onSubmit={save} style={{ ...s.row, flexWrap: 'wrap' }}>
        <input style={s.input2} placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input style={s.input2} placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input style={s.input2} placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
        <input style={s.input2} placeholder="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
        <input style={s.input2} placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        <button style={s.btn2}>{editing ? 'Update' : 'Add'}</button>
        {editing && <button type="button" style={{ ...s.btn2, background: '#64748b' }} onClick={resetForm}>Cancel</button>}
      </form>
      {error && <p style={s.err}>{error}</p>}
      {msg && <p style={s.ok}>{msg}</p>}
      <table style={s.table}>
        <thead><tr>{['Name', 'Email', 'Phone', 'Company', 'City', 'Actions'].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
        <tbody>
          {customers.map((c) => (
            <tr key={c.id} style={s.tr}>
              <td style={s.td}>{c.name}</td>
              <td style={s.td}>{c.email}</td>
              <td style={s.td}>{c.phone}</td>
              <td style={s.td}>{c.company}</td>
              <td style={s.td}>{c.city}</td>
              <td style={s.td}>
                <button style={s.btnEdit} onClick={() => startEdit(c)}>Edit</button>
                <button style={s.btnDel} onClick={() => del(c.id)}>Delete</button>
              </td>
            </tr>
          ))}
          {customers.length === 0 && <tr><td colSpan={6} style={{ ...s.td, textAlign: 'center', color: '#94a3b8' }}>No customers yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// ── Orders Tab ────────────────────────────────────────────────
function OrdersTab() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/orders').then((r) => {
      if (r.success) setOrders(r.data);
      else setError(r.error || 'Failed to load orders');
    });
  }, []);

  const statusStyle: Record<Order['status'], React.CSSProperties> = {
    pending:   { background: '#fef9c3', color: '#a16207' },
    confirmed: { background: '#dbeafe', color: '#1d4ed8' },
    delivered: { background: '#dcfce7', color: '#15803d' },
    cancelled: { background: '#fee2e2', color: '#dc2626' },
  };

  return (
    <div>
      <h3 style={s.sectionTitle}>Orders</h3>
      {error && <p style={s.err}>{error}</p>}
      <table style={s.table}>
        <thead><tr>{['Order #', 'Customer', 'Status', 'Total', 'Date'].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} style={s.tr}>
              <td style={s.td}><code>{o.order_number}</code></td>
              <td style={s.td}>{o.customer_name}</td>
              <td style={s.td}>
                <span style={{ ...s.badge, ...statusStyle[o.status] }}>{o.status}</span>
              </td>
              <td style={s.td}>${Number(o.total_amount).toFixed(2)}</td>
              <td style={s.td}>{new Date(o.created_at).toLocaleDateString()}</td>
            </tr>
          ))}
          {orders.length === 0 && !error && <tr><td colSpan={5} style={{ ...s.td, textAlign: 'center', color: '#94a3b8' }}>No orders yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// ── Invoices Tab ──────────────────────────────────────────────
function InvoicesTab() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() =>
    api('/invoices').then((r) => {
      if (r.success) setInvoices(r.data);
      else setError(r.error || 'Failed to load invoices');
    }), []);

  useEffect(() => { load(); }, [load]);

  function flash(m: string) { setMsg(m); setTimeout(() => setMsg(''), 2500); }

  async function markPaid(id: string) {
    const res = await api(`/invoices/${id}/status`, { method: 'PUT', body: JSON.stringify({ status: 'paid' }) });
    if (res.success) { flash('Invoice marked as paid'); load(); }
  }

  const statusStyle: Record<Invoice['status'], React.CSSProperties> = {
    draft:   { background: '#f1f5f9', color: '#475569' },
    sent:    { background: '#dbeafe', color: '#1d4ed8' },
    paid:    { background: '#dcfce7', color: '#15803d' },
    overdue: { background: '#fee2e2', color: '#dc2626' },
  };

  return (
    <div>
      <h3 style={s.sectionTitle}>Invoices</h3>
      {error && <p style={s.err}>{error}</p>}
      {msg && <p style={s.ok}>{msg}</p>}
      <table style={s.table}>
        <thead><tr>{['Invoice #', 'Customer', 'Status', 'Total', 'Due Date', 'Actions'].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
        <tbody>
          {invoices.map((inv) => (
            <tr key={inv.id} style={s.tr}>
              <td style={s.td}><code>{inv.invoice_number}</code></td>
              <td style={s.td}>{inv.customer_name}</td>
              <td style={s.td}>
                <span style={{ ...s.badge, ...statusStyle[inv.status] }}>{inv.status}</span>
              </td>
              <td style={s.td}>${Number(inv.total_amount).toFixed(2)}</td>
              <td style={s.td}>{new Date(inv.due_date).toLocaleDateString()}</td>
              <td style={s.td}>
                {inv.status !== 'paid' && (
                  <button style={{ ...s.btnEdit, background: '#dcfce7', color: '#15803d' }} onClick={() => markPaid(inv.id)}>
                    Mark Paid
                  </button>
                )}
              </td>
            </tr>
          ))}
          {invoices.length === 0 && !error && <tr><td colSpan={6} style={{ ...s.td, textAlign: 'center', color: '#94a3b8' }}>No invoices yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// ── Dashboard (main shell) ─────────────────────────────────────
type Tab = 'dashboard' | 'products' | 'users' | 'hrms' | 'customers' | 'orders' | 'invoices' | 'health';

const TAB_CONFIG: { id: Tab; label: string }[] = [
  { id: 'dashboard',  label: '📊 Dashboard' },
  { id: 'products',   label: '📦 Products'  },
  { id: 'users',      label: '👥 Users'     },
  { id: 'hrms',       label: '👔 HRMS'      },
  { id: 'customers',  label: '🤝 Customers' },
  { id: 'orders',     label: '🛒 Orders'    },
  { id: 'invoices',   label: '🧾 Invoices'  },
  { id: 'health',     label: '💚 Health'    },
];

function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>('dashboard');

  return (
    <div style={s.page}>
      <div style={s.navbar}>
        <span style={{ fontWeight: 700, fontSize: 18 }}>☁️ CloudERP Admin</span>
        <button style={s.logoutBtn} onClick={onLogout}>Logout</button>
      </div>
      <div style={s.container}>
        <div style={s.tabBar}>
          {TAB_CONFIG.map(({ id, label }) => (
            <button key={id} style={{ ...s.navTab, ...(tab === id ? s.navTabActive : {}) }} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        <div style={s.content}>
          {tab === 'dashboard'  && <DashboardTab />}
          {tab === 'products'   && <ProductsTab />}
          {tab === 'users'      && <UsersTab />}
          {tab === 'hrms'       && <HrmsTab />}
          {tab === 'customers'  && <CustomersTab />}
          {tab === 'orders'     && <OrdersTab />}
          {tab === 'invoices'   && <InvoicesTab />}
          {tab === 'health'     && <HealthTab />}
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
  // ── Login / shared ──
  center:       { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', fontFamily: 'system-ui,sans-serif' },
  card:         { background: '#fff', borderRadius: 12, padding: 32, width: 360, boxShadow: '0 4px 24px rgba(0,0,0,.08)' },
  tabs:         { display: 'flex', marginBottom: 16, background: '#f1f5f9', borderRadius: 8, padding: 3 },
  tab:          { flex: 1, padding: '8px 0', border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: 6, fontWeight: 500 },
  tabActive:    { background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,.1)' },
  input:        { width: '100%', padding: '10px 12px', marginBottom: 12, border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' },
  btn:          { width: '100%', padding: '11px 0', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer', fontSize: 15 },
  err:          { color: '#ef4444', fontSize: 13, margin: '0 0 10px' },
  ok:           { color: '#16a34a', fontSize: 13, margin: '4px 0' },
  // ── Shell ──
  page:         { minHeight: '100vh', background: '#f8fafc', fontFamily: 'system-ui,sans-serif' },
  navbar:       { background: '#6366f1', color: '#fff', padding: '14px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  logoutBtn:    { padding: '6px 16px', background: 'rgba(255,255,255,.2)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 500 },
  container:    { maxWidth: 1200, margin: '0 auto', padding: '24px 16px' },
  tabBar:       { display: 'flex', gap: 6, marginBottom: 20, flexWrap: 'wrap' },
  navTab:       { padding: '8px 16px', border: 'none', background: '#e2e8f0', borderRadius: 8, cursor: 'pointer', fontWeight: 500, fontSize: 13 },
  navTabActive: { background: '#6366f1', color: '#fff' },
  content:      { background: '#fff', borderRadius: 12, padding: 24, boxShadow: '0 1px 6px rgba(0,0,0,.06)' },
  // ── Section ──
  sectionTitle: { margin: '0 0 16px', color: '#1e293b', fontSize: 18 },
  row:          { display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  input2:       { padding: '8px 12px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, flex: 1, minWidth: 100 },
  btn2:         { padding: '8px 20px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 },
  // ── Table ──
  table:        { width: '100%', borderCollapse: 'collapse', fontSize: 14 },
  th:           { textAlign: 'left', padding: '10px 12px', background: '#f8fafc', color: '#64748b', fontWeight: 600, borderBottom: '2px solid #e2e8f0' },
  td:           { padding: '10px 12px', borderBottom: '1px solid #f1f5f9' },
  tr:           { transition: 'background .15s' },
  btnEdit:      { padding: '4px 12px', background: '#e0e7ff', color: '#4f46e5', border: 'none', borderRadius: 6, cursor: 'pointer', marginRight: 6, fontWeight: 500 },
  btnDel:       { padding: '4px 12px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 500 },
  badge:        { padding: '2px 10px', borderRadius: 20, color: '#fff', fontSize: 12, fontWeight: 600 },
  // ── Dashboard stats grid ──
  statsGrid:    { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16, marginTop: 8 },
  statCard:     { border: '1px solid #e2e8f0', borderRadius: 12, padding: '20px 16px', textAlign: 'center' },
  // ── HRMS sub-tabs ──
  subTabBar:    { display: 'flex', gap: 4, borderBottom: '2px solid #e2e8f0', marginBottom: 0 },
  subTab:       { padding: '8px 20px', border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 500, fontSize: 14, borderBottom: '2px solid transparent', marginBottom: -2 },
  subTabActive: { borderBottomColor: '#6366f1', color: '#6366f1' },
};
