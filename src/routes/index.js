const express = require('express');
const router = express.Router();
const CustomerController = require('../controllers/CustomerController');
const StaffController = require('../controllers/StaffController');

const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

router.get('/', asyncHandler(CustomerController.selectTable));
router.post('/table-request', asyncHandler(CustomerController.requestTable));
router.get('/table-request/:requestId', asyncHandler(CustomerController.waitApproval));
router.get('/api/table-request/:requestId', asyncHandler(CustomerController.checkRequestStatus));
router.get('/order', asyncHandler(CustomerController.showMenu));
router.get('/my-orders', asyncHandler(CustomerController.viewMyOrders));
router.get('/api/customer/lookup', asyncHandler(CustomerController.lookupCustomer));
router.post('/order/submit', asyncHandler(CustomerController.submitOrder));
router.get('/order-success/:orderId', asyncHandler(CustomerController.orderSuccess));

router.get('/staff', asyncHandler(StaffController.showDashboard));
router.get('/staff/api/dashboard', asyncHandler(StaffController.getDashboardData));
router.patch('/staff/api/items/:itemId/serve', asyncHandler(StaffController.serveItem));
router.patch('/staff/api/orders/:orderId/pay', asyncHandler(StaffController.confirmPayment));
router.post('/staff/api/tables/:tableId/close', asyncHandler(StaffController.closeTable));
router.post('/staff/api/table-requests/:requestId/approve', asyncHandler(StaffController.approveTableRequest));
router.post('/staff/api/table-requests/:requestId/reject', asyncHandler(StaffController.rejectTableRequest));

module.exports = router;