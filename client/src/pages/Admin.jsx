import { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import {
    categoriesAPI, productsAPI, employeesAPI, tablesAPI, billsAPI, uploadAPI
} from '../services/api';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import {
    LayoutDashboard, ShoppingCart, Grid3X3, Users,
    BarChart3, Plus, Pen, Trash2, ClipboardList, Package,
    DollarSign, AlertTriangle, Table, TrendingUp, FileText,
    Download
} from 'lucide-react';

function Dashboard() {
    const [stats, setStats] = useState(null);

    useEffect(() => { loadStats(); }, []);

    const loadStats = async () => {
        try {
            const res = await billsAPI.getStats();
            setStats(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    if (!stats) return <p>Cargando...</p>;

    return (
        <>
            <h2 className="section-title">Dashboard</h2>
            <div className="admin-grid">
                <div className="stat-card">
                    <div className="stat-icon primary"><ShoppingCart size={28} /></div>
                    <div className="stat-content"><h3>{stats.todayOrders}</h3><p>Órdenes Hoy</p></div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon success"><DollarSign size={28} /></div>
                    <div className="stat-content"><h3>${stats.todayRevenue.toFixed(2)}</h3><p>Ingresos Hoy</p></div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon info"><TrendingUp size={28} /></div>
                    <div className="stat-content"><h3>${stats.totalRevenue.toFixed(2)}</h3><p>Ingresos Totales</p></div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon warning"><Package size={28} /></div>
                    <div className="stat-content"><h3>{stats.totalProducts}</h3><p>Productos</p></div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon success"><Table size={28} /></div>
                    <div className="stat-content"><h3>{stats.tablesAvailable}</h3><p>Mesas Disponibles</p></div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon danger"><AlertTriangle size={28} /></div>
                    <div className="stat-content"><h3>{stats.lowStock}</h3><p>Stock Bajo</p></div>
                </div>
            </div>

            <div className="dashboard-2col">
                <div className="dashboard-card">
                    <h3><TrendingUp size={20} /> Productos Populares</h3>
                    {stats.topProducts.length === 0 ? (
                        <p style={{ color: 'var(--gray)', textAlign: 'center', padding: '2rem' }}>Sin datos</p>
                    ) : stats.topProducts.map((p, i) => (
                        <div key={i} className="popular-item">
                            <span className="popular-rank">{i + 1}</span>
                            <div className="popular-info"><h4>{p.name}</h4><span>${parseFloat(p.revenue).toFixed(2)} en ventas</span></div>
                            <span className="popular-count">{p.count} vendidos</span>
                        </div>
                    ))}
                </div>
                <div className="dashboard-card">
                    <h3><Table size={20} /> Estado de Mesas</h3>
                    <div className="popular-item">
                        <div style={{ width: '1rem', height: '1rem', borderRadius: '50%', background: 'var(--success)' }} />
                        <div className="popular-info"><h4>Disponibles</h4></div>
                        <span className="popular-count">{stats.tablesAvailable}</span>
                    </div>
                    <div className="popular-item">
                        <div style={{ width: '1rem', height: '1rem', borderRadius: '50%', background: 'var(--danger)' }} />
                        <div className="popular-info"><h4>Ocupadas</h4></div>
                        <span className="popular-count">{stats.tablesOccupied}</span>
                    </div>
                    <div className="popular-item">
                        <div style={{ width: '1rem', height: '1rem', borderRadius: '50%', background: 'var(--warning)' }} />
                        <div className="popular-info"><h4>Reservadas</h4></div>
                        <span className="popular-count">{stats.tablesReserved}</span>
                    </div>
                </div>
            </div>
        </>
    );
}

function ProductsAdmin() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ name: '', description: '', category_id: '', price: '', stock: '', image_url: '' });
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState('');
    const [uploading, setUploading] = useState(false);

    useEffect(() => { load(); }, []);

    const load = async () => {
        const [p, c] = await Promise.all([productsAPI.getAll(), categoriesAPI.getAll()]);
        setProducts(p.data);
        setCategories(c.data);
    };

    const openNew = () => { setEditing(null); setForm({ name: '', description: '', category_id: '', price: '', stock: '', image_url: '' }); setImageFile(null); setImagePreview(''); setModal(true); };
    const openEdit = (p) => { setEditing(p); setForm({ name: p.name, description: p.description || '', category_id: p.category_id, price: p.price, stock: p.stock, image_url: p.image_url || '' }); setImageFile(null); setImagePreview(p.image_url || ''); setModal(true); };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const save = async (e) => {
        e.preventDefault();
        try {
            let imageUrl = form.image_url;
            if (imageFile) {
                setUploading(true);
                const uploadRes = await uploadAPI.image(imageFile);
                imageUrl = uploadRes.data.url;
                setUploading(false);
            }
            const data = { ...form, category_id: parseInt(form.category_id), price: parseFloat(form.price), stock: parseInt(form.stock), image_url: imageUrl };
            if (editing) { await productsAPI.update(editing.id, data); toast.success('Producto actualizado'); }
            else { await productsAPI.create(data); toast.success('Producto creado'); }
            setModal(false); load();
        } catch (err) { setUploading(false); toast.error(err.response?.data?.error || 'Error'); }
    };

    const remove = async (id) => {
        if (!confirm('¿Eliminar?')) return;
        try { await productsAPI.remove(id); toast.success('Eliminado'); load(); }
        catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    };

    return (
        <>
            <div className="section-header">
                <h2 className="section-title">Productos</h2>
                <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Nuevo</button>
            </div>
            <div className="card">
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr><th>Imagen</th><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Acciones</th></tr>
                        </thead>
                        <tbody>
                            {products.map(p => (
                                <tr key={p.id}>
                                    <td><img src={p.image_url || ''} alt="" className="table-img" onError={(e) => { e.target.onerror = null; e.target.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><rect width="40" height="40" fill="#f0ebe3" rx="4"/><text x="20" y="24" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#c7a17a">KB</text></svg>'); }} /></td>
                                    <td>{p.name}</td>
                                    <td>{p.category_name}</td>
                                    <td>${parseFloat(p.price).toFixed(2)}</td>
                                    <td><span className={`badge ${p.stock < 10 ? 'badge-warning' : 'badge-success'}`}>{p.stock}</span></td>
                                    <td>
                                        <div className="action-btns">
                                            <button className="action-btn edit" onClick={() => openEdit(p)}><Pen size={14} /></button>
                                            <button className="action-btn delete" onClick={() => remove(p.id)}><Trash2 size={14} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Editar Producto' : 'Nuevo Producto'} icon={<Package size={20} />}
                footer={<><button className="btn btn-ghost" onClick={() => setModal(false)}>Cancelar</button><button className="btn btn-primary" onClick={save}>Guardar</button></>}>
                <form onSubmit={save}>
                    <div className="form-group"><label>Nombre</label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
                    <div className="form-group"><label>Descripción</label><input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
                    <div className="form-row">
                        <div className="form-group"><label>Categoría</label><select value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })} required>
                            <option value="">Seleccionar</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select></div>
                        <div className="form-group"><label>Precio</label><input type="number" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required /></div>
                    </div>
                    <div className="form-row">
                        <div className="form-group"><label>Stock</label><input type="number" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} required /></div>
                        <div className="form-group"><label>Imagen del Producto</label>
                        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
                            <div style={{ flex: 1 }}>
                                <input type="file" accept="image/*" onChange={handleImageChange}
                                    style={{ padding: '0.8rem', border: '2px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '1.3rem', width: '100%' }} />
                                <input type="hidden" value={form.image_url} />
                            </div>
                            {(imagePreview || form.image_url) && (
                                <img src={imagePreview || form.image_url} alt="Preview"
                                    style={{ width: '8rem', height: '8rem', objectFit: 'cover', borderRadius: 'var(--radius)', border: '2px solid var(--border)' }}
                                    onError={(e) => { e.target.onerror = null; e.target.style.display = 'none'; }} />
                            )}
                        </div>
                    </div>
                    </div>
                </form>
            </Modal>
        </>
    );
}

function CategoriesAdmin() {
    const [categories, setCategories] = useState([]);
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ name: '', icon: 'fa-utensils' });

    useEffect(() => { load(); }, []);

    const load = async () => { const res = await categoriesAPI.getAll(); setCategories(res.data); };

    const openNew = () => { setEditing(null); setForm({ name: '', icon: 'fa-utensils' }); setModal(true); };
    const openEdit = (c) => { setEditing(c); setForm({ name: c.name, icon: c.icon }); setModal(true); };

    const save = async (e) => {
        e.preventDefault();
        try {
            if (editing) { await categoriesAPI.update(editing.id, form); toast.success('Actualizada'); }
            else { await categoriesAPI.create(form); toast.success('Creada'); }
            setModal(false); load();
        } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    };

    const remove = async (id) => {
        if (!confirm('¿Eliminar?')) return;
        try { await categoriesAPI.remove(id); toast.success('Eliminada'); load(); }
        catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    };

    return (
        <>
            <div className="section-header">
                <h2 className="section-title">Categorías</h2>
                <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Nueva</button>
            </div>
            <div className="card">
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead><tr><th>Nombre</th><th>Productos</th><th>Acciones</th></tr></thead>
                        <tbody>
                            {categories.map(c => (
                                <tr key={c.id}>
                                    <td><i className={`fa-solid ${c.icon}`} style={{ marginRight: '0.8rem', color: 'var(--primary)' }}></i>{c.name}</td>
                                    <td>{c.product_count} productos</td>
                                    <td>
                                        <div className="action-btns">
                                            <button className="action-btn edit" onClick={() => openEdit(c)}><Pen size={14} /></button>
                                            <button className="action-btn delete" onClick={() => remove(c.id)}><Trash2 size={14} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Editar Categoría' : 'Nueva Categoría'} icon={<Grid3X3 size={20} />}
                footer={<><button className="btn btn-ghost" onClick={() => setModal(false)}>Cancelar</button><button className="btn btn-primary" onClick={save}>Guardar</button></>}>
                <form onSubmit={save}>
                    <div className="form-group"><label>Nombre</label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
                    <div className="form-group"><label>Icono (Font Awesome)</label><input value={form.icon} onChange={e => setForm({ ...form, icon: e.target.value })} placeholder="fa-utensils" required />
                        <small style={{ color: 'var(--gray)' }}>Vista previa: <i className={`fa-solid ${form.icon}`}></i></small>
                    </div>
                </form>
            </Modal>
        </>
    );
}

function EmployeesAdmin() {
    const [employees, setEmployees] = useState([]);
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ name: '', role: 'waiter', username: '', password: '' });

    useEffect(() => { load(); }, []);

    const load = async () => { const res = await employeesAPI.getAll(); setEmployees(res.data); };

    const openNew = () => { setEditing(null); setForm({ name: '', role: 'waiter', username: '', password: '' }); setModal(true); };
    const openEdit = (e) => { setEditing(e); setForm({ name: e.name, role: e.role, username: e.username, password: '' }); setModal(true); };

    const save = async (ev) => {
        ev.preventDefault();
        try {
            const data = { ...form };
            if (editing && !data.password) delete data.password;
            if (editing) { await employeesAPI.update(editing.id, data); toast.success('Actualizado'); }
            else { await employeesAPI.create(data); toast.success('Creado'); }
            setModal(false); load();
        } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    };

    const remove = async (id) => {
        if (!confirm('¿Desactivar?')) return;
        try { await employeesAPI.remove(id); toast.success('Desactivado'); load(); }
        catch (err) { toast.error('Error'); }
    };

    const roleLabels = { admin: 'Administrador', waiter: 'Mesero', cook: 'Cocinero', cashier: 'Cajero', bartender: 'Bartender' };

    return (
        <>
            <div className="section-header">
                <h2 className="section-title">Empleados</h2>
                <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Nuevo</button>
            </div>
            <div className="card">
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead><tr><th>Nombre</th><th>Rol</th><th>Usuario</th><th>Estado</th><th>Acciones</th></tr></thead>
                        <tbody>
                            {employees.map(e => (
                                <tr key={e.id}>
                                    <td>{e.name}</td>
                                    <td>{roleLabels[e.role] || e.role}</td>
                                    <td>{e.username}</td>
                                    <td><span className={`badge ${e.active ? 'badge-success' : 'badge-danger'}`}>{e.active ? 'Activo' : 'Inactivo'}</span></td>
                                    <td>
                                        <div className="action-btns">
                                            <button className="action-btn edit" onClick={() => openEdit(e)}><Pen size={14} /></button>
                                            <button className="action-btn delete" onClick={() => remove(e.id)}><Trash2 size={14} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Editar Empleado' : 'Nuevo Empleado'} icon={<Users size={20} />}
                footer={<><button className="btn btn-ghost" onClick={() => setModal(false)}>Cancelar</button><button className="btn btn-primary" onClick={save}>Guardar</button></>}>
                <form onSubmit={save}>
                    <div className="form-group"><label>Nombre</label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
                    <div className="form-row">
                        <div className="form-group"><label>Rol</label><select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} required>
                            <option value="admin">Administrador</option><option value="waiter">Mesero</option><option value="cook">Cocinero</option><option value="cashier">Cajero</option><option value="bartender">Bartender</option>
                        </select></div>
                        <div className="form-group"><label>Usuario</label><input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required /></div>
                    </div>
                    <div className="form-group"><label>{editing ? 'Nueva Contraseña (dejar vacío para mantener)' : 'Contraseña'}</label>
                        <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} {...(!editing ? { required: true } : {})} />
                    </div>
                </form>
            </Modal>
        </>
    );
}

function TablesAdmin() {
    const [tables, setTables] = useState([]);
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ number: '', capacity: '', status: 'available' });

    useEffect(() => { load(); }, []);

    const load = async () => { const res = await tablesAPI.getAll(); setTables(res.data); };

    const openNew = () => { setEditing(null); setForm({ number: '', capacity: '', status: 'available' }); setModal(true); };
    const openEdit = (t) => { setEditing(t); setForm({ number: t.number, capacity: t.capacity, status: t.status }); setModal(true); };

    const save = async (e) => {
        e.preventDefault();
        try {
            const data = { ...form, number: parseInt(form.number), capacity: parseInt(form.capacity) };
            if (editing) { await tablesAPI.update(editing.id, data); toast.success('Actualizada'); }
            else { await tablesAPI.create(data); toast.success('Creada'); }
            setModal(false); load();
        } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    };

    const remove = async (id) => {
        if (!confirm('¿Eliminar?')) return;
        try { await tablesAPI.remove(id); toast.success('Eliminada'); load(); }
        catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    };

    return (
        <>
            <div className="section-header">
                <h2 className="section-title">Gestión de Mesas</h2>
                <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Nueva Mesa</button>
            </div>
            <div className="card">
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead><tr><th>Número</th><th>Capacidad</th><th>Estado</th><th>Acciones</th></tr></thead>
                        <tbody>
                            {tables.map(t => (
                                <tr key={t.id}>
                                    <td><strong>Mesa {t.number}</strong></td>
                                    <td>{t.capacity} personas</td>
                                    <td><span className={`badge ${t.status === 'available' ? 'badge-success' : t.status === 'occupied' ? 'badge-danger' : 'badge-warning'}`}>
                                        {t.status === 'available' ? 'Disponible' : t.status === 'occupied' ? 'Ocupada' : 'Reservada'}
                                    </span></td>
                                    <td>
                                        <div className="action-btns">
                                            <button className="action-btn edit" onClick={() => openEdit(t)}><Pen size={14} /></button>
                                            <button className="action-btn delete" onClick={() => remove(t.id)}><Trash2 size={14} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Editar Mesa' : 'Nueva Mesa'} icon={<Table size={20} />}
                footer={<><button className="btn btn-ghost" onClick={() => setModal(false)}>Cancelar</button><button className="btn btn-primary" onClick={save}>Guardar</button></>}>
                <form onSubmit={save}>
                    <div className="form-row">
                        <div className="form-group"><label>Número</label><input type="number" min="1" value={form.number} onChange={e => setForm({ ...form, number: e.target.value })} required /></div>
                        <div className="form-group"><label>Capacidad</label><input type="number" min="1" value={form.capacity} onChange={e => setForm({ ...form, capacity: e.target.value })} required /></div>
                    </div>
                    <div className="form-group"><label>Estado</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                        <option value="available">Disponible</option><option value="occupied">Ocupada</option><option value="reserved">Reservada</option>
                    </select></div>
                </form>
            </Modal>
        </>
    );
}

function BillsAdmin() {
    const [bills, setBills] = useState([]);
    const [date, setDate] = useState('');

    useEffect(() => { load(); }, [date]);

    const load = async () => {
        const params = date ? { date } : {};
        const res = await billsAPI.getAll(params);
        setBills(res.data);
    };

    const exportCSV = () => {
        let csv = 'ID,Fecha,Mesa,Subtotal,IVA,Total,Método\n';
        bills.forEach(b => {
            csv += `${b.id},${new Date(b.created_at).toLocaleDateString()},${b.table_number || 'N/A'},${b.subtotal},${b.tax},${b.total},${b.payment_method}\n`;
        });
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `facturas-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
    };

    return (
        <>
            <div className="section-header">
                <h2 className="section-title">Facturas</h2>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <input type="date" value={date} onChange={e => setDate(e.target.value)}
                        style={{ padding: '0.8rem 1.2rem', border: '2px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '1.3rem' }} />
                    <button className="btn btn-secondary" onClick={exportCSV}><Download size={16} /> Exportar</button>
                </div>
            </div>
            <div className="card">
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead><tr><th>#</th><th>Fecha</th><th>Mesa</th><th>Subtotal</th><th>IVA</th><th>Total</th><th>Pago</th></tr></thead>
                        <tbody>
                            {bills.length === 0 ? (
                                <tr><td colSpan="7" style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray)' }}>No hay facturas</td></tr>
                            ) : bills.map(b => (
                                <tr key={b.id}>
                                    <td>#{b.id}</td>
                                    <td>{new Date(b.created_at).toLocaleDateString()} {new Date(b.created_at).toLocaleTimeString()}</td>
                                    <td>{b.table_number ? `Mesa ${b.table_number}` : 'N/A'}</td>
                                    <td>${parseFloat(b.subtotal).toFixed(2)}</td>
                                    <td>${parseFloat(b.tax).toFixed(2)}</td>
                                    <td><strong>${parseFloat(b.total).toFixed(2)}</strong></td>
                                    <td><span className="badge badge-info">{b.payment_method}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}

function ReportsAdmin() {
    const [report, setReport] = useState(null);
    const [type, setType] = useState('');

    const generate = async (t) => {
        setType(t);
        try {
            if (t === 'sales') {
                const [bills, stats] = await Promise.all([billsAPI.getAll(), billsAPI.getStats()]);
                setReport({ type: t, bills: bills.data, stats: stats.data });
            } else if (t === 'products') {
                const res = await productsAPI.getAll();
                setReport({ type: t, products: res.data });
            } else if (t === 'tables') {
                const res = await tablesAPI.getAll();
                setReport({ type: t, tables: res.data });
            } else if (t === 'inventory') {
                const res = await productsAPI.getAll();
                setReport({ type: t, products: res.data });
            }
        } catch (err) { toast.error('Error al generar reporte'); }
    };

    return (
        <>
            <h2 className="section-title">Reportes</h2>
            <div className="reports-grid">
                {[
                    { id: 'sales', icon: <TrendingUp size={40} />, title: 'Ventas', desc: 'Análisis de ventas' },
                    { id: 'products', icon: <Package size={40} />, title: 'Productos', desc: 'Más vendidos y existencias' },
                    { id: 'tables', icon: <Table size={40} />, title: 'Mesas', desc: 'Ocupación y rendimiento' },
                    { id: 'inventory', icon: <ClipboardList size={40} />, title: 'Inventario', desc: 'Stock y productos bajos' },
                ].map(r => (
                    <div key={r.id} className="report-card" onClick={() => generate(r.id)}>
                        {r.icon}<h3>Reporte de {r.title}</h3><p>{r.desc}</p>
                    </div>
                ))}
            </div>

            {report && (
                <div className="card" style={{ marginTop: '2rem', padding: '2rem' }}>
                    {report.type === 'sales' && (
                        <>
                            <h3 style={{ marginBottom: '1.5rem' }}>Reporte de Ventas</h3>
                            <div className="report-summary">
                                <div className="summary-card"><h4>Total Facturas</h4><p>{report.bills.length}</p></div>
                                <div className="summary-card"><h4>Ingresos Totales</h4><p>${report.stats.totalRevenue.toFixed(2)}</p></div>
                                <div className="summary-card"><h4>Ingresos Hoy</h4><p>${report.stats.todayRevenue.toFixed(2)}</p></div>
                            </div>
                            <table className="report-table">
                                <thead><tr><th>#</th><th>Fecha</th><th>Mesa</th><th>Total</th><th>Pago</th></tr></thead>
                                <tbody>{report.bills.map(b => (
                                    <tr key={b.id}><td>#{b.id}</td><td>{new Date(b.created_at).toLocaleDateString()}</td>
                                        <td>{b.table_number || 'N/A'}</td><td><strong>${parseFloat(b.total).toFixed(2)}</strong></td>
                                        <td>{b.payment_method}</td></tr>
                                ))}</tbody>
                            </table>
                        </>
                    )}
                    {report.type === 'products' && (
                        <>
                            <h3 style={{ marginBottom: '1.5rem' }}>Reporte de Productos</h3>
                            <div className="report-summary">
                                <div className="summary-card"><h4>Total</h4><p>{report.products.length}</p></div>
                                <div className="summary-card"><h4>Stock Bajo</h4><p>{report.products.filter(p => p.stock < 10).length}</p></div>
                            </div>
                            <table className="report-table">
                                <thead><tr><th>Producto</th><th>Precio</th><th>Stock</th><th>Estado</th></tr></thead>
                                <tbody>{report.products.map(p => (
                                    <tr key={p.id}><td>{p.name}</td><td>${parseFloat(p.price).toFixed(2)}</td>
                                        <td>{p.stock}</td><td><span className={`badge ${p.stock < 10 ? 'badge-warning' : 'badge-success'}`}>
                                            {p.stock < 10 ? 'Bajo' : 'OK'}</span></td></tr>
                                ))}</tbody>
                            </table>
                        </>
                    )}
                    {report.type === 'tables' && (
                        <>
                            <h3 style={{ marginBottom: '1.5rem' }}>Reporte de Mesas</h3>
                            <div className="report-summary">
                                <div className="summary-card"><h4>Total</h4><p>{report.tables.length}</p></div>
                                <div className="summary-card"><h4>Disponibles</h4><p>{report.tables.filter(t => t.status === 'available').length}</p></div>
                                <div className="summary-card"><h4>Ocupadas</h4><p>{report.tables.filter(t => t.status === 'occupied').length}</p></div>
                            </div>
                            <table className="report-table">
                                <thead><tr><th>Mesa</th><th>Capacidad</th><th>Estado</th></tr></thead>
                                <tbody>{report.tables.map(t => (
                                    <tr key={t.id}><td>Mesa {t.number}</td><td>{t.capacity}</td>
                                        <td><span className={`badge ${t.status === 'available' ? 'badge-success' : t.status === 'occupied' ? 'badge-danger' : 'badge-warning'}`}>
                                            {t.status}</span></td></tr>
                                ))}</tbody>
                            </table>
                        </>
                    )}
                    {report.type === 'inventory' && (
                        <>
                            <h3 style={{ marginBottom: '1.5rem' }}>Reporte de Inventario</h3>
                            <div className="report-summary">
                                <div className="summary-card"><h4>Total Stock</h4><p>{report.products.reduce((s, p) => s + p.stock, 0)}</p></div>
                                <div className="summary-card"><h4>Stock Bajo</h4><p>{report.products.filter(p => p.stock < 10).length}</p></div>
                            </div>
                            <table className="report-table">
                                <thead><tr><th>Producto</th><th>Stock</th><th>Estado</th></tr></thead>
                                <tbody>{report.products.filter(p => p.stock < 10).map(p => (
                                    <tr key={p.id}><td>{p.name}</td><td>{p.stock}</td>
                                        <td><span className={`badge ${p.stock === 0 ? 'badge-danger' : 'badge-warning'}`}>
                                            {p.stock === 0 ? 'Agotado' : 'Bajo'}</span></td></tr>
                                ))}</tbody>
                            </table>
                        </>
                    )}
                </div>
            )}
        </>
    );
}

export default function Admin() {
    return (
        <AdminLayout>
            <Routes>
                <Route index element={<Dashboard />} />
                <Route path="products" element={<ProductsAdmin />} />
                <Route path="categories" element={<CategoriesAdmin />} />
                <Route path="employees" element={<EmployeesAdmin />} />
                <Route path="tables-admin" element={<TablesAdmin />} />
                <Route path="bills" element={<BillsAdmin />} />
                <Route path="reports" element={<ReportsAdmin />} />
            </Routes>
        </AdminLayout>
    );
}
