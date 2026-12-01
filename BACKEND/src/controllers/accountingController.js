const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const Income = require('../models/Income');
const Temple = require('../models/Temple');
const { emitLiveUpdate } = require('../utils/socketEmitter');
const { resolveTempleFilter, resolveTargetTempleId, aggregateAccountingBalance } = require('../services/financeService');

// POST /api/v1/accounting/expense — Add Expense (Accountant submits for approval, Admin auto-approves)
exports.addExpense = async (req, res) => {
  try {
    const { amount, date, category, description, vendorName, paymentMethod, fundedBy, receiptUrl } = req.body;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || !category) {
      return res.status(400).json({ success: false, message: 'Valid positive amount and category are required' });
    }

    const templeId = req.user.templeId || req.body.templeId;
    if (!templeId) {
      return res.status(400).json({ success: false, message: 'Temple ID is required' });
    }

    const roleName = req.user.role?.name || req.user.role || '';
    const isAdmin = ['Temple Admin', 'Super Admin', 'Admin'].includes(roleName);

    const year = new Date().getFullYear();
    const voucherNumber = `EXP-${year}-${Math.floor(1000 + Math.random() * 9000)}`;

    const expense = new Expense({
      templeId,
      amount: numericAmount,
      date: date || new Date(),
      category,
      description,
      vendorName,
      paymentMethod: paymentMethod || 'Cash',
      fundedBy: fundedBy || 'General Funds',
      receiptUrl: receiptUrl || '',
      voucherNumber,
      recordedBy: req.user._id,
      // If entered by Admin, it is pre-approved; if entered by Accountant, it awaits Admin approval
      status: isAdmin ? 'approved' : 'pending_approval',
      approvedBy: isAdmin ? req.user._id : undefined,
      approvedByName: isAdmin ? `${req.user.firstName || 'Temple'} ${req.user.lastName || 'Admin'}`.trim() : '',
      approvedAt: isAdmin ? new Date() : undefined,
    });

    await expense.save();
    emitLiveUpdate(req, 'accounting', { type: 'EXPENSE_ADDED', expense });
    emitLiveUpdate(req, 'expenses', { action: 'created', expense });

    return res.status(201).json({
      success: true,
      message: isAdmin 
        ? `Expense voucher ${voucherNumber} approved and recorded.`
        : `Expense voucher ${voucherNumber} submitted. Awaiting Temple Admin approval.`,
      data: expense,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// GET /api/v1/accounting/expenses — List Expenses with approval status and telemetry
exports.getExpenses = async (req, res) => {
  try {
    const filter = resolveTempleFilter(req, req.query.templeId);
    if (filter.templeId && typeof filter.templeId === 'string') {
      filter.templeId = new mongoose.Types.ObjectId(filter.templeId);
    }

    const { status, period, fromDate, toDate, category, search, page = 1, limit = 50 } = req.query;
    const query = { ...filter };

    if (status && status !== 'All') {
      query.status = status;
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    // Period filtering
    if (period && period !== 'all') {
      const now = new Date();
      let start;
      let end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

      if (period === 'today') {
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (period === 'yesterday') {
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);
      } else if (period === 'week') {
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
      } else if (period === 'month') {
        start = new Date(now.getFullYear(), now.getMonth(), 1);
      } else if (period === 'custom' && fromDate) {
        start = new Date(fromDate);
        if (toDate) end = new Date(`${toDate}T23:59:59.999Z`);
      }

      if (start) {
        query.date = { $gte: start, $lte: end };
      }
    }

    if (search) {
      query.$or = [
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { vendorName: { $regex: search, $options: 'i' } },
        { voucherNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const parsedPage = Math.max(1, parseInt(page) || 1);
    const parsedLimit = Math.min(200, Math.max(1, parseInt(limit) || 50));
    const skip = (parsedPage - 1) * parsedLimit;

    const [expenses, total, aggr] = await Promise.all([
      Expense.find(query)
        .populate('recordedBy', 'firstName lastName role')
        .populate('approvedBy', 'firstName lastName role')
        .sort({ date: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      Expense.countDocuments(query),
      Expense.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$status',
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    let pendingAmount = 0;
    let approvedAmount = 0;
    let rejectedAmount = 0;
    let pendingCount = 0;
    let approvedCount = 0;
    let rejectedCount = 0;

    aggr.forEach((item) => {
      if (item._id === 'pending_approval') {
        pendingAmount = item.totalAmount;
        pendingCount = item.count;
      } else if (item._id === 'approved') {
        approvedAmount = item.totalAmount;
        approvedCount = item.count;
      } else if (item._id === 'rejected') {
        rejectedAmount = item.totalAmount;
        rejectedCount = item.count;
      }
    });

    return res.json({
      success: true,
      data: expenses,
      total,
      page: parsedPage,
      limit: parsedLimit,
      telemetry: {
        totalExpensesCount: total,
        pendingAmount,
        pendingCount,
        approvedAmount,
        approvedCount,
        rejectedAmount,
        rejectedCount,
        netDeductedExpense: approvedAmount,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// POST /api/v1/accounting/expenses/:id/approve — Temple Admin Approves Expense
exports.approveExpense = async (req, res) => {
  try {
    const roleName = req.user.role?.name || req.user.role || '';
    const isAdmin = ['Temple Admin', 'Super Admin', 'Admin'].includes(roleName);
    if (!isAdmin) {
      return res.status(403).json({ success: false, message: 'Only Temple Administrator can approve expenses' });
    }

    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense voucher not found' });
    }

    const adminName = `${req.user.firstName || 'Temple'} ${req.user.lastName || 'Admin'}`.trim();

    expense.status = 'approved';
    expense.approvedBy = req.user._id;
    expense.approvedByName = adminName;
    expense.approvedAt = new Date();
    expense.rejectionReason = '';

    await expense.save();

    emitLiveUpdate(req, 'accounting', { type: 'EXPENSE_APPROVED', expenseId: expense._id });
    emitLiveUpdate(req, 'expenses', { action: 'approved', expense });

    return res.json({
      success: true,
      message: `Expense voucher ${expense.voucherNumber || ''} of ₹${expense.amount.toLocaleString('en-IN')} approved by ${adminName}.`,
      data: expense,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// POST /api/v1/accounting/expenses/:id/reject — Temple Admin Rejects Expense
exports.rejectExpense = async (req, res) => {
  try {
    const roleName = req.user.role?.name || req.user.role || '';
    const isAdmin = ['Temple Admin', 'Super Admin', 'Admin'].includes(roleName);
    if (!isAdmin) {
      return res.status(403).json({ success: false, message: 'Only Temple Administrator can reject expenses' });
    }

    const { reason } = req.body;
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense voucher not found' });
    }

    expense.status = 'rejected';
    expense.rejectionReason = reason || 'Rejected by Temple Administrator';
    await expense.save();

    emitLiveUpdate(req, 'accounting', { type: 'EXPENSE_REJECTED', expenseId: expense._id });
    emitLiveUpdate(req, 'expenses', { action: 'rejected', expense });

    return res.json({
      success: true,
      message: `Expense voucher ${expense.voucherNumber || ''} has been rejected.`,
      data: expense,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// POST /api/v1/accounting/income — Add Income
exports.addIncome = async (req, res) => {
  try {
    const { amount, date, category, description, sourceName, paymentMethod } = req.body;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || !category) {
      return res.status(400).json({ success: false, message: 'Valid positive amount and category are required' });
    }

    const templeId = req.user.templeId || req.body.templeId;
    if (!templeId) {
      return res.status(400).json({ success: false, message: 'Temple ID is required' });
    }

    const income = new Income({
      templeId,
      amount: numericAmount,
      date: date || new Date(),
      category,
      description,
      sourceName,
      paymentMethod,
      recordedBy: req.user._id,
    });

    await income.save();
    emitLiveUpdate(req, 'accounting', { type: 'INCOME_ADDED' });
    return res.status(201).json({ success: true, data: income });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// GET /api/v1/accounting/ledger — General Ledger
exports.getLedger = async (req, res) => {
  try {
    const filter = resolveTempleFilter(req, req.query.templeId);
    if (filter.templeId && typeof filter.templeId === 'string') {
      filter.templeId = new mongoose.Types.ObjectId(filter.templeId);
    }

    const { page = 1, limit = 50, type = 'ALL', search = '', status } = req.query;
    const parsedPage = Math.max(1, parseInt(page) || 1);
    const parsedLimit = Math.min(200, Math.max(1, parseInt(limit) || 50));
    const skip = (parsedPage - 1) * parsedLimit;

    const queryOptions = { ...filter };
    if (search) {
      queryOptions.$or = [
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { vendorName: { $regex: search, $options: 'i' } },
        { sourceName: { $regex: search, $options: 'i' } },
      ];
    }

    let expenses = [];
    let incomes = [];

    const expenseQuery = { ...queryOptions };
    // In strict financial balance, only approved expenses count as ledger debits
    if (status) {
      expenseQuery.status = status;
    } else {
      expenseQuery.status = 'approved';
    }

    if (type === 'ALL' || type === 'EXPENSE') {
      expenses = (await Expense.find(expenseQuery).lean()).map((e) => ({
        ...e,
        type: 'EXPENSE',
        partyName: e.vendorName,
      }));
    }

    if (type === 'ALL' || type === 'INCOME') {
      incomes = (await Income.find(queryOptions).lean()).map((i) => ({
        ...i,
        type: 'INCOME',
        partyName: i.sourceName,
      }));
    }

    const combined = [...incomes, ...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));
    const total = combined.length;
    const paginatedData = combined.slice(skip, skip + parsedLimit);

    return res.json({ success: true, data: paginatedData, total, page: parsedPage, limit: parsedLimit });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// GET /api/v1/accounting/summary
exports.getSummary = async (req, res) => {
  try {
    const filter = resolveTempleFilter(req, req.query.templeId);
    if (filter.templeId && typeof filter.templeId === 'string') {
      filter.templeId = new mongoose.Types.ObjectId(filter.templeId);
    }

    const summary = await aggregateAccountingBalance(filter);
    return res.json({ success: true, data: summary });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Settings
exports.getAccountingSettings = async (req, res) => {
  try {
    const templeId = await resolveTargetTempleId(req, req.query.templeId);
    if (!templeId) {
      return res.status(400).json({ success: false, message: 'No temple associated with account' });
    }
    const temple = await Temple.findById(templeId).select('settings name').lean();
    if (!temple) {
      return res.status(404).json({ success: false, message: 'Temple not found' });
    }
    return res.json({ success: true, data: temple.settings || {} });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

exports.updateAccountingSettings = async (req, res) => {
  try {
    const templeId = await resolveTargetTempleId(req, req.query.templeId || req.body?.templeId);
    if (!templeId) {
      return res.status(400).json({ success: false, message: 'No temple associated with account' });
    }
    const allowedFields = [
      'receiptPrefix',
      'ticketPrefix',
      'currency',
      'taxRate',
      'financialYearStart',
      'autoEmailReports',
      'reportFooter',
      'banks',
      'paymentMethods',
    ];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[`settings.${key}`] = req.body[key];
      }
    }
    const temple = await Temple.findByIdAndUpdate(
      templeId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('settings');
    if (!temple) {
      return res.status(404).json({ success: false, message: 'Temple not found' });
    }
    emitLiveUpdate(req, 'accounting', { type: 'ACCOUNTING_SETTINGS_UPDATED', templeId });
    return res.json({ success: true, data: temple.settings });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};
