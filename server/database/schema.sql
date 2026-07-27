CREATE DATABASE IF NOT EXISTS kayena_bistro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE kayena_bistro;

CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(50) DEFAULT 'fa-utensils',
    sort_order INT DEFAULT 0,
    active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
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
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tables_restaurant (
    id INT AUTO_INCREMENT PRIMARY KEY,
    number INT NOT NULL UNIQUE,
    capacity INT NOT NULL DEFAULT 4,
    status ENUM('available','occupied','reserved') DEFAULT 'available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    role ENUM('admin','waiter','cook','cashier','bartender') NOT NULL DEFAULT 'waiter',
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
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
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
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
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bills (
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
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reservations (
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
) ENGINE=InnoDB;

-- Datos iniciales
INSERT INTO categories (name, icon, sort_order) VALUES
('Bebidas Calientes', 'fa-mug-hot', 1),
('Bebidas Frías', 'fa-glass-water', 2),
('Platos Principales', 'fa-utensils', 3),
('Entradas', 'fa-bowl-food', 4),
('Postres', 'fa-ice-cream', 5),
('Coctelería', 'fa-wine-glass', 6);

INSERT INTO products (name, description, category_id, price, stock, image_url) VALUES
('Café Americano', 'Café negro tradicional', 1, 3.50, 100, '/img/cafe-americano.jpg'),
('Capuchino', 'Espresso con espuma de leche', 1, 4.20, 100, '/img/capuchino.jpg'),
('Mocha Helado', 'Café con chocolate y hielo', 1, 5.60, 100, '/img/mocha-helado.jpg'),
('Expreso Doble', 'Doble shot de espresso', 1, 3.80, 100, '/img/expreso.jpg'),
('Café Irlandés', 'Café con whiskey irlandés', 1, 6.50, 100, '/img/cafe-irish.jpg'),
('Latte Vainilla', 'Latte con vainilla natural', 1, 4.80, 100, '/img/latte.jpg'),
('Smoothie Tropical', 'Frutas tropicales frescas', 2, 5.90, 50, '/img/smoothie.jpg'),
('Limonada Fresh', 'Limones naturales', 2, 3.20, 80, '/img/limonada.jpg'),
('Jugo Natural', 'Jugo de temporada', 2, 3.50, 60, '/img/jugo.jpg'),
('Té Verde', 'Té verde orgánico', 2, 3.00, 90, '/img/te-verde.jpg'),
('Salmón a la Parrilla', 'Salmón fresco con hierbas', 3, 18.50, 30, '/img/salmon.jpg'),
('Risotto de Hongos', 'Risotto cremoso con setas', 3, 14.90, 25, '/img/risotto.jpg'),
('Lomo al Carbón', 'Lomo premium a la parrilla', 3, 22.00, 20, '/img/lomo.jpg'),
('Pasta Carbonara', 'Pasta italiana tradicional', 3, 13.50, 35, '/img/pasta.jpg'),
('Ensalada César', 'Lechuga romana, pollo, parmesano', 4, 8.90, 40, '/img/ensalada.jpg'),
('Bruschetta', 'Pan tostado con tomate y albahaca', 4, 7.50, 45, '/img/bruschetta.jpg'),
('Calamares', 'Calamares rebozados', 4, 9.90, 30, '/img/calamares.jpg'),
('Tiramisú', 'Postre italiano clásico', 5, 6.80, 25, '/img/tiramisu.jpg'),
('Cheesecake', 'Tarta de queso cremosa', 5, 7.20, 20, '/img/cheesecake.jpg'),
('Brownie con Helado', 'Brownie chocolate con helado', 5, 8.50, 30, '/img/brownie.jpg'),
('Mojito Clásico', 'Ron, menta, lima, soda', 6, 9.50, 40, '/img/mojito.jpg'),
('Piña Colada', 'Ron, piña, coco', 6, 10.00, 35, '/img/pina-colada.jpg'),
('Sangría', 'Vino tinto con frutas', 6, 8.50, 50, '/img/sangria.jpg'),
('Copa de Vino', 'Vino de la casa', 6, 7.00, 60, '/img/vino.jpg');

INSERT INTO tables_restaurant (number, capacity, status) VALUES
(1, 2, 'available'), (2, 2, 'available'), (3, 4, 'available'),
(4, 4, 'available'), (5, 6, 'available'), (6, 6, 'available'),
(7, 8, 'available'), (8, 10, 'available'), (9, 4, 'available'),
(10, 2, 'available');

INSERT INTO employees (name, role, username, password) VALUES
('Carlos Mendoza', 'admin', 'admin', '$2a$10$IXlN6wNlG8x0GJpHnMkIjOQnUz3HxZ8K5L1V7M2B9N4C6D8E0F2G4'),
('María García', 'waiter', 'maria', '$2a$10$IXlN6wNlG8x0GJpHnMkIjOQnUz3HxZ8K5L1V7M2B9N4C6D8E0F2G4'),
('Juan López', 'cook', 'juan', '$2a$10$IXlN6wNlG8x0GJpHnMkIjOQnUz3HxZ8K5L1V7M2B9N4C6D8E0F2G4'),
('Ana Rodríguez', 'cashier', 'ana', '$2a$10$IXlN6wNlG8x0GJpHnMkIjOQnUz3HxZ8K5L1V7M2B9N4C6D8E0F2G4');
