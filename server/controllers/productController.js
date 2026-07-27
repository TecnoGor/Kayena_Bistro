const { getConnection } = require('../config/database');

exports.getAll = async (req, res) => {
    try {
        const { category_id, search, active } = req.query;
        let query = `
            SELECT p.*, c.name as category_name, c.icon as category_icon
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE 1=1
        `;
        const params = [];

        if (category_id) {
            query += ' AND p.category_id = ?';
            params.push(category_id);
        }
        if (search) {
            query += ' AND (p.name LIKE ? OR p.description LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }
        if (active !== undefined) {
            query += ' AND p.active = ?';
            params.push(active);
        }

        query += ' ORDER BY c.sort_order, p.name';

        const conn = await getConnection();
        const rows = await conn.query(query, params);
        conn.release();
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener productos' });
    }
};

exports.getById = async (req, res) => {
    try {
        const conn = await getConnection();
        const rows = await conn.query(
            `SELECT p.*, c.name as category_name
             FROM products p
             LEFT JOIN categories c ON p.category_id = c.id
             WHERE p.id = ?`,
            [req.params.id]
        );
        conn.release();
        if (rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener producto' });
    }
};

exports.create = async (req, res) => {
    try {
        const { name, description, category_id, price, stock, image_url } = req.body;
        if (!name || !category_id || price === undefined) {
            return res.status(400).json({ error: 'Nombre, categoría y precio son requeridos' });
        }

        const conn = await getConnection();
        const result = await conn.query(
            'INSERT INTO products (name, description, category_id, price, stock, image_url) VALUES (?, ?, ?, ?, ?, ?)',
            [name, description || '', category_id, price, stock || 0, image_url || '/img/default.jpg']
        );

        const newProd = await conn.query('SELECT * FROM products WHERE id = ?', [Number(result.insertId)]);
        conn.release();
        res.status(201).json(newProd[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al crear producto' });
    }
};

exports.update = async (req, res) => {
    try {
        const { name, description, category_id, price, stock, image_url, active } = req.body;
        const conn = await getConnection();

        await conn.query(
            `UPDATE products SET
                name = COALESCE(?, name),
                description = COALESCE(?, description),
                category_id = COALESCE(?, category_id),
                price = COALESCE(?, price),
                stock = COALESCE(?, stock),
                image_url = COALESCE(?, image_url),
                active = COALESCE(?, active)
            WHERE id = ?`,
            [name, description, category_id, price, stock, image_url, active, req.params.id]
        );

        const updated = await conn.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        conn.release();
        if (updated.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
        res.json(updated[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al actualizar producto' });
    }
};

exports.remove = async (req, res) => {
    try {
        const conn = await getConnection();
        const orders = await conn.query(
            'SELECT COUNT(*) as count FROM order_items WHERE product_id = ?', [req.params.id]
        );
        if (orders[0].count > 0) {
            await conn.query('UPDATE products SET active = 0 WHERE id = ?', [req.params.id]);
            conn.release();
            return res.json({ message: 'Producto desactivado (tiene órdenes asociadas)' });
        }
        await conn.query('DELETE FROM products WHERE id = ?', [req.params.id]);
        conn.release();
        res.json({ message: 'Producto eliminado' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar producto' });
    }
};

exports.updateStock = async (req, res) => {
    try {
        const { stock } = req.body;
        const conn = await getConnection();
        await conn.query('UPDATE products SET stock = ? WHERE id = ?', [stock, req.params.id]);
        const updated = await conn.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        conn.release();
        if (updated.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
        res.json(updated[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al actualizar stock' });
    }
};
