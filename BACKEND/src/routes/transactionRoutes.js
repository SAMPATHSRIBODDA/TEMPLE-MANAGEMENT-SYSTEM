const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transactionController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);

// Master Unified Revenue & Transactions (All Categories & Channels)
router.get('/unified', transactionController.getUnifiedTransactions);
router.post('/confirm-cash-payment', authorize('Super Admin', 'Temple Admin', 'Counter Staff', 'Accountant'), transactionController.confirmUnifiedCashPayment);

// Refunds & Cancellations Register & Settlement
router.get('/refunds', transactionController.getRefunds);
router.post('/settle-refund', authorize('Super Admin', 'Temple Admin', 'Accountant'), transactionController.settleRefund);

// Create a transaction (counter sale)
router.post('/', transactionController.createTransaction);

// Refund / cancel a transaction receipt
router.post('/:id/refund', authorize('Super Admin', 'Temple Admin', 'Accountant'), transactionController.refundTransaction);

// Get transaction list (paginated)
router.get('/', transactionController.getTransactions);

// Get today's summary (for closing dashboard)
router.get('/summary', transactionController.getTransactionSummary);

// Get report data
router.get('/reports', transactionController.getReport);

// Get app transactions
router.get('/app-transactions', transactionController.getAppTransactions);

// Get online bookings by category
router.get('/online-bookings', transactionController.getOnlineBookings);

// Get tickets for wallet
router.get('/tickets', transactionController.getTickets);
router.post('/tickets/:id/confirm-cash', authorize('Super Admin', 'Temple Admin', 'Counter Staff', 'Accountant'), transactionController.confirmCashTicketPayment);

module.exports = router;
