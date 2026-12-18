const BaseModel = require('../core/BaseModel');

class CustomerModel extends BaseModel {
    constructor() {
        super('customers');
    }

    async findByPhone(phone) {
        if (!phone) return null;
        const [rows] = await this.db.query('SELECT * FROM customers WHERE phone = ?', [phone.trim()]);
        return rows[0] || null;
    }

    async findOrCreate(phone, name, connection = this.db) {
        if (!phone || phone.trim() === '') return null;
        const cleanPhone = phone.trim();
        const [rows] = await connection.query('SELECT * FROM customers WHERE phone = ?', [cleanPhone]);

        if (rows.length > 0) {
            const customer = rows[0];
            const updatedName = name && name.trim() !== '' ? name.trim() : customer.name;
            await connection.query(
                'UPDATE customers SET name = ?, visit_count = visit_count + 1 WHERE id = ?',
                [updatedName, customer.id]
            );
            return customer.id;
        }

        const [result] = await connection.query(
            'INSERT INTO customers (phone, name) VALUES (?, ?)',
            [cleanPhone, name && name.trim() !== '' ? name.trim() : 'Khách hàng']
        );
        return result.insertId;
    }
}

module.exports = new CustomerModel();
