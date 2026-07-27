const { getConnection } = require('../config/database');

exports.getAll = async (req, res) => {
    try {
        const conn = await getConnection();
        const rows = await conn.query(`
            SELECT t.*,
                (SELECT COUNT(*) FROM orders WHERE table_id = t.id AND status IN ('open','in_progress')) as active_orders
            FROM tables_restaurant t
            ORDER BY t.number
        `);
        conn.release();
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener mesas' });
    }
};

exports.getById = async (req, res) => {
    try {
        const conn = await getConnection();
        const rows = await conn.query('SELECT * FROM tables_restaurant WHERE id = ?', [req.params.id]);
        conn.release();
        if (rows.length === 0) return res.status(404).json({ error: 'Mesa no encontrada' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener mesa' });
    }
};

exports.create = async (req, res) => {
    try {
        const { number, capacity, status } = req.body;
        if (!number) return res.status(400).json({ error: 'Número de mesa requerido' });

        const conn = await getConnection();
        const existing = await conn.query('SELECT id FROM tables_restaurant WHERE number = ?', [number]);
        if (existing.length > 0) {
            conn.release();
            return res.status(400).json({ error: 'Ya existe una mesa con ese número' });
        }

        const result = await conn.query(
            'INSERT INTO tables_restaurant (number, capacity, status) VALUES (?, ?, ?)',
            [number, capacity || 4, status || 'available']
        );
        const newTable = await conn.query('SELECT * FROM tables_restaurant WHERE id = ?', [Number(result.insertId)]);
        conn.release();
        res.status(201).json(newTable[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al crear mesa' });
    }
};

exports.update = async (req, res) => {
    try {
        const { number, capacity, status } = req.body;
        const conn = await getConnection();
        await conn.query(
            'UPDATE tables_restaurant SET number = COALESCE(?, number), capacity = COALESCE(?, capacity), status = COALESCE(?, status) WHERE id = ?',
            [number, capacity, status, req.params.id]
        );
        const updated = await conn.query('SELECT * FROM tables_restaurant WHERE id = ?', [req.params.id]);
        conn.release();
        if (updated.length === 0) return res.status(404).json({ error: 'Mesa no encontrada' });
        res.json(updated[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al actualizar mesa' });
    }
};

exports.updateStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const conn = await getConnection();
        await conn.query('UPDATE tables_restaurant SET status = ? WHERE id = ?', [status, req.params.id]);
        const updated = await conn.query('SELECT * FROM tables_restaurant WHERE id = ?', [req.params.id]);
        conn.release();
        if (updated.length === 0) return res.status(404).json({ error: 'Mesa no encontrada' });
        res.json(updated[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al actualizar estado' });
    }
};

exports.remove = async (req, res) => {
    try {
        const conn = await getConnection();
        const active = await conn.query(
            'SELECT COUNT(*) as count FROM orders WHERE table_id = ? AND status IN ("open","in_progress")',
            [req.params.id]
        );
        if (active[0].count > 0) {
            conn.release();
            return res.status(400).json({ error: 'No se puede eliminar: tiene órdenes activas' });
        }
        await conn.query('DELETE FROM tables_restaurant WHERE id = ?', [req.params.id]);
        conn.release();
        res.json({ message: 'Mesa eliminada' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar mesa' });
    }
};
