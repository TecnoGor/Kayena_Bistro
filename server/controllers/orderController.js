const { getConnection } = require('../config/database');

exports.getAll = async (req, res) => {
    try {
        const { status } = req.query;
        let query = `
            SELECT o.*,
                t.number as table_number,
                e.name as employee_name
            FROM orders o
            LEFT JOIN tables_restaurant t ON o.table_id = t.id
            LEFT JOIN employees e ON o.employee_id = e.id
            WHERE 1=1
        `;
        const params = [];

        if (status) {
            query += ' AND o.status = ?';
            params.push(status);
        }

        query += ' ORDER BY o.created_at DESC';

        const conn = await getConnection();
        const orders = await conn.query(query, params);

        for (const order of orders) {
            order.items = await conn.query(
                `SELECT oi.*, p.name as product_name, p.image_url
                 FROM order_items oi
                 LEFT JOIN products p ON oi.product_id = p.id
                 WHERE oi.order_id = ?`,
                [order.id]
            );
        }

        conn.release();
        res.json(orders);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener órdenes' });
    }
};

exports.getById = async (req, res) => {
    try {
        const conn = await getConnection();
        const orders = await conn.query(
            `SELECT o.*, t.number as table_number, e.name as employee_name
             FROM orders o
             LEFT JOIN tables_restaurant t ON o.table_id = t.id
             LEFT JOIN employees e ON o.employee_id = e.id
             WHERE o.id = ?`,
            [req.params.id]
        );

        if (orders.length === 0) {
            conn.release();
            return res.status(404).json({ error: 'Orden no encontrada' });
        }

        orders[0].items = await conn.query(
            `SELECT oi.*, p.name as product_name, p.image_url
             FROM order_items oi
             LEFT JOIN products p ON oi.product_id = p.id
             WHERE oi.order_id = ?`,
            [req.params.id]
        );

        conn.release();
        res.json(orders[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener orden' });
    }
};

exports.create = async (req, res) => {
    const conn = await getConnection();
    try {
        await conn.beginTransaction();

        const { table_id, employee_id, notes } = req.body;

        const result = await conn.query(
            'INSERT INTO orders (table_id, employee_id, status, notes) VALUES (?, ?, "open", ?)',
            [table_id || null, employee_id || null, notes || null]
        );

        if (table_id) {
            await conn.query(
                'UPDATE tables_restaurant SET status = "occupied" WHERE id = ?',
                [table_id]
            );
        }

        await conn.commit();

        const newOrder = await conn.query('SELECT * FROM orders WHERE id = ?', [Number(result.insertId)]);
        newOrder[0].items = [];
        conn.release();
        res.status(201).json(newOrder[0]);
    } catch (err) {
        await conn.rollback();
        conn.release();
        res.status(500).json({ error: 'Error al crear orden' });
    }
};

exports.addItem = async (req, res) => {
    const conn = await getConnection();
    try {
        await conn.beginTransaction();

        const { product_id, quantity, notes } = req.body;
        const orderId = req.params.id;

        if (!product_id || !quantity) {
            await conn.rollback();
            conn.release();
            return res.status(400).json({ error: 'product_id y quantity requeridos' });
        }

        const order = await conn.query('SELECT * FROM orders WHERE id = ?', [orderId]);
        if (order.length === 0 || order[0].status === 'closed') {
            await conn.rollback();
            conn.release();
            return res.status(400).json({ error: 'Orden no válida' });
        }

        const product = await conn.query('SELECT * FROM products WHERE id = ?', [product_id]);
        if (product.length === 0) {
            await conn.rollback();
            conn.release();
            return res.status(404).json({ error: 'Producto no encontrado' });
        }

        if (product[0].stock < quantity) {
            await conn.rollback();
            conn.release();
            return res.status(400).json({ error: 'Stock insuficiente' });
        }

        const existingItem = await conn.query(
            'SELECT * FROM order_items WHERE order_id = ? AND product_id = ?',
            [orderId, product_id]
        );

        if (existingItem.length > 0) {
            const newQty = existingItem[0].quantity + quantity;
            const newSubtotal = newQty * parseFloat(product[0].price);
            await conn.query(
                'UPDATE order_items SET quantity = ?, subtotal = ?, notes = COALESCE(?, notes) WHERE id = ?',
                [newQty, newSubtotal, notes, existingItem[0].id]
            );
        } else {
            const subtotal = quantity * parseFloat(product[0].price);
            await conn.query(
                'INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal, notes) VALUES (?, ?, ?, ?, ?, ?)',
                [orderId, product_id, quantity, product[0].price, subtotal, notes || null]
            );
        }

        await conn.query(
            'UPDATE products SET stock = stock - ? WHERE id = ?',
            [quantity, product_id]
        );

        const totals = await conn.query(
            'SELECT COALESCE(SUM(subtotal), 0) as subtotal FROM order_items WHERE order_id = ?',
            [orderId]
        );

        const subtotal = parseFloat(totals[0].subtotal);
        const tax = subtotal * 0.16;
        const total = subtotal + tax;

        await conn.query(
            'UPDATE orders SET subtotal = ?, tax = ?, total = ? WHERE id = ?',
            [subtotal, tax, total, orderId]
        );

        await conn.commit();

        const updatedOrder = await conn.query('SELECT * FROM orders WHERE id = ?', [orderId]);
        updatedOrder[0].items = await conn.query(
            `SELECT oi.*, p.name as product_name, p.image_url
             FROM order_items oi
             LEFT JOIN products p ON oi.product_id = p.id
             WHERE oi.order_id = ?`,
            [orderId]
        );
        conn.release();
        res.json(updatedOrder[0]);
    } catch (err) {
        await conn.rollback();
        conn.release();
        res.status(500).json({ error: 'Error al agregar item' });
    }
};

exports.updateItemQty = async (req, res) => {
    const conn = await getConnection();
    try {
        await conn.beginTransaction();

        const { quantity } = req.body;
        const { id, itemId } = req.params;

        if (quantity < 1) {
            const item = await conn.query('SELECT * FROM order_items WHERE id = ? AND order_id = ?', [itemId, id]);
            if (item.length > 0) {
                await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [item[0].quantity, item[0].product_id]);
            }
            await conn.query('DELETE FROM order_items WHERE id = ? AND order_id = ?', [itemId, id]);
        } else {
            const item = await conn.query('SELECT * FROM order_items WHERE id = ? AND order_id = ?', [itemId, id]);
            if (item.length > 0) {
                const diff = quantity - item[0].quantity;
                const newSubtotal = quantity * parseFloat(item[0].unit_price);
                await conn.query(
                    'UPDATE order_items SET quantity = ?, subtotal = ? WHERE id = ?',
                    [quantity, newSubtotal, itemId]
                );
                await conn.query(
                    'UPDATE products SET stock = stock - ? WHERE id = ?',
                    [diff, item[0].product_id]
                );
            }
        }

        const totals = await conn.query(
            'SELECT COALESCE(SUM(subtotal), 0) as subtotal FROM order_items WHERE order_id = ?',
            [id]
        );
        const subtotal = parseFloat(totals[0].subtotal);
        const tax = subtotal * 0.16;
        const total = subtotal + tax;

        await conn.query('UPDATE orders SET subtotal = ?, tax = ?, total = ? WHERE id = ?', [subtotal, tax, total, id]);

        await conn.commit();

        const updatedOrder = await conn.query('SELECT * FROM orders WHERE id = ?', [id]);
        updatedOrder[0].items = await conn.query(
            `SELECT oi.*, p.name as product_name, p.image_url
             FROM order_items oi LEFT JOIN products p ON oi.product_id = p.id
             WHERE oi.order_id = ?`, [id]
        );
        conn.release();
        res.json(updatedOrder[0]);
    } catch (err) {
        await conn.rollback();
        conn.release();
        res.status(500).json({ error: 'Error al actualizar cantidad' });
    }
};

exports.removeItem = async (req, res) => {
    const conn = await getConnection();
    try {
        await conn.beginTransaction();

        const { id, itemId } = req.params;

        const item = await conn.query('SELECT * FROM order_items WHERE id = ? AND order_id = ?', [itemId, id]);
        if (item.length > 0) {
            await conn.query(
                'UPDATE products SET stock = stock + ? WHERE id = ?',
                [item[0].quantity, item[0].product_id]
            );
        }

        await conn.query('DELETE FROM order_items WHERE id = ? AND order_id = ?', [itemId, id]);

        const totals = await conn.query(
            'SELECT COALESCE(SUM(subtotal), 0) as subtotal FROM order_items WHERE order_id = ?', [id]
        );
        const subtotal = parseFloat(totals[0].subtotal);
        const tax = subtotal * 0.16;
        const total = subtotal + tax;
        await conn.query('UPDATE orders SET subtotal = ?, tax = ?, total = ? WHERE id = ?', [subtotal, tax, total, id]);

        await conn.commit();

        const updatedOrder = await conn.query('SELECT * FROM orders WHERE id = ?', [id]);
        updatedOrder[0].items = await conn.query(
            `SELECT oi.*, p.name as product_name, p.image_url
             FROM order_items oi LEFT JOIN products p ON oi.product_id = p.id
             WHERE oi.order_id = ?`, [id]
        );
        conn.release();
        res.json(updatedOrder[0]);
    } catch (err) {
        await conn.rollback();
        conn.release();
        res.status(500).json({ error: 'Error al eliminar item' });
    }
};

exports.close = async (req, res) => {
    const conn = await getConnection();
    try {
        await conn.beginTransaction();

        const { id } = req.params;
        const { payment_method, amount_paid } = req.body;

        const order = await conn.query('SELECT * FROM orders WHERE id = ?', [id]);
        if (order.length === 0) {
            await conn.rollback();
            conn.release();
            return res.status(404).json({ error: 'Orden no encontrada' });
        }

        const total = parseFloat(order[0].total);
        const paid = parseFloat(amount_paid || total);
        const change = paid > total ? paid - total : 0;

        await conn.query(
            'UPDATE orders SET status = "closed", closed_at = NOW() WHERE id = ?',
            [id]
        );

        await conn.query(
            `INSERT INTO bills (order_id, table_id, payment_method, subtotal, tax, total, amount_paid, change_amount)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, order[0].table_id, payment_method || 'cash', order[0].subtotal, order[0].tax, total, paid, change]
        );

        if (order[0].table_id) {
            await conn.query(
                'UPDATE tables_restaurant SET status = "available" WHERE id = ?',
                [order[0].table_id]
            );
        }

        await conn.commit();

        const bill = await conn.query(
            'SELECT * FROM bills WHERE order_id = ? ORDER BY id DESC LIMIT 1', [id]
        );

        conn.release();
        res.json(bill[0]);
    } catch (err) {
        await conn.rollback();
        conn.release();
        res.status(500).json({ error: 'Error al cerrar orden' });
    }
};

exports.cancel = async (req, res) => {
    const conn = await getConnection();
    try {
        await conn.beginTransaction();

        const { id } = req.params;

        const items = await conn.query('SELECT * FROM order_items WHERE order_id = ?', [id]);
        for (const item of items) {
            await conn.query(
                'UPDATE products SET stock = stock + ? WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }

        await conn.query(
            'UPDATE orders SET status = "cancelled" WHERE id = ?', [id]
        );

        const order = await conn.query('SELECT * FROM orders WHERE id = ?', [id]);
        if (order.length > 0 && order[0].table_id) {
            await conn.query(
                'UPDATE tables_restaurant SET status = "available" WHERE id = ?',
                [order[0].table_id]
            );
        }

        await conn.commit();
        res.json({ message: 'Orden cancelada' });
    } catch (err) {
        await conn.rollback();
        conn.release();
        res.status(500).json({ error: 'Error al cancelar orden' });
    }
};
