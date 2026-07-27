const { getConnection } = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
        }

        const conn = await getConnection();
        const rows = await conn.query(
            'SELECT * FROM employees WHERE username = ? AND active = 1',
            [username]
        );
        conn.release();

        if (rows.length === 0) {
            return res.status(401).json({ error: 'Credenciales incorrectas' });
        }

        const employee = rows[0];
        const validPass = await bcrypt.compare(password, employee.password);
        if (!validPass) {
            return res.status(401).json({ error: 'Credenciales incorrectas' });
        }

        const token = jwt.sign(
            { id: employee.id, name: employee.name, role: employee.role, username: employee.username },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        res.json({
            token,
            user: {
                id: employee.id,
                name: employee.name,
                role: employee.role,
                username: employee.username
            }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
};

exports.getProfile = async (req, res) => {
    try {
        const conn = await getConnection();
        const rows = await conn.query(
            'SELECT id, name, role, username, created_at FROM employees WHERE id = ?',
            [req.user.id]
        );
        conn.release();

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error interno del servidor' });
    }
};
