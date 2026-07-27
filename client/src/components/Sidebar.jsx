import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard, ShoppingCart, Grid3X3, Users,
    BarChart3, Settings, LogOut, ClipboardList
} from 'lucide-react';

const navItems = [
    { to: '/admin', icon: <LayoutDashboard />, label: 'Dashboard', end: true },
    { to: '/admin/products', icon: <ShoppingCart />, label: 'Productos' },
    { to: '/admin/categories', icon: <Grid3X3 />, label: 'Categorías' },
    { to: '/admin/employees', icon: <Users />, label: 'Empleados' },
    { to: '/admin/tables-admin', icon: <ClipboardList />, label: 'Mesas' },
    { to: '/admin/bills', icon: <BarChart3 />, label: 'Facturas' },
    { to: '/admin/reports', icon: <Settings />, label: 'Reportes' },
];

export default function Sidebar({ isOpen, onClose }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <>
            <div className={`sidebar-overlay ${isOpen ? 'active' : ''}`} onClick={onClose} />
            <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
                <div className="sidebar-header">
                    <h1>Kayena <span>Bistro</span></h1>
                    <p>Panel de Administración</p>
                </div>
                <nav className="sidebar-nav">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            onClick={onClose}
                        >
                            {item.icon}
                            {item.label}
                        </NavLink>
                    ))}
                    <NavLink to="/" onClick={onClose}>
                        <ShoppingCart />
                        Punto de Venta
                    </NavLink>
                </nav>
                <div className="sidebar-footer">
                    <div className="user-info">
                        <div className="avatar">
                            {user?.name?.charAt(0) || 'U'}
                        </div>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '1.3rem', fontWeight: 600 }}>{user?.name}</div>
                            <div style={{ fontSize: '1.1rem', color: 'var(--gray)' }}>{user?.role}</div>
                        </div>
                        <button className="action-btn delete" onClick={handleLogout} title="Cerrar sesión">
                            <LogOut />
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
}
