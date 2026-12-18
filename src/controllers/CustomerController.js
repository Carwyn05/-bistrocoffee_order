const BaseController = require('../core/BaseController');
const TableModel = require('../models/TableModel');
const ProductModel = require('../models/ProductModel');
const CustomerModel = require('../models/CustomerModel');
const OrderModel = require('../models/OrderModel');
const TableRequestModel = require('../models/TableRequestModel');

class CustomerController extends BaseController {
    clearCustomerTableSession(req) {
        req.session.lockedTableId = null;
        req.session.tableSessionToken = null;
        req.session.customer = null;
    }

    async validateActiveSession(req) {
        const tableId = req.session.lockedTableId;
        const token = req.session.tableSessionToken;
        if (!tableId || !token) return null;

        const table = await TableModel.findById(tableId);
        if (!table || table.status !== 'occupied' || table.current_session_token !== token) {
            this.clearCustomerTableSession(req);
            return null;
        }
        return table;
    }

    selectTable = async (req, res) => {
        const validTable = await this.validateActiveSession(req);
        if (validTable) {
            return res.redirect('/order');
        }
        const tables = await TableModel.findAll();
        this.renderView(res, 'customer/selectTable', { tables }, 'layouts/customerLayout');
    };

    requestTable = async (req, res) => {
        const { table_id, note } = req.body;
        const table = await TableModel.findById(table_id);
        if (!table) return res.redirect('/');
        if (table.status === 'available') {
            return res.redirect(`/order?table_id=${table_id}`);
        }
        const requestId = await TableRequestModel.createRequest(table_id, note);
        res.redirect(`/table-request/${requestId}`);
    };

    waitApproval = async (req, res) => {
        const request = await TableRequestModel.findById(req.params.requestId);
        if (!request) return res.redirect('/');
        const table = await TableModel.findById(request.table_id);

        if (request.status === 'approved') {
            this.clearCustomerTableSession(req);
            if (request.approve_mode === 'join_table' && table && table.status === 'occupied') {
                req.session.lockedTableId = table.id;
                req.session.tableSessionToken = table.current_session_token;
            }
            return res.redirect(`/order?table_id=${request.table_id}`);
        }

        this.renderView(res, 'customer/waitApproval', { request, table }, 'layouts/customerLayout');
    };

    checkRequestStatus = async (req, res) => {
        const request = await TableRequestModel.findById(req.params.requestId);
        if (!request) {
            return this.sendJson(res, false, 'Không tìm thấy yêu cầu', null, 404);
        }
        this.sendJson(res, true, 'OK', {
            status: request.status,
            table_id: request.table_id
        });
    };

    showMenu = async (req, res) => {
        let table = await this.validateActiveSession(req);
        let isLocked = Boolean(table);

        if (!table) {
            const queryTableId = req.query.table_id;
            if (!queryTableId) return res.redirect('/');
            table = await TableModel.findById(queryTableId);
            if (!table || table.status === 'occupied') {
                return res.redirect('/');
            }
        }

        const products = await ProductModel.findAll();
        const customer = req.session.customer || { phone: '', name: '' };

        this.renderView(res, 'customer/menu', {
            table,
            products,
            isLocked,
            customer
        }, 'layouts/customerLayout');
    };

    viewMyOrders = async (req, res) => {
        const table = await this.validateActiveSession(req);
        if (!table) {
            return res.redirect('/');
        }
        const orders = await OrderModel.getActiveOrdersByTableAndToken(
            table.id,
            req.session.tableSessionToken
        );
        this.renderView(res, 'customer/myOrders', { table, orders }, 'layouts/customerLayout');
    };

    lookupCustomer = async (req, res) => {
        const customer = await CustomerModel.findByPhone(req.query.phone);
        this.sendJson(res, true, 'OK', customer);
    };

    submitOrder = async (req, res) => {
        try {
            const validTable = await this.validateActiveSession(req);
            const tableId = validTable ? validTable.id : req.body.table_id;
            const { customer_phone, customer_name, payment_method, cart_json } = req.body;
            const items = JSON.parse(cart_json || '[]');

            if (!tableId || items.length === 0) {
                return res.redirect('/order');
            }

            if (!validTable) {
                const targetTable = await TableModel.findById(tableId);
                if (!targetTable || targetTable.status === 'occupied') {
                    return res.redirect('/');
                }
            }

            let totalAmount = 0;
            for (const item of items) {
                const product = await ProductModel.findById(item.product_id);
                if (!product) throw new Error('Món ăn không hợp lệ.');
                item.price = Number(product.price);
                totalAmount += item.price * Number(item.quantity);
            }

            const { orderId, sessionToken } = await OrderModel.createOrderWithItems({
                table_id: tableId,
                customer_phone,
                customer_name,
                total_amount: totalAmount,
                payment_method
            }, items);

            req.session.lockedTableId = tableId;
            req.session.tableSessionToken = sessionToken;
            if (customer_phone) {
                req.session.customer = { phone: customer_phone.trim(), name: (customer_name || '').trim() };
            }

            res.redirect(`/order-success/${orderId}`);
        } catch (err) {
            res.status(400).send(err.message);
        }
    };

    orderSuccess = async (req, res) => {
        const validTable = await this.validateActiveSession(req);
        if (!validTable) return res.redirect('/');

        const order = await OrderModel.findById(req.params.orderId);
        if (!order || order.session_token !== req.session.tableSessionToken) {
            return res.redirect('/');
        }
        this.renderView(res, 'customer/orderSuccess', { order, table: validTable }, 'layouts/customerLayout');
    };
}

module.exports = new CustomerController();