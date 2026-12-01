const express = require('express');
const accountingController = require('../controllers/accountingController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const appRouter = express.Router();

appRouter.use(protect);
appRouter.use(authorize('Super Admin', 'Temple Admin', 'Accountant'));

appRouter.post('/expense', accountingController.addExpense);
appRouter.get('/expenses', accountingController.getExpenses);
appRouter.post('/expenses/:id/approve', accountingController.approveExpense);
appRouter.post('/expenses/:id/reject', accountingController.rejectExpense);
appRouter.post('/income', accountingController.addIncome);
appRouter.get('/ledger', accountingController.getLedger);
appRouter.get('/summary', accountingController.getSummary);
appRouter.get('/settings', accountingController.getAccountingSettings);
appRouter.put('/settings', accountingController.updateAccountingSettings);

module.exports = appRouter;
