import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { productsAPI, categoriesAPI, ordersAPI, tablesAPI } from '../services/api';
import Modal from '../components/Modal';
import { Search, ShoppingCart, Trash2, CreditCard, Minus, Plus, X, Settings, LogOut, Table, ClipboardList } from 'lucide-react';
import toast from 'react-hot-toast';

export default function POS() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [filteredProducts, setFilteredProducts] = useState([]);
    const [activeCategory, setActiveCategory] = useState('all');
    const [search, setSearch] = useState('');
    const [tables, setTables] = useState([]);
    const [selectedTable, setSelectedTable] = useState('');

    const [currentOrder, setCurrentOrder] = useState(null);
    const [orderItems, setOrderItems] = useState([]);

    const [payModal, setPayModal] = useState(false);
    const [payMethod, setPayMethod] = useState('cash');
    const [receiptModal, setReceiptModal] = useState(false);
    const [lastBill, setLastBill] = useState(null);
    const [orderPanelOpen, setOrderPanelOpen] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        let result = [...products];
        if (activeCategory !== 'all') {
            result = result.filter(p => p.category_id === parseInt(activeCategory));
        }
        if (search) {
            const q = search.toLowerCase();
            result = result.filter(p =>
                p.name.toLowerCase().includes(q) ||
                (p.description && p.description.toLowerCase().includes(q))
            );
        }
        setFilteredProducts(result);
    }, [products, activeCategory, search]);

    const loadData = async () => {
        try {
            const [cats, prods, tabs] = await Promise.all([
                categoriesAPI.getAll(),
                productsAPI.getAll(),
                tablesAPI.getAll()
            ]);
            setCategories(cats.data);
            setProducts(prods.data);
            setTables(tabs.data);
        } catch (err) {
            toast.error('Error al cargar datos');
        }
    };

    const addToOrder = async (product) => {
        if (product.stock <= 0) return;

        try {
            let order = currentOrder;

            if (!order) {
                const res = await ordersAPI.create({
                    table_id: selectedTable ? parseInt(selectedTable) : null,
                    employee_id: user.id
                });
                order = res.data;
                setCurrentOrder(order);

                if (selectedTable) {
                    setTables(prev => prev.map(t =>
                        t.id === parseInt(selectedTable) ? { ...t, status: 'occupied' } : t
                    ));
                }
            }

            const res = await ordersAPI.addItem(order.id, {
                product_id: product.id,
                quantity: 1
            });

            setCurrentOrder(res.data);
            setOrderItems(res.data.items);
            setProducts(prev => prev.map(p =>
                p.id === product.id ? { ...p, stock: p.stock - 1 } : p
            ));
            toast.success(`${product.name} agregado`);
        } catch (err) {
            toast.error(err.response?.data?.error || 'Error al agregar producto');
        }
    };

    const updateQty = async (itemId, newQty) => {
        if (!currentOrder) return;
        try {
            if (newQty <= 0) {
                const res = await ordersAPI.removeItem(currentOrder.id, itemId);
                setCurrentOrder(res.data);
                setOrderItems(res.data.items);
            } else {
                const res = await ordersAPI.updateItemQty(currentOrder.id, itemId, newQty);
                setCurrentOrder(res.data);
                setOrderItems(res.data.items);
            }
            loadData();
        } catch (err) {
            toast.error('Error al actualizar cantidad');
        }
    };

    const removeItem = async (itemId) => {
        if (!currentOrder) return;
        try {
            const res = await ordersAPI.removeItem(currentOrder.id, itemId);
            setCurrentOrder(res.data);
            setOrderItems(res.data.items);
            loadData();
        } catch (err) {
            toast.error('Error al eliminar item');
        }
    };

    const clearOrder = async () => {
        if (!currentOrder) return;
        if (!confirm('¿Limpiar la orden actual?')) return;
        try {
            await ordersAPI.cancel(currentOrder.id);
            setCurrentOrder(null);
            setOrderItems([]);
            setSelectedTable('');
            loadData();
            toast.success('Orden cancelada');
        } catch (err) {
            toast.error('Error al cancelar orden');
        }
    };

    const processPayment = async () => {
        if (!currentOrder) return;
        try {
            const billRes = await ordersAPI.close(currentOrder.id, {
                payment_method: payMethod,
                amount_paid: currentOrder.total
            });

            setLastBill({
                ...billRes.data,
                items: currentOrder.items,
                table_number: tables.find(t => t.id === parseInt(selectedTable))?.number
            });

            setCurrentOrder(null);
            setOrderItems([]);
            setSelectedTable('');
            setPayModal(false);
            setReceiptModal(true);
            loadData();
            toast.success('Pago procesado exitosamente');
        } catch (err) {
            toast.error('Error al procesar pago');
        }
    };

    const subtotal = orderItems.reduce((sum, i) => sum + parseFloat(i.subtotal), 0);
    const tax = subtotal * 0.16;
    const total = subtotal + tax;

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
                }}>
                    KB
                </div>
                <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
                    <button onClick={() => navigate('/')} title="POS"
                        style={{
                            width: '4rem', height: '4rem', border: 'none', borderRadius: 'var(--radius)',
                            background: 'var(--primary)', color: 'var(--white)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                        }}>
                        <ShoppingCart />
                    </button>
                    <button onClick={() => navigate('/tables')} title="Mesas"
                        style={{
                            width: '4rem', height: '4rem', border: 'none', borderRadius: 'var(--radius)',
                            background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                        }}>
                        <Table />
                    </button>
                    {user?.role === 'admin' && (
                        <button onClick={() => navigate('/admin')} title="Admin"
                            style={{
                                width: '4rem', height: '4rem', border: 'none', borderRadius: 'var(--radius)',
                                background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                            }}>
                            <Settings />
                        </button>
                    )}
                </nav>
                <button onClick={() => { logout(); navigate('/login'); }} title="Salir"
                    style={{
                        width: '4rem', height: '4rem', border: 'none', borderRadius: 'var(--radius)',
                        background: 'rgba(220,53,69,0.2)', color: 'var(--danger)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                    }}>
                    <LogOut />
                </button>
            </aside>

            <main className="main-content" style={{ marginLeft: '5rem' }}>
                <div className="pos-layout">
                    <div className="products-panel">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                            <h2 style={{ fontSize: '2rem', fontWeight: 600 }}>Menú</h2>
                            <div className="search-bar" style={{ flex: 1, maxWidth: '35rem' }}>
                                <Search size={18} />
                                <input
                                    placeholder="Buscar productos..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                            <span style={{ fontSize: '1.3rem', color: 'var(--gray)' }}>
                                {user?.name}
                            </span>
                        </div>

                        <div className="categories-bar">
                            <button
                                className={`cat-btn ${activeCategory === 'all' ? 'active' : ''}`}
                                onClick={() => setActiveCategory('all')}
                            >
                                Todos
                            </button>
                            {categories.map(cat => (
                                <button
                                    key={cat.id}
                                    className={`cat-btn ${activeCategory === String(cat.id) ? 'active' : ''}`}
                                    onClick={() => setActiveCategory(String(cat.id))}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>

                        <div className="products-grid">
                            {filteredProducts.map(product => (
                                <div
                                    key={product.id}
                                    className={`product-card ${product.stock <= 0 ? 'disabled' : ''}`}
                                    onClick={() => addToOrder(product)}
                                >
                                    <div className="img-wrap">
                                        <img src={product.image_url || ''} alt={product.name}
                                            onError={(e) => { e.target.onerror = null; e.target.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120" viewBox="0 0 200 120"><rect width="200" height="120" fill="#f0ebe3"/><rect x="70" y="30" width="60" height="45" rx="4" fill="none" stroke="#c7a17a" stroke-width="2"/><circle cx="85" cy="45" r="5" fill="#c7a17a"/><path d="M70 65 L90 50 L110 60 L130 45 L130 75 L70 75 Z" fill="#c7a17a" opacity="0.3"/><text x="100" y="95" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#a8865f">Sin imagen</text></svg>'); }}
                                        />
                                    </div>
                                    <div className="info">
                                        <h4>{product.name}</h4>
                                        <span className="cat">{product.category_name}</span>
                                        <div className="bottom">
                                            <span className="price">${parseFloat(product.price).toFixed(2)}</span>
                                            <span className={`stock ${product.stock > 10 ? 'stock-ok' : product.stock > 0 ? 'stock-low' : 'stock-out'}`}>
                                                {product.stock > 10 ? `${product.stock} disp.` : product.stock > 0 ? `Últ. ${product.stock}` : 'Agotado'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className={`order-panel ${orderPanelOpen ? 'expanded' : ''}`}>
                        <div className="order-header">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <h3>Orden Actual</h3>
                                <button className="order-toggle-btn" onClick={() => setOrderPanelOpen(!orderPanelOpen)}
                                    style={{ display: 'none', position: 'static', width: '3rem', height: '3rem' }}>
                                    <X size={16} />
                                </button>
                            </div>
                            <select
                                className="table-select"
                                value={selectedTable}
                                onChange={(e) => setSelectedTable(e.target.value)}
                            >
                                <option value="">Sin mesa</option>
                                {tables.filter(t => t.status === 'available').map(t => (
                                    <option key={t.id} value={t.id}>Mesa {t.number} ({t.capacity} personas)</option>
                                ))}
                            </select>
                        </div>

                        <div className="order-items">
                            {orderItems.length === 0 ? (
                                <div className="empty-order">
                                    <ShoppingCart />
                                    <p>Agrega productos</p>
                                </div>
                            ) : (
                                orderItems.map(item => (
                                    <div key={item.id} className="order-item">
                                        <div>
                                            <div className="name">{item.product_name}</div>
                                            <div className="price">${parseFloat(item.unit_price).toFixed(2)}</div>
                                        </div>
                                        <div className="qty-controls">
                                            <button onClick={() => updateQty(item.id, item.quantity - 1)}><Minus size={14} /></button>
                                            <span>{item.quantity}</span>
                                            <button onClick={() => updateQty(item.id, item.quantity + 1)}><Plus size={14} /></button>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                                            <span className="item-total">${parseFloat(item.subtotal).toFixed(2)}</span>
                                            <button className="remove-btn" onClick={() => removeItem(item.id)}>
                                                <X size={16} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="order-summary">
                            <div className="summary-row">
                                <span>Subtotal</span>
                                <span>${subtotal.toFixed(2)}</span>
                            </div>
                            <div className="summary-row">
                                <span>IVA (16%)</span>
                                <span>${tax.toFixed(2)}</span>
                            </div>
                            <div className="summary-row total">
                                <span>Total</span>
                                <span>${total.toFixed(2)}</span>
                            </div>
                        </div>

                        <div className="order-actions">
                            <button className="btn btn-danger" onClick={clearOrder} disabled={!currentOrder}>
                                <Trash2 size={16} /> Limpiar
                            </button>
                            <button className="btn btn-success" onClick={() => setPayModal(true)} disabled={!currentOrder || orderItems.length === 0}>
                                <CreditCard size={16} /> Cobrar
                            </button>
                        </div>
                    </div>
                </div>
            </main>

            {/* Payment Modal */}
            <Modal
                isOpen={payModal}
                onClose={() => setPayModal(false)}
                title="Procesar Pago"
                icon={<CreditCard size={20} />}
                footer={
                    <>
                        <button className="btn btn-ghost" onClick={() => setPayModal(false)}>Cancelar</button>
                        <button className="btn btn-success" onClick={processPayment}>
                            Confirmar Pago
                        </button>
                    </>
                }
            >
                <div className="payment-methods">
                    {[{ id: 'cash', label: 'Efectivo', icon: <CreditCard size={28} /> },
                    { id: 'card', label: 'Tarjeta', icon: <CreditCard size={28} /> },
                    { id: 'transfer', label: 'Transferencia', icon: <CreditCard size={28} /> }
                    ].map(m => (
                        <div
                            key={m.id}
                            className={`pay-method ${payMethod === m.id ? 'active' : ''}`}
                            onClick={() => setPayMethod(m.id)}
                        >
                            {m.icon}
                            <span>{m.label}</span>
                        </div>
                    ))}
                </div>
                <div className="bill-total">
                    <div className="label">Total a Pagar</div>
                    <div className="amount">${total.toFixed(2)}</div>
                </div>
            </Modal>

            {/* Receipt Modal */}
            <Modal
                isOpen={receiptModal}
                onClose={() => setReceiptModal(false)}
                title="Factura"
                icon={<ClipboardList size={20} />}
                footer={
                    <>
                        <button className="btn btn-ghost" onClick={() => setReceiptModal(false)}>Cerrar</button>
                        <button className="btn btn-primary" onClick={() => window.print()}>Imprimir</button>
                    </>
                }
            >
                {lastBill && (
                    <div className="receipt">
                        <div className="receipt-header">
                            <h2>Kayena Bistro</h2>
                            <p>Restaurante & Café</p>
                        </div>
                        <div className="receipt-divider">--------------------------</div>
                        <p>Fecha: {new Date(lastBill.created_at).toLocaleDateString()}</p>
                        <p>Hora: {new Date(lastBill.created_at).toLocaleTimeString()}</p>
                        <p>Mesa: {lastBill.table_number || 'Para llevar'}</p>
                        <p>Factura: #{lastBill.id}</p>
                        <div className="receipt-divider">--------------------------</div>
                        <table className="receipt-table">
                            <tbody>
                                {lastBill.items?.map((item, i) => (
                                    <tr key={i}>
                                        <td>{item.quantity}x {item.product_name}</td>
                                        <td style={{ textAlign: 'right' }}>${parseFloat(item.subtotal).toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="receipt-total">
                            <div className="total-line"><span>Subtotal</span><span>${parseFloat(lastBill.subtotal).toFixed(2)}</span></div>
                            <div className="total-line"><span>IVA</span><span>${parseFloat(lastBill.tax).toFixed(2)}</span></div>
                            <div className="total-line" style={{ marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px dashed var(--dark)' }}>
                                <span>TOTAL</span><span>${parseFloat(lastBill.total).toFixed(2)}</span>
                            </div>
                        </div>
                        <div style={{ textAlign: 'center', marginTop: '2rem', color: 'var(--gray)' }}>
                            <p>Método: {lastBill.payment_method}</p>
                            <p style={{ marginTop: '1rem' }}>¡Gracias por su visita!</p>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
