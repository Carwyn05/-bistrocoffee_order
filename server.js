const express = require('express');
const path = require('path');
const session = require('express-session');
const expressLayouts = require('express-ejs-layouts');
require('dotenv').config();

const routes = require('./src/routes/index');
const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: process.env.SESSION_SECRET || 'smart_order_secret',
    resave: false,
    saveUninitialized: true
}));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'src/views'));
app.use(expressLayouts);

app.use('/', routes);
app.use((err, req, res, next) => {
    console.error('Lỗi xử lý request:', err.message);
    if (req.path.startsWith('/api/') || req.path.startsWith('/staff/api/')) {
        return res.status(500).json({ success: false, message: err.message });
    }
    res.status(500).send(`Đã xảy ra lỗi hệ thống: ${err.message}`);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
