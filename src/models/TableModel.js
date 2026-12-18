const BaseModel = require('../core/BaseModel');
const crypto = require('crypto');

class TableModel extends BaseModel {
    constructor() {
        super('tables');
    }

    generateToken() {
        return crypto.randomBytes(16).toString('hex');
    }

    async updateStatus(tableId, status, conn = null) {
        const executor = conn || this.db;
        if (status === 'available') {
            await executor.query(
                `UPDATE tables SET status = 'available', current_session_token = NULL WHERE id = ?`,
                [tableId]
            );
        } else {
            await executor.query(
                `UPDATE tables SET status = ? WHERE id = ?`,
                [status, tableId]
            );
        }
    }

    async ensureSessionToken(tableId, conn = null) {
        const executor = conn || this.db;
        const [rows] = await executor.query(
            `SELECT current_session_token FROM tables WHERE id = ?`,
            [tableId]
        );
        if (rows[0] && rows[0].current_session_token) {
            return rows[0].current_session_token;
        }
        const token = this.generateToken();
        await executor.query(
            `UPDATE tables SET status = 'occupied', current_session_token = ? WHERE id = ?`,
            [token, tableId]
        );
        return token;
    }
}

module.exports = new TableModel();