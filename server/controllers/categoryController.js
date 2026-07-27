const { getConnection } = require('../config/database');

exports.getAll = async (req, res) => {
    try {
        const conn = await getConnection();
        const rows = await conn.query(
            'SELECT c.*, (SELECT COUNT(*) FROM products WHERE category_id = c.id) as product_count FROM categories c ORDER BY c.sort_order, c.name'
        );
        conn.release();
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener categorías' });
    }
};

exports.getById = async (req, res) => {
    try {
        const conn = await getConnection();
        const rows = await conn.query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
        conn.release();
        if (rows.length === 0) return res.status(404).json({ error: 'Categoría no encontrada' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener categoría' });
    }
};

exports.create = async (req, res) => {
    try {
        const { name, icon, sort_order } = req.body;
        if (!name) return res.status(400).json({ error: 'Nombre requerido' });

        const conn = await getConnection();
        const result = await conn.query(
            'INSERT INTO categories (name, icon, sort_order) VALUES (?, ?, ?)',
            [name, icon || 'fa-utensils', sort_order || 0]
        );
        const newCat = await conn.query('SELECT * FROM categories WHERE id = ?', [Number(result.insertId)]);
        conn.release();
        res.status(201).json(newCat[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al crear categoría' });
    }
};

exports.update = async (req, res) => {
    try {
        const { name, icon, sort_order, active } = req.body;
        const conn = await getConnection();
        await conn.query(
            'UPDATE categories SET name = COALESCE(?, name), icon = COALESCE(?, icon), sort_order = COALESCE(?, sort_order), active = COALESCE(?, active) WHERE id = ?',
            [name, icon, sort_order, active, req.params.id]
        );
        const updated = await conn.query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
        conn.release();
        if (updated.length === 0) return res.status(404).json({ error: 'Categoría no encontrada' });
        res.json(updated[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al actualizar categoría' });
    }
};

exports.remove = async (req, res) => {
    try {
        const conn = await getConnection();
        const products = await conn.query('SELECT COUNT(*) as count FROM products WHERE category_id = ?', [req.params.id]);
        if (products[0].count > 0) {
            conn.release();
            return res.status(400).json({ error: 'No se puede eliminar: tiene productos asignados' });
        }
        await conn.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
        conn.release();
        res.json({ message: 'Categoría eliminada' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar categoría' });
    }
};
