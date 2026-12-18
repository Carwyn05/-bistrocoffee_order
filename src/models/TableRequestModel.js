const BaseModel = require('../core/BaseModel');
const OrderModel = require('./OrderModel');
const TableModel = require('./TableModel');

class TableRequestModel extends BaseModel {
    constructor() {
        super('table_requests');
    }

    async createRequest(tableId) {
        const [result] = await this.db.query(
            `INSERT INTO table_requests (table_id, status) VALUES (?, 'pending')`,
            [tableId]
        );
        return result.insertId;
    }

    async getPendingRequests() {
        const [rows] = await this.db.query(`
            SELECT tr.*, t.table_name
            FROM table_requests tr
            JOIN tables t ON tr.table_id = t.id
            WHERE tr.status = 'pending'
            ORDER BY tr.created_at ASC
        `);
        return rows;
    }

    async approveRequest(requestId) {
        const request = await this.findById(requestId);
        if (!request) throw new Error('Không tìm thấy yêu cầu.');
        if (request.status !== 'pending') return request.table_id;

        const [unpaidRows] = await this.db.query(
            `SELECT COUNT(*) AS count FROM orders WHERE table_id = ? AND order_status = 'active' AND payment_status = 'unpaid'`,
            [request.table_id]
        );
        if (unpaidRows[0].count > 0) {
            throw new Error('Bàn này vẫn còn hóa đơn chưa thu tiền. Vui lòng xác nhận thu tiền trước khi duyệt mở bàn.');
        }

        const conn = await this.db.getConnection();
        try {
            await conn.beginTransaction();

            await conn.query(
                `UPDATE orders SET order_status = 'completed' WHERE table_id = ? AND order_status = 'active'`,
                [request.table_id]
            );
            await TableModel.updateStatus(request.table_id, 'available', conn);
            await conn.query(
                `UPDATE table_requests SET status = 'approved' WHERE table_id = ? AND status = 'pending'`,
                [request.table_id]
            );

            await conn.commit();
            return request.table_id;
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    }

    async rejectRequest(requestId) {
        await this.db.query(`UPDATE table_requests SET status = 'rejected' WHERE id = ?`, [requestId]);
    }
}

module.exports = new TableRequestModel();