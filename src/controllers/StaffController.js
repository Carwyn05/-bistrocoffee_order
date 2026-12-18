const BaseController = require('../core/BaseController');
const OrderModel = require('../models/OrderModel');
const TableModel = require('../models/TableModel');
const TableRequestModel = require('../models/TableRequestModel');

class StaffController extends BaseController {
    showDashboard = async (req, res) => {
        const tables = await TableModel.findAll();
        const activeOrders = await OrderModel.getActiveOrdersWithDetails();
        const pendingRequests = await TableRequestModel.getPendingRequests();
        this.renderView(res, 'staff/dashboard', { tables, activeOrders, pendingRequests }, 'layouts/staffLayout');
    };

    getDashboardData = async (req, res) => {
        try {
            const tables = await TableModel.findAll();
            const activeOrders = await OrderModel.getActiveOrdersWithDetails();
            const pendingRequests = await TableRequestModel.getPendingRequests();
            this.sendJson(res, true, 'OK', { tables, activeOrders, pendingRequests });
        } catch (err) {
            this.sendJson(res, false, err.message, null, 500);
        }
    };

    serveItem = async (req, res) => {
        try {
            const newStatus = await OrderModel.toggleItemStatus(req.params.itemId);
            this.sendJson(res, true, 'Đã cập nhật trạng thái món', { item_status: newStatus });
        } catch (err) {
            this.sendJson(res, false, err.message, null, 500);
        }
    };

    confirmPayment = async (req, res) => {
        try {
            await OrderModel.confirmPayment(req.params.orderId);
            this.sendJson(res, true, 'Đã xác nhận thu tiền');
        } catch (err) {
            this.sendJson(res, false, err.message, null, 500);
        }
    };

    closeTable = async (req, res) => {
        try {
            await OrderModel.closeAllOrdersByTable(req.params.tableId);
            this.sendJson(res, true, 'Đã đóng bàn và hoàn tất tất cả hóa đơn');
        } catch (err) {
            this.sendJson(res, false, err.message, null, 400);
        }
    };

    approveTableRequest = async (req, res) => {
        try {
            await TableRequestModel.approveRequest(req.params.requestId);
            this.sendJson(res, true, 'Đã duyệt mở bàn cho khách mới');
        } catch (err) {
            this.sendJson(res, false, err.message, null, 400);
        }
    };

    rejectTableRequest = async (req, res) => {
        try {
            await TableRequestModel.rejectRequest(req.params.requestId);
            this.sendJson(res, true, 'Đã từ chối yêu cầu');
        } catch (err) {
            this.sendJson(res, false, err.message, null, 400);
        }
    };
}

module.exports = new StaffController();