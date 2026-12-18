const BaseModel = require('../core/BaseModel');
const CustomerModel = require('./CustomerModel');
const TableModel = require('./TableModel');

class OrderModel extends BaseModel {
    constructor() {
        super('orders');
    }

    async createOrderWithItems(orderData, items) {
        const conn = await this.db.getConnection();
        try {
            await conn.beginTransaction();

            const customerId = await CustomerModel.findOrCreate(
                orderData.customer_phone,
                orderData.customer_name,
                conn
            );

            const sessionToken = await TableModel.ensureSessionToken(orderData.table_id, conn);

            const [orderResult] = await conn.query(
                `INSERT INTO orders (table_id, session_token, customer_id, total_amount, payment_method, payment_status, order_status)
                 VALUES (?, ?, ?, ?, ?, 'unpaid', 'active')`,
                [orderData.table_id, sessionToken, customerId, orderData.total_amount, orderData.payment_method]
            );
            const orderId = orderResult.insertId;

            for (const item of items) {
                await conn.query(
                    `INSERT INTO order_items (order_id, product_id, quantity, price, item_status)
                     VALUES (?, ?, ?, ?, 'pending')`,
                    [orderId, item.product_id, item.quantity, item.price]
                );
            }
            await conn.commit();
            return { orderId, sessionToken };
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    }

    async getActiveOrdersByTableAndToken(tableId, sessionToken) {
        if (!tableId || !sessionToken) return [];
        const [orders] = await this.db.query(`
            SELECT o.*, c.name AS customer_name, c.phone AS customer_phone
            FROM orders o
            LEFT JOIN customers c ON o.customer_id = c.id
            WHERE o.table_id = ? AND o.session_token = ? AND o.order_status = 'active'
            ORDER BY o.created_at DESC
        `, [tableId, sessionToken]);

        for (const order of orders) {
            const [items] = await this.db.query(`
                SELECT oi.*, p.name AS product_name
                FROM order_items oi
                JOIN products p ON oi.product_id = p.id
                WHERE oi.order_id = ?
            `, [order.id]);
            order.items = items;
        }
        return orders;
    }

    async getActiveOrdersWithDetails() {
        const [orders] = await this.db.query(`
            SELECT o.*, t.table_name, c.name AS customer_name, c.phone AS customer_phone
            FROM orders o
            JOIN tables t ON o.table_id = t.id
            LEFT JOIN customers c ON o.customer_id = c.id
            WHERE o.order_status = 'active'
            ORDER BY o.created_at DESC
        `);

        for (const order of orders) {
            const [items] = await this.db.query(`
                SELECT oi.*, p.name AS product_name
                FROM order_items oi
                JOIN products p ON oi.product_id = p.id
                WHERE oi.order_id = ?
            `, [order.id]);
            order.items = items;
        }
        return orders;
    }

    async toggleItemStatus(itemId) {
        const [rows] = await this.db.query(`SELECT item_status FROM order_items WHERE id = ?`, [itemId]);
        if (!rows.length) throw new Error('Không tìm thấy món ăn.');
        const nextStatus = rows[0].item_status === 'pending' ? 'served' : 'pending';
        await this.db.query(`UPDATE order_items SET item_status = ? WHERE id = ?`, [nextStatus, itemId]);
        return nextStatus;
    }

    async confirmPayment(orderId) {
        await this.db.query(`UPDATE orders SET payment_status = 'paid' WHERE id = ?`, [orderId]);
    }

    async closeAllOrdersByTable(tableId) {
        const [unpaidRows] = await this.db.query(
            `SELECT COUNT(*) AS count FROM orders WHERE table_id = ? AND order_status = 'active' AND payment_status = 'unpaid'`,
            [tableId]
        );
        if (unpaidRows[0].count > 0) {
            throw new Error('Bàn này vẫn còn hóa đơn chưa thu tiền. Vui lòng thu đủ trước khi đóng bàn.');
        }

        const conn = await this.db.getConnection();
        try {
            await conn.beginTransaction();
            await conn.query(
                `UPDATE orders SET order_status = 'completed' WHERE table_id = ? AND order_status = 'active'`,
                [tableId]
            );
            await TableModel.updateStatus(tableId, 'available', conn);
            await conn.commit();
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    }
}

module.exports = new OrderModel();