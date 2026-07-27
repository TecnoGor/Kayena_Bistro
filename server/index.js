const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

const originalJson = express.json();
app.use((req, res, next) => {
    const originalJsonCall = res.json.bind(res);
    res.json = (body) => {
        return originalJsonCall(JSON.parse(JSON.stringify(body, (key, value) =>
            typeof value === 'bigint' ? Number(value) : value
        )));
    };
    next();
});
app.use(originalJson);
app.use(express.urlencoded({ extended: true }));

app.use('/img', express.static(path.join(__dirname, '../client/public/img')));
app.use('/uploads', express.static(path.join(__dirname, '../client/public/uploads')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/products', require('./routes/products'));
app.use('/api/tables', require('./routes/tables'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/bills', require('./routes/bills'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/upload', require('./routes/upload'));

if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../client/dist')));
    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, '../client/dist/index.html'));
    });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`Kayena Bistro API corriendo en puerto ${PORT}`);
});
