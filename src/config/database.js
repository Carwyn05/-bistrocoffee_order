
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS,
    database: process.env.DB_NAME || 'restaurant_db',

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,

    // Chỉ sử dụng cho môi trường MySQL local đáng tin cậy
    allowPublicKeyRetrieval: true
});

module.exports = pool;
