import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!username || !password) {
            toast.error('Completa todos los campos');
            return;
        }
        setLoading(true);
        try {
            await login(username, password);
            toast.success('Bienvenido a Kayena Bistro');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Error al iniciar sesión');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="logo">
                    <h1>Kayena <span>Bistro</span></h1>
                    <p>Sistema de Restaurante</p>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Usuario</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Ingresa tu usuario"
                            autoFocus
                        />
                    </div>
                    <div className="form-group">
                        <label>Contraseña</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Ingresa tu contraseña"
                        />
                    </div>
                    <button className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
                        {loading ? 'Ingresando...' : 'Iniciar Sesión'}
                    </button>
                </form>
                <div style={{ marginTop: '2rem', textAlign: 'center', fontSize: '1.2rem', color: 'var(--gray)' }}>
                    <p>Credenciales de prueba:</p>
                    <p><strong>admin</strong> / <strong>admin123</strong></p>
                </div>
            </div>
        </div>
    );
}
