const { getConnection } = require('../config/database');
const bcrypt = require('bcryptjs');

exports.getAll = async (req, res) => {
    try {
        const conn = await getConnection();
        const rows = await conn.query(
            'SELECT id, name, role, username, active, created_at FROM employees ORDER BY name'
        );
        conn.release();
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener empleados' });
    }
};

exports.getById = async (req, res) => {
    try {
        const conn = await getConnection();
        const rows = await conn.query(
            'SELECT id, name, role, username, active, created_at FROM employees WHERE id = ?',
            [req.params.id]
        );
        conn.release();
        if (rows.length === 0) return res.status(404).json({ error: 'Empleado no encontrado' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener empleado' });
    }
};

exports.create = async (req, res) => {
    try {
        const { name, role, username, password } = req.body;
        if (!name || !role || !username || !password) {
            return res.status(400).json({ error: 'Todos los campos son requeridos' });
        }

        const conn = await getConnection();
        const existing = await conn.query('SELECT id FROM employees WHERE username = ?', [username]);
        if (existing.length > 0) {
            conn.release();
            return res.status(400).json({ error: 'El nombre de usuario ya existe' });
        }

        const hash = await bcrypt.hash(password, 10);
        const result = await conn.query(
            'INSERT INTO employees (name, role, username, password) VALUES (?, ?, ?, ?)',
            [name, role, username, hash]
        );

        const newEmp = await conn.query(
            'SELECT id, name, role, username, active, created_at FROM employees WHERE id = ?',
            [Number(result.insertId)]
        );
        conn.release();
        res.status(201).json(newEmp[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al crear empleado' });
    }
};

exports.update = async (req, res) => {
    try {
        const { name, role, username, password, active } = req.body;
        const conn = await getConnection();

        if (password) {
            const hash = await bcrypt.hash(password, 10);
            await conn.query(
                'UPDATE employees SET name = COALESCE(?, name), role = COALESCE(?, role), username = COALESCE(?, username), password = ?, active = COALESCE(?, active) WHERE id = ?',
                [name, role, username, hash, active, req.params.id]
            );
        } else {
            await conn.query(
                'UPDATE employees SET name = COALESCE(?, name), role = COALESCE(?, role), username = COALESCE(?, username), active = COALESCE(?, active) WHERE id = ?',
                [name, role, username, active, req.params.id]
            );
        }

        const updated = await conn.query(
            'SELECT id, name, role, username, active FROM employees WHERE id = ?',
            [req.params.id]
        );
        conn.release();
        if (updated.length === 0) return res.status(404).json({ error: 'Empleado no encontrado' });
        res.json(updated[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al actualizar empleado' });
    }
};

exports.remove = async (req, res) => {
    try {
        const conn = await getConnection();
        await conn.query('UPDATE employees SET active = 0 WHERE id = ?', [req.params.id]);
        conn.release();
        res.json({ message: 'Empleado desactivado' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar empleado' });
    }
};
