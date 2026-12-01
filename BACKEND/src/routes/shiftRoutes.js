const express = require('express');
const router = express.Router();
const shiftController = require('../controllers/shiftController');
const { protect, authorize } = require('../middlewares/authMiddleware');

// Counter staff routes
router.post('/open', protect, shiftController.openShift);
router.get('/current', protect, shiftController.getCurrentShift);
router.post('/close', protect, shiftController.closeShift);
router.get('/unclosed-check', protect, shiftController.checkUnclosedPreviousShifts);
router.post('/:id/force-close', protect, shiftController.forceCloseShift);

// Admin / Accountant routes
router.get('/daily-closure-records', protect, authorize('Super Admin', 'Temple Admin', 'Accountant'), shiftController.getDailyDayCloseRecords);
router.get('/daily-summary', protect, authorize('Super Admin', 'Temple Admin', 'Accountant'), shiftController.getDailySummary);
router.get('/settlement-history', protect, authorize('Super Admin', 'Temple Admin', 'Accountant'), shiftController.getSettlementHistory);
router.get('/pending', protect, authorize('Super Admin', 'Temple Admin', 'Accountant'), shiftController.getPendingShifts);
router.post('/:id/verify', protect, authorize('Super Admin', 'Temple Admin', 'Accountant'), shiftController.verifyShift);
router.post('/:id/settle', protect, authorize('Super Admin', 'Temple Admin', 'Accountant'), shiftController.verifyShift);

module.exports = router;
