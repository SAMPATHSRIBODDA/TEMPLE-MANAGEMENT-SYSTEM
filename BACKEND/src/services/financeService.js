const Payment = require('../models/Payment');
const Ticket = require('../models/Ticket');
const LadduOrder = require('../models/LadduOrder');
const Donation = require('../models/Donation');
const Receipt = require('../models/Receipt');
const Income = require('../models/Income');
const Expense = require('../models/Expense');

const Temple = require('../models/Temple');

/**
 * Resolve optional tenant filter so Super Admin can inspect all temples or a specific temple,
 * while temple-scoped roles strictly inspect their own templeId.
 */
const resolveTempleFilter = (req, explicitTempleId) => {
  const roleName = req?.user?.role?.name;
  if (roleName === 'Super Admin') {
    if (explicitTempleId && explicitTempleId !== 'all') {
      return { templeId: explicitTempleId };
    }
    return {};
  }
  // If an explicit templeId is provided by client/app, strictly enforce it
  if (explicitTempleId && explicitTempleId !== 'all') {
    return { templeId: explicitTempleId };
  }
  // If user is staff assigned to a specific temple, enforce their temple
  if (req?.user?.templeId) {
    return { templeId: req.user.templeId };
  }
  return {};
};

/**
 * Resolve a concrete templeId for write operations (falls back to active Temple if unauthenticated/Super Admin).
 */
const resolveTargetTempleId = async (req, explicitTempleId) => {
  const mongoose = require('mongoose');
  const candidate = explicitTempleId || req?.body?.templeId || req?.query?.templeId || req?.user?.templeId;
  if (candidate && candidate !== 'all' && mongoose.Types.ObjectId.isValid(candidate)) {
    return candidate;
  }
  const roleName = req?.user?.role?.name;
  if (roleName === 'Super Admin' || !req?.user) {
    const defaultTemple = await Temple.findOne({ status: 'active' }).select('_id').lean()
      || await Temple.findOne().select('_id').lean();
    return defaultTemple?._id || null;
  }
  return req?.user?.templeId || null;
};

const toPaise = (amount) => Math.round((Number(amount) || 0) * 100);
const fromPaise = (paise) => Math.round(Number(paise) || 0) / 100;
const sumPaise = (values = []) =>
  fromPaise(values.reduce((acc, v) => acc + toPaise(v), 0));

/**
 * Sum Cash vs Online (UPI / Card / Bank Transfer) net captured payments for any match filter.
 */
const aggregatePaymentsByMethod = async (matchFilter) => {
  const breakdown = await Payment.aggregate([
    { $match: { ...matchFilter, status: 'captured' } },
    {
      $group: {
        _id: '$method',
        totalPaise: { $sum: { $round: [{ $multiply: ['$amount', 100] }, 0] } },
      },
    },
  ]);

  const getMethodVal = (m) => fromPaise(breakdown.find((p) => p._id === m)?.totalPaise || 0);
  const cashCollection = getMethodVal('Cash');
  const upiCollection = getMethodVal('UPI');
  const cardCollection = getMethodVal('Card');
  const bankCollection = getMethodVal('Bank Transfer');
  const onlineCollection = fromPaise(toPaise(upiCollection) + toPaise(cardCollection) + toPaise(bankCollection));

  return {
    cashCollection,
    onlineCollection,
    totalRevenue: fromPaise(toPaise(cashCollection) + toPaise(onlineCollection)),
  };
};

/**
 * Centralized accounting balance calculator (integer paise precision):
 * Reconciles captured system Payments + Manual Income - Refunds - Expenses.
 */
const aggregateAccountingBalance = async (templeFilter) => {
  const [capturedPayments, refundedPayments, manualIncome, manualExpense] = await Promise.all([
    Payment.aggregate([
      { $match: { ...templeFilter, status: 'captured' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Payment.aggregate([
      { $match: { ...templeFilter, status: 'refunded' } },
      { $group: { _id: null, total: { $sum: { $ifNull: ['$refundAmount', '$amount'] } } } },
    ]),
    Income.aggregate([
      { $match: templeFilter },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Expense.aggregate([
      { $match: templeFilter },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  const paymentIncome = fromPaise(toPaise(capturedPayments[0]?.total || 0));
  const totalRefunds = fromPaise(toPaise(refundedPayments[0]?.total || 0));
  const otherIncome = fromPaise(toPaise(manualIncome[0]?.total || 0));
  const totalIncome = fromPaise(toPaise(paymentIncome) + toPaise(otherIncome));
  const totalExpense = fromPaise(toPaise(manualExpense[0]?.total || 0));

  return {
    totalIncome,
    totalExpense,
    totalRefunds,
    netBalance: fromPaise(toPaise(totalIncome) - toPaise(totalExpense)),
    paymentIncome,
    otherIncome,
  };
};

module.exports = {
  toPaise,
  fromPaise,
  sumPaise,
  resolveTempleFilter,
  resolveTargetTempleId,
  aggregatePaymentsByMethod,
  aggregateAccountingBalance,
};
