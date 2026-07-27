const { getConnection } = require('../config/database');

exports.getAll = async (req, res) => {
    try {
        const { date, limit } = req.query;
        let query = `
            SELECT b.*, t.number as table_number,
                o.status as order_status
            FROM bills b
            LEFT JOIN tables_restaurant t ON b.table_id = t.id
            LEFT JOIN orders o ON b.order_id = o.id
            WHERE 1=1
        `;
        const params = [];

        if (date) {
            query += ' AND DATE(b.created_at) = ?';
            params.push(date);
        }

        query += ' ORDER BY b.created_at DESC';

        if (limit) {
            query += ' LIMIT ?';
            params.push(parseInt(limit));
        }

        const conn = await getConnection();
        const rows = await conn.query(query, params);
        conn.release();
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener facturas' });
    }
};

exports.getById = async (req, res) => {
    try {
        const conn = await getConnection();
        const rows = await conn.query(
            `SELECT b.*, t.number as table_number
             FROM bills b
             LEFT JOIN tables_restaurant t ON b.table_id = t.id
             WHERE b.id = ?`,
            [req.params.id]
        );

        if (rows.length === 0) {
            conn.release();
            return res.status(404).json({ error: 'Factura no encontrada' });
        }

        rows[0].items = await conn.query(
            `SELECT oi.*, p.name as product_name
             FROM order_items oi
             LEFT JOIN products p ON oi.product_id = p.id
             WHERE oi.order_id = ?`,
            [rows[0].order_id]
        );

        conn.release();
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener factura' });
    }
};

exports.getStats = async (req, res) => {
    try {
        const conn = await getConnection();

        const totalOrders = await conn.query('SELECT COUNT(*) as count FROM orders WHERE status = "closed"');
        const todayOrders = await conn.query(
            'SELECT COUNT(*) as count FROM orders WHERE status = "closed" AND DATE(created_at) = CURDATE()'
        );
        const totalRevenue = await conn.query('SELECT COALESCE(SUM(total), 0) as total FROM bills');
        const todayRevenue = await conn.query(
            'SELECT COALESCE(SUM(total), 0) as total FROM bills WHERE DATE(created_at) = CURDATE()'
        );
        const totalProducts = await conn.query('SELECT COUNT(*) as count FROM products WHERE active = 1');
        const lowStock = await conn.query('SELECT COUNT(*) as count FROM products WHERE stock < 10 AND active = 1');
        const tablesAvail = await conn.query('SELECT COUNT(*) as count FROM tables_restaurant WHERE status = "available"');
        const tablesOcc = await conn.query('SELECT COUNT(*) as count FROM tables_restaurant WHERE status = "occupied"');
        const tablesRes = await conn.query('SELECT COUNT(*) as count FROM tables_restaurant WHERE status = "reserved"');

        const topProducts = await conn.query(`
            SELECT p.name, SUM(oi.quantity) as count, SUM(oi.subtotal) as revenue
            FROM order_items oi
            JOIN products p ON oi.product_id = p.id
            JOIN orders o ON oi.order_id = o.id
            WHERE o.status = 'closed'
            GROUP BY p.id, p.name
            ORDER BY count DESC
            LIMIT 5
        `);

        conn.release();
        res.json({
            totalOrders: totalOrders[0].count,
            todayOrders: todayOrders[0].count,
            totalRevenue: parseFloat(totalRevenue[0].total),
            todayRevenue: parseFloat(todayRevenue[0].total),
            totalProducts: totalProducts[0].count,
            lowStock: lowStock[0].count,
            tablesAvailable: tablesAvail[0].count,
            tablesOccupied: tablesOcc[0].count,
            tablesReserved: tablesRes[0].count,
            topProducts
        });
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener estadísticas' });
    }
};
