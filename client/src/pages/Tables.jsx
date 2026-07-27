import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { tablesAPI, ordersAPI } from '../services/api';
import { ArrowLeft, Users, ShoppingCart, Settings, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Tables() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [tables, setTables] = useState([]);

    useEffect(() => { loadTables(); }, []);

    const loadTables = async () => {
        try {
            const res = await tablesAPI.getAll();
            setTables(res.data);
        } catch (err) {
            toast.error('Error al cargar mesas');
        }
    };

    const handleTableClick = async (table) => {
        if (table.status === 'available') {
            if (confirm(`¿Abrir orden para Mesa ${table.number}?`)) {
                try {
                    await ordersAPI.create({
                        table_id: table.id,
                        employee_id: user.id
                    });
                    await tablesAPI.updateStatus(table.id, 'occupied');
                    toast.success(`Mesa ${table.number} asignada`);
                    navigate('/');
                } catch (err) {
                    toast.error('Error al crear orden');
                }
            }
        } else if (table.status === 'occupied') {
            toast(`Mesa ${table.number} está ocupada`, { icon: '🍽️' });
        } else if (table.status === 'reserved') {
            if (confirm(`¿Liberar reserva de Mesa ${table.number}?`)) {
                try {
                    await tablesAPI.updateStatus(table.id, 'available');
                    loadTables();
                    toast.success('Reserva liberada');
                } catch (err) {
                    toast.error('Error');
                }
            }
        }
    };

    const counts = {
        available: tables.filter(t => t.status === 'available').length,
        occupied: tables.filter(t => t.status === 'occupied').length,
        reserved: tables.filter(t => t.status === 'reserved').length,
    };

    return (
        <div className="app-layout">
            <aside style={{
                width: '5rem', background: 'var(--dark)', display: 'flex',
                flexDirection: 'column', alignItems: 'center', padding: '1.5rem 0',
                position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 100
            }}>
                <div style={{
                    width: '3.5rem', height: '3.5rem', background: 'var(--primary)',
                    borderRadius: '50%', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', marginBottom: '2rem', fontSize: '1.2rem',
                    fontWeight: 700, color: 'var(--white)'
                }}>KB</div>
                <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
                    <button onClick={() => navigate('/')} title="POS"
                        style={{ width: '4rem', height: '4rem', border: 'none', borderRadius: 'var(--radius)', background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                        <ShoppingCart />
                    </button>
                    <button onClick={() => navigate('/tables')} title="Mesas"
                        style={{ width: '4rem', height: '4rem', border: 'none', borderRadius: 'var(--radius)', background: 'var(--primary)', color: 'var(--white)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                        <Users />
                    </button>
                    {user?.role === 'admin' && (
                        <button onClick={() => navigate('/admin')} title="Admin"
                            style={{ width: '4rem', height: '4rem', border: 'none', borderRadius: 'var(--radius)', background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                            <Settings />
                        </button>
                    )}
                </nav>
                <button onClick={() => { logout(); navigate('/login'); }} title="Salir"
                    style={{ width: '4rem', height: '4rem', border: 'none', borderRadius: 'var(--radius)', background: 'rgba(220,53,69,0.2)', color: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                    <LogOut />
                </button>
            </aside>

            <main className="main-content" style={{ marginLeft: '5rem' }}>
                <div className="topbar">
                    <button className="hamburger" onClick={() => {}} style={{ visibility: 'hidden' }}>
                        <ArrowLeft />
                    </button>
                    <h2>Gestión de Mesas</h2>
                    <div className="topbar-right">
                        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}>
                            <ArrowLeft size={16} /> Volver al POS
                        </button>
                    </div>
                </div>
                <div className="page-content">
                    <div style={{ display: 'flex', gap: '2rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
                        <div style={{ padding: '1rem 2rem', background: '#d4edda', borderRadius: 'var(--radius)', fontWeight: 600, fontSize: '1.4rem', color: '#155724' }}>
                            Disponibles: {counts.available}
                        </div>
                        <div style={{ padding: '1rem 2rem', background: '#f8d7da', borderRadius: 'var(--radius)', fontWeight: 600, fontSize: '1.4rem', color: '#721c24' }}>
                            Ocupadas: {counts.occupied}
                        </div>
                        <div style={{ padding: '1rem 2rem', background: '#fff3cd', borderRadius: 'var(--radius)', fontWeight: 600, fontSize: '1.4rem', color: '#856404' }}>
                            Reservadas: {counts.reserved}
                        </div>
                    </div>

                    <div className="tables-grid">
                        {tables.map(table => (
                            <div
                                key={table.id}
                                className={`table-card ${table.status}`}
                                onClick={() => handleTableClick(table)}
                            >
                                <Users size={32} />
                                <div className="number">{table.number}</div>
                                <div className="capacity">
                                    <Users size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> {table.capacity} personas
                                </div>
                                <span className={`badge ${table.status === 'available' ? 'badge-success' : table.status === 'occupied' ? 'badge-danger' : 'badge-warning'}`}>
                                    {table.status === 'available' ? 'Disponible' : table.status === 'occupied' ? 'Ocupada' : 'Reservada'}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
}
