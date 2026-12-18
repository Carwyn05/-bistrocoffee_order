const pool = require('../config/database');

class BaseModel {
    constructor(tableName) {
        this.tableName = tableName;
        this.db = pool;
    }

    async findAll() {
        const [rows] = await this.db.query(`SELECT * FROM ${this.tableName}`);
        return rows;
    }

    async findById(id) {
        const [rows] = await this.db.query(`SELECT * FROM ${this.tableName} WHERE id = ?`, [id]);
        return rows[0] || null;
    }
}

module.exports = BaseModel;
