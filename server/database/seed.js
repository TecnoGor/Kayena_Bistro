const { getConnection } = require('../config/database');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function seed() {
    let conn;
    try {
        conn = await getConnection();
        console.log('Conectado a MariaDB. Ejecutando seed...');

        await conn.query(`
            CREATE DATABASE IF NOT EXISTS kayena_bistro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
        `);
        await conn.query(`USE kayena_bistro`);

        const tables = [
            `CREATE TABLE IF NOT EXISTS categories (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                icon VARCHAR(50) DEFAULT 'fa-utensils',
                sort_order INT DEFAULT 0,
                active TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB`,

            `CREATE TABLE IF NOT EXISTS products (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(150) NOT NULL,
                description TEXT,
                category_id INT NOT NULL,
                price DECIMAL(10,2) NOT NULL DEFAULT 0,
                stock INT NOT NULL DEFAULT 0,
                image_url VARCHAR(500) DEFAULT '/img/default.jpg',
                active TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT ON UPDATE CASCADE
            ) ENGINE=InnoDB`,

            `CREATE TABLE IF NOT EXISTS tables_restaurant (
                id INT AUTO_INCREMENT PRIMARY KEY,
                number INT NOT NULL UNIQUE,
                capacity INT NOT NULL DEFAULT 4,
                status ENUM('available','occupied','reserved') DEFAULT 'available',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB`,

            `CREATE TABLE IF NOT EXISTS employees (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(150) NOT NULL,
                role ENUM('admin','waiter','cook','cashier','bartender') NOT NULL DEFAULT 'waiter',
                username VARCHAR(50) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                active TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB`,

            `CREATE TABLE IF NOT EXISTS orders (
                id INT AUTO_INCREMENT PRIMARY KEY,
                table_id INT DEFAULT NULL,
                employee_id INT DEFAULT NULL,
                status ENUM('open','in_progress','closed','cancelled') DEFAULT 'open',
                subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
                tax DECIMAL(10,2) NOT NULL DEFAULT 0,
                total DECIMAL(10,2) NOT NULL DEFAULT 0,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                closed_at TIMESTAMP NULL,
                FOREIGN KEY (table_id) REFERENCES tables_restaurant(id) ON DELETE SET NULL ON UPDATE CASCADE,
                FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL ON UPDATE CASCADE
            ) ENGINE=InnoDB`,

            `CREATE TABLE IF NOT EXISTS order_items (
                id INT AUTO_INCREMENT PRIMARY KEY,
                order_id INT NOT NULL,
                product_id INT NOT NULL,
                quantity INT NOT NULL DEFAULT 1,
                unit_price DECIMAL(10,2) NOT NULL,
                subtotal DECIMAL(10,2) NOT NULL,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT ON UPDATE CASCADE
            ) ENGINE=InnoDB`,

            `CREATE TABLE IF NOT EXISTS bills (
                id INT AUTO_INCREMENT PRIMARY KEY,
                order_id INT NOT NULL,
                table_id INT DEFAULT NULL,
                payment_method ENUM('cash','card','transfer') NOT NULL DEFAULT 'cash',
                subtotal DECIMAL(10,2) NOT NULL,
                tax DECIMAL(10,2) NOT NULL,
                total DECIMAL(10,2) NOT NULL,
                amount_paid DECIMAL(10,2) DEFAULT 0,
                change_amount DECIMAL(10,2) DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT ON UPDATE CASCADE,
                FOREIGN KEY (table_id) REFERENCES tables_restaurant(id) ON DELETE SET NULL ON UPDATE CASCADE
            ) ENGINE=InnoDB`,

            `CREATE TABLE IF NOT EXISTS reservations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                table_id INT NOT NULL,
                customer_name VARCHAR(150) NOT NULL,
                customer_phone VARCHAR(30),
                customer_email VARCHAR(150),
                reservation_date DATE NOT NULL,
                reservation_time TIME NOT NULL,
                party_size INT NOT NULL DEFAULT 2,
                status ENUM('pending','confirmed','cancelled','completed') DEFAULT 'pending',
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (table_id) REFERENCES tables_restaurant(id) ON DELETE CASCADE ON UPDATE CASCADE
            ) ENGINE=InnoDB`
        ];

        for (const sql of tables) {
            await conn.query(sql);
        }
        console.log('Tablas creadas.');

        // const [existingCats] = await conn.query('SELECT COUNT(*) as count FROM categories');
        // if (existingCats[0].count > 0) {
        //     console.log('Datos ya existen. Seed omitido.');
        //     conn.release();
        //     return;
        // }

        const existingCats = await conn.query('SELECT COUNT(*) as count FROM categories');
        if (existingCats[0].count > 0) {
            console.log('Datos ya existen. Seed omitido.');
            conn.release();
            return;
        }

        await conn.query(`
            INSERT INTO categories (name, icon, sort_order) VALUES
            ('Bebidas Calientes', 'fa-mug-hot', 1),
            ('Bebidas Frías', 'fa-glass-water', 2),
            ('Platos Principales', 'fa-utensils', 3),
            ('Entradas', 'fa-bowl-food', 4),
            ('Postres', 'fa-ice-cream', 5),
            ('Coctelería', 'fa-wine-glass', 6)
        `);

        const products = [
            ['Café Americano', 'Café negro tradicional', 1, 3.50, 100],
            ['Capuchino', 'Espresso con espuma de leche', 1, 4.20, 100],
            ['Mocha Helado', 'Café con chocolate y hielo', 1, 5.60, 100],
            ['Expreso Doble', 'Doble shot de espresso', 1, 3.80, 100],
            ['Café Irlandés', 'Café con whiskey irlandés', 1, 6.50, 100],
            ['Latte Vainilla', 'Latte con vainilla natural', 1, 4.80, 100],
            ['Smoothie Tropical', 'Frutas tropicales frescas', 2, 5.90, 50],
            ['Limonada Fresh', 'Limones naturales', 2, 3.20, 80],
            ['Jugo Natural', 'Jugo de temporada', 2, 3.50, 60],
            ['Té Verde', 'Té verde orgánico', 2, 3.00, 90],
            ['Salmón a la Parrilla', 'Salmón fresco con hierbas', 3, 18.50, 30],
            ['Risotto de Hongos', 'Risotto cremoso con setas', 3, 14.90, 25],
            ['Lomo al Carbón', 'Lomo premium a la parrilla', 3, 22.00, 20],
            ['Pasta Carbonara', 'Pasta italiana tradicional', 3, 13.50, 35],
            ['Ensalada César', 'Lechuga romana, pollo, parmesano', 4, 8.90, 40],
            ['Bruschetta', 'Pan tostado con tomate y albahaca', 4, 7.50, 45],
            ['Calamares', 'Calamares rebozados', 4, 9.90, 30],
            ['Tiramisú', 'Postre italiano clásico', 5, 6.80, 25],
            ['Cheesecake', 'Tarta de queso cremosa', 5, 7.20, 20],
            ['Brownie con Helado', 'Brownie chocolate con helado', 5, 8.50, 30],
            ['Mojito Clásico', 'Ron, menta, lima, soda', 6, 9.50, 40],
            ['Piña Colada', 'Ron, piña, coco', 6, 10.00, 35],
            ['Sangría', 'Vino tinto con frutas', 6, 8.50, 50],
            ['Copa de Vino', 'Vino de la casa', 6, 7.00, 60]
        ];

        for (const [name, desc, cat, price, stock] of products) {
            await conn.query(
                'INSERT INTO products (name, description, category_id, price, stock) VALUES (?, ?, ?, ?, ?)',
                [name, desc, cat, price, stock]
            );
        }

        for (let i = 1; i <= 10; i++) {
            const cap = i <= 2 ? 2 : i <= 4 ? 4 : i <= 6 ? 6 : i <= 8 ? 8 : i <= 9 ? 4 : 2;
            await conn.query(
                'INSERT INTO tables_restaurant (number, capacity) VALUES (?, ?)',
                [i, cap]
            );
        }

        const hash = await bcrypt.hash('admin123', 10);
        const hash2 = await bcrypt.hash('mesa123', 10);
        await conn.query(
            'INSERT INTO employees (name, role, username, password) VALUES (?, ?, ?, ?)',
            ['Carlos Mendoza', 'admin', 'admin', hash]
        );
        await conn.query(
            'INSERT INTO employees (name, role, username, password) VALUES (?, ?, ?, ?)',
            ['María García', 'waiter', 'maria', hash2]
        );
        await conn.query(
            'INSERT INTO employees (name, role, username, password) VALUES (?, ?, ?, ?)',
            ['Juan López', 'cook', 'juan', hash2]
        );
        await conn.query(
            'INSERT INTO employees (name, role, username, password) VALUES (?, ?, ?, ?)',
            ['Ana Rodríguez', 'cashier', 'ana', hash2]
        );

        console.log('Seed completado exitosamente!');
        conn.release();
    } catch (err) {
        console.error('Error en seed:', err);
        if (conn) conn.release();
    }
}

seed();
