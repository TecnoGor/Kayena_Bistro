import { useState } from 'react';
import Sidebar from '../components/Sidebar';
import { Menu } from 'lucide-react';

export default function AdminLayout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="app-layout">
            <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
            <main className="main-content">
                <div className="topbar">
                    <button className="hamburger" onClick={() => setSidebarOpen(true)}>
                        <Menu />
                    </button>
                    <h2>Kayena Bistro Admin</h2>
                    <div className="topbar-right" />
                </div>
                <div className="page-content">
                    {children}
                </div>
            </main>
        </div>
    );
}
