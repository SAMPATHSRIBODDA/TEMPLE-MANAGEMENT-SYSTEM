const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Ticket = require('../models/Ticket');
const LadduOrder = require('../models/LadduOrder');
const Donation = require('../models/Donation');
const Receipt = require('../models/Receipt');
const Pooja = require('../models/Pooja');
const InventoryProduct = require('../models/InventoryProduct');
const Employee = require('../models/Employee');
const Temple = require('../models/Temple');
const Devotee = require('../models/Devotee');
const Subscription = require('../models/Subscription');
const User = require('../models/User');
const Income = require('../models/Income');
const Expense = require('../models/Expense');
const PoojaBooking = require('../models/PoojaBooking');
const FunctionBooking = require('../models/FunctionBooking');
const { resolveTempleFilter, aggregatePaymentsByMethod, toPaise, fromPaise } = require('../services/financeService');

exports.getDashboardStats = async (req, res) => {
  try {
    const roleName = req.user?.role?.name;
    const isSuperAdmin = roleName === 'Super Admin';
    const explicitTempleId = req.query.templeId;

    if (!isSuperAdmin && !req.user?.templeId) {
      return res.status(403).json({ success: false, message: 'Temple ID required' });
    }

    const baseFilter = resolveTempleFilter(req, explicitTempleId);
    if (baseFilter.templeId && typeof baseFilter.templeId === 'string') {
      baseFilter.templeId = new mongoose.Types.ObjectId(baseFilter.templeId);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 6);
    weekStart.setHours(0, 0, 0, 0);

    // 1. Today's payment totals (reconciled Cash vs Online)
    const todayPayments = await aggregatePaymentsByMethod({
      ...baseFilter,
      createdAt: { $gte: today },
    });
    const { cashCollection, onlineCollection, totalRevenue: todaysRevenue } = todayPayments;

    // 2. Tickets & visitors today
    const [visitorStats, sectionGroups, entryAgg, darshanAgg] = await Promise.all([
      Ticket.aggregate([
        { $match: { ...baseFilter, validForDate: { $gte: today }, status: { $in: ['issued', 'used'] } } },
        {
          $group: {
            _id: null,
            totalAdults: { $sum: '$adultCount' },
            totalChildren: { $sum: '$childCount' },
          },
        },
      ]),
      Ticket.aggregate([
        { $match: { ...baseFilter, validForDate: { $gte: today }, status: { $in: ['issued', 'used'] } } },
        {
          $group: {
            _id: '$sectionName',
            count: { $sum: { $add: ['$adultCount', '$childCount'] } },
            revenue: { $sum: { $multiply: ['$price', { $max: [{ $add: ['$adultCount', '$childCount'] }, 1] }] } },
          },
        },
      ]),
      Ticket.aggregate([
        { $match: { ...baseFilter, validForDate: { $gte: today }, status: { $in: ['issued', 'used'] }, sectionName: 'Entry Tickets' } },
        {
          $group: {
            _id: null,
            count: { $sum: { $add: ['$adultCount', '$childCount'] } },
            revenue: { $sum: { $multiply: ['$price', { $max: [{ $add: ['$adultCount', '$childCount'] }, 1] }] } },
          },
        },
      ]),
      Ticket.aggregate([
        { $match: { ...baseFilter, validForDate: { $gte: today }, status: { $in: ['issued', 'used'] }, sectionName: 'Darshan' } },
        {
          $group: {
            _id: null,
            count: { $sum: { $add: ['$adultCount', '$childCount'] } },
            revenue: { $sum: { $multiply: ['$price', { $max: [{ $add: ['$adultCount', '$childCount'] }, 1] }] } },
          },
        },
      ]),
    ]);

    const todaysVisitors = (visitorStats[0]?.totalAdults || 0) + (visitorStats[0]?.totalChildren || 0);
    const entryTicketCount = entryAgg[0]?.count || 0;
    const entryRevenue = entryAgg[0]?.revenue || 0;
    const darshanTicketCount = darshanAgg[0]?.count || 0;
    const darshanRevenue = darshanAgg[0]?.revenue || 0;

    const dynamicSectionsData = sectionGroups.reduce((acc, curr) => {
      if (curr._id) {
        acc[curr._id] = { count: curr.count, revenue: curr.revenue };
      }
      return acc;
    }, {});

    // 3. Laddu, Donations, Poojas, Inventory & Staff real DB metrics
    const [
      ladduStats,
      donationStats,
      poojaRevenueStats,
      monthlyStats,
      allTimePaymentsStats,
      pendingPoojasCount,
      lowStockCount,
      activeStaffCount,
      hourlyRevenue,
      weeklyRevenue,
      recentReceipts,
    ] = await Promise.all([
      LadduOrder.aggregate([
        { $match: { ...baseFilter, createdAt: { $gte: today }, status: 'collected' } },
        { $group: { _id: null, totalLaddus: { $sum: '$quantity' }, ladduRevenue: { $sum: '$totalPrice' } } },
      ]),
      Donation.aggregate([
        { $match: { ...baseFilter, createdAt: { $gte: today } } },
        { $group: { _id: null, totalDonations: { $sum: '$amount' }, donationCount: { $sum: 1 } } },
      ]),
      Receipt.aggregate([
        { $match: { ...baseFilter, createdAt: { $gte: today }, status: 'valid', 'items.itemType': 'Pooja' } },
        { $unwind: '$items' },
        { $match: { 'items.itemType': 'Pooja' } },
        { $group: { _id: null, total: { $sum: { $multiply: [{ $ifNull: ['$items.price', 0] }, { $ifNull: ['$items.quantity', 1] }] } } } },
      ]),
      Payment.aggregate([
        { $match: { ...baseFilter, status: 'captured', createdAt: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: { ...baseFilter, status: 'captured' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Receipt.countDocuments({
        ...baseFilter,
        createdAt: { $gte: today },
        status: 'valid',
        'items.itemType': 'Pooja',
      }),
      InventoryProduct.countDocuments({
        ...baseFilter,
        $expr: { $lte: ['$currentStock', '$reorderLevel'] },
      }),
      Employee.countDocuments({ ...baseFilter, status: 'active' }),
      Payment.aggregate([
        { $match: { ...baseFilter, status: 'captured', createdAt: { $gte: today } } },
        { $group: { _id: { $hour: '$createdAt' }, amount: { $sum: '$amount' } } },
        { $sort: { _id: 1 } },
      ]),
      Payment.aggregate([
        { $match: { ...baseFilter, status: 'captured', createdAt: { $gte: weekStart } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, amount: { $sum: '$amount' } } },
        { $sort: { _id: 1 } },
      ]),
      Receipt.find(baseFilter)
        .populate('templeId', 'name')
        .sort({ createdAt: -1 })
        .limit(10)
        .select('receiptNumber totalAmount paymentMethod items status createdAt templeId'),
    ]);

    const laddusSold = ladduStats[0]?.totalLaddus || 0;
    const ladduRevenue = ladduStats[0]?.ladduRevenue || 0;
    const donationRevenue = donationStats[0]?.totalDonations || 0;
    const poojaRevenue = poojaRevenueStats[0]?.total || 0;
    const donationCount = donationStats[0]?.donationCount || 0;
    const monthlyRevenue = monthlyStats[0]?.total || 0;
    const allTimeRevenue = allTimePaymentsStats[0]?.total || 0;

    const hourlyData = hourlyRevenue.map((r) => {
      const h = r._id;
      const label = h < 12 ? `${h || 12}:00 AM` : `${h === 12 ? 12 : h - 12}:00 PM`;
      return { time: label, amount: r.amount };
    });

    // Platform-wide Super Admin aggregates from live DB
    const [
      totalTemples,
      activeTemples,
      inactiveTemples,
      totalDevotees,
      totalTicketSales,
      activeSubscriptions,
      trialSubscriptions,
      expiredSubscriptions,
      pendingPayments,
      allPoojaCount,
      allDonationsAgg,
    ] = await Promise.all([
      Temple.countDocuments(),
      Temple.countDocuments({ status: 'active' }),
      Temple.countDocuments({ status: 'inactive' }),
      Devotee.countDocuments(baseFilter),
      Ticket.countDocuments(baseFilter),
      Subscription.countDocuments({ status: 'Active' }),
      Subscription.countDocuments({ status: 'Trial' }),
      Subscription.countDocuments({ status: 'Expired' }),
      Subscription.countDocuments({ paymentStatus: { $in: ['Pending', 'Overdue'] } }),
      Pooja.countDocuments(baseFilter),
      Donation.aggregate([{ $match: baseFilter }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    ]);

    const recentActivities = recentReceipts.map((r) => ({
      id: r._id,
      receiptNumber: r.receiptNumber,
      temple: r.templeId?.name || 'Temple',
      type: r.items?.[0]?.categoryName || r.items?.[0]?.itemType || 'Transaction',
      amount: r.totalAmount || 0,
      status: r.status === 'valid' ? 'Completed' : 'Cancelled',
      createdAt: r.createdAt,
    }));

    const subscriptionData = [
      { name: 'Active', value: activeSubscriptions, fill: '#652D27' },
      { name: 'Expired', value: expiredSubscriptions, fill: '#49332C' },
      { name: 'Trial', value: trialSubscriptions, fill: '#C69A45' },
    ];

    const appUserCount = await User.countDocuments({ status: 'active' });

    return res.status(200).json({
      success: true,
      data: {
        todaysRevenue,
        todaysVisitors,
        laddusSold,
        ladduRevenue,
        entryTicketCount,
        darshanTicketCount,
        entryRevenue,
        darshanRevenue,
        donationRevenue,
        donationCount,
        pendingPoojas: pendingPoojasCount,
        lowStockCount,
        activeStaffCount,
        monthlyRevenue,
        cashCollection,
        onlineCollection,
        totalCollection: todaysRevenue,
        hourlyData,
        weeklyRevenue,
        recentReceipts,
        dynamicSectionsData,
        moduleRevenueData: [
          { name: 'Darshan', value: darshanRevenue, color: '#652D27' },
          { name: 'Laddu', value: ladduRevenue, color: '#C69A45' },
          { name: 'Entry Tickets', value: entryRevenue, color: '#49332C' },
          { name: 'Donations', value: donationRevenue, color: '#EDE2CF' },
          { name: 'Poojas', value: poojaRevenue, color: '#8A4F3E' },
        ],
        collectionData: [
          { name: 'Cash', value: cashCollection, color: '#652D27' },
          { name: 'Online/UPI', value: onlineCollection, color: '#C69A45' },
        ],
        // Super Admin real DB summary fields
        totalTemples,
        activeTemples,
        inactiveTemples,
        totalDevotees,
        totalMobileAppUsers: appUserCount,
        totalTicketSales,
        totalDonations: allDonationsAgg[0]?.total || 0,
        totalPoojas: allPoojaCount,
        totalRevenue: allTimeRevenue,
        activeSubscriptions,
        expiredSubscriptions,
        pendingPayments,
        subscriptionData,
        recentActivities,
      },
    });
  } catch (error) {
    console.error('getDashboardStats error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get comprehensive revenue dashboard (Super Admin) — 100% DB-driven
// @route   GET /api/v1/dashboard/revenue
// @access  Private (Super Admin)
exports.getRevenueDashboard = async (req, res) => {
  try {
    const monthsBack = req.query.months === '12' ? 12 : 6;
    const periodStart = new Date();
    periodStart.setMonth(periodStart.getMonth() - (monthsBack - 1));
    periodStart.setDate(1);
    periodStart.setHours(0, 0, 0, 0);

    const [subscriptions, payments, temples, incomes] = await Promise.all([
      Subscription.find()
        .populate('templeId', 'name')
        .populate('planId', 'name'),
      Payment.aggregate([
        { $match: { status: 'captured' } },
        {
          $group: {
            _id: '$templeId',
            total: { $sum: '$amount' },
          },
        },
      ]),
      Temple.find().select('name _id'),
      Income.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
    ]);

    const paidSubscriptions = subscriptions.filter((s) => s.paymentStatus === 'Paid');
    const subTotal = paidSubscriptions.reduce((sum, s) => sum + (s.amount || 0), 0);
    const totalPayments = payments.reduce((sum, p) => sum + (p.total || 0), 0);
    const otherIncomeTotal = incomes[0]?.total || 0;
    const totalRevenue = fromPaise(toPaise(subTotal) + toPaise(totalPayments) + toPaise(otherIncomeTotal));

    const mrr = fromPaise(
      subscriptions
        .filter((s) => s.status === 'Active' && s.billingCycle === 'Monthly')
        .reduce((sum, s) => sum + toPaise(s.amount || 0), 0)
    );

    const setupFees = fromPaise(toPaise(otherIncomeTotal));

    const pending = fromPaise(
      subscriptions
        .filter((s) => ['Pending', 'Overdue'].includes(s.paymentStatus))
        .reduce((sum, s) => sum + toPaise(s.amount || 0), 0)
    );

    const [monthlySubs, monthlyPayments, monthlyIncomes] = await Promise.all([
      Subscription.aggregate([
        { $match: { paymentStatus: 'Paid', createdAt: { $gte: periodStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            amount: { $sum: '$amount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Payment.aggregate([
        { $match: { status: 'captured', createdAt: { $gte: periodStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            amount: { $sum: '$amount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Income.aggregate([
        { $match: { createdAt: { $gte: periodStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            amount: { $sum: '$amount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const chartData = Array.from({ length: monthsBack }).map((_, i) => {
      const d = new Date(periodStart.getFullYear(), periodStart.getMonth() + i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const subEntry = monthlySubs.find((m) => m._id === ym);
      const payEntry = monthlyPayments.find((m) => m._id === ym);
      const incEntry = monthlyIncomes.find((m) => m._id === ym);
      const collections = fromPaise(toPaise(subEntry?.amount || 0) + toPaise(payEntry?.amount || 0));
      return {
        month: d.toLocaleString('default', { month: 'short', year: '2-digit' }),
        subscriptions: collections,
        collections,
        setup: incEntry?.amount || 0,
      };
    });

    const paymentMap = new Map(payments.map((p) => [String(p._id), p.total]));
    const revenueByTemple = temples
      .map((t) => {
        const templeSubs = paidSubscriptions
          .filter((s) => String(s.templeId?._id || s.templeId) === String(t._id))
          .reduce((sum, s) => sum + (s.amount || 0), 0);
        const templeCollections = paymentMap.get(String(t._id)) || 0;
        return {
          id: t._id,
          name: t.name,
          revenue: fromPaise(toPaise(templeSubs) + toPaise(templeCollections)),
        };
      })
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    const planBuckets = {};
    subscriptions.forEach((s) => {
      const planName = s.planId?.name || 'Custom';
      planBuckets[planName] = (planBuckets[planName] || 0) + (s.amount || 0);
    });
    const planTotal = Object.values(planBuckets).reduce((acc, v) => acc + v, 0);
    const colors = ['#652D27', '#C69A45', '#49332C', '#EDE2CF'];
    const revenueByPlan = Object.entries(planBuckets)
      .map(([name, amount], idx) => ({
        name,
        amount,
        value: planTotal > 0 ? Math.round((amount / planTotal) * 100) : 0,
        color: colors[idx % colors.length],
      }))
      .sort((a, b) => b.value - a.value);

    const recentTransactions = subscriptions
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 15)
      .map((s) => ({
        id: s._id,
        temple: s.templeId?.name || 'Temple',
        templeName: s.templeId?.name || 'Temple',
        type: `${s.planId?.name || 'Subscription'} (${s.billingCycle})`,
        date: s.createdAt,
        amount: s.amount || 0,
        status: s.paymentStatus,
      }));

    return res.status(200).json({
      success: true,
      data: {
        totalRevenue,
        mrr,
        setupFees,
        pending,
        chartData,
        revenueByTemple,
        revenueByPlan,
        recentTransactions,
      },
    });
  } catch (error) {
    console.error('Revenue Dashboard Error:', error);
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// GET /api/v1/dashboard/financial-analytics
// Comprehensive multi-category breakdown with period filters & strict expense approval logic
exports.getFinancialAnalytics = async (req, res) => {
  try {
    const templeFilter = resolveTempleFilter(req, req.query.templeId);
    if (templeFilter.templeId && typeof templeFilter.templeId === 'string') {
      templeFilter.templeId = new mongoose.Types.ObjectId(templeFilter.templeId);
    }

    const { period = 'today', fromDate, toDate } = req.query;

    const now = new Date();
    let startDate;
    let endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (period === 'today') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    } else if (period === 'yesterday') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);
    } else if (period === 'week') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    } else if (period === 'custom' && fromDate) {
      startDate = new Date(fromDate);
      if (toDate) endDate = new Date(`${toDate}T23:59:59.999Z`);
    } else {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    }

    const dateFilter = { createdAt: { $gte: startDate, $lte: endDate } };
    const dateRangeMatch = { ...templeFilter, ...dateFilter };

    // 1. Tickets Aggregation by Section
    const ticketsAggr = await Ticket.aggregate([
      { $match: { ...templeFilter, createdAt: { $gte: startDate, $lte: endDate }, status: { $in: ['issued', 'used', 'expired'] } } },
      {
        $group: {
          _id: { $ifNull: ['$sectionName', 'General Darshan'] },
          headcount: { $sum: { $add: [{ $ifNull: ['$adultCount', 1] }, { $ifNull: ['$childCount', 0] }] } },
          totalRevenue: { $sum: { $multiply: ['$price', { $max: [{ $add: [{ $ifNull: ['$adultCount', 1] }, { $ifNull: ['$childCount', 0] }] }, 1] }] } },
          cashRevenue: {
            $sum: {
              $cond: [
                { $eq: ['$paymentMethod', 'Cash'] },
                { $multiply: ['$price', { $max: [{ $add: [{ $ifNull: ['$adultCount', 1] }, { $ifNull: ['$childCount', 0] }] }, 1] }] },
                0
              ]
            }
          },
          onlineRevenue: {
            $sum: {
              $cond: [
                { $ne: ['$paymentMethod', 'Cash'] },
                { $multiply: ['$price', { $max: [{ $add: [{ $ifNull: ['$adultCount', 1] }, { $ifNull: ['$childCount', 0] }] }, 1] }] },
                0
              ]
            }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { totalRevenue: -1 } }
    ]);

    // 2. Individual Poojas Breakdown
    const poojasAggr = await PoojaBooking.aggregate([
      { $match: { ...templeFilter, createdAt: { $gte: startDate, $lte: endDate }, paymentStatus: 'completed' } },
      {
        $group: {
          _id: { poojaId: '$poojaId', poojaName: '$poojaName', deityName: '$deityName' },
          bookingCount: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          cashAmount: { $sum: { $cond: [{ $eq: ['$paymentMode', 'Cash'] }, '$amount', 0] } },
          onlineAmount: { $sum: { $cond: [{ $ne: ['$paymentMode', 'Cash'] }, '$amount', 0] } }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    // 3. Function Bookings Breakdown
    const functionsAggr = await FunctionBooking.aggregate([
      { $match: { ...templeFilter, createdAt: { $gte: startDate, $lte: endDate } } },
      {
        $group: {
          _id: '$venueName',
          totalBookings: { $sum: 1 },
          totalContractValue: { $sum: '$totalAmount' },
          advanceCollected: { $sum: '$advancePaid' },
          balanceCollected: { $sum: { $ifNull: ['$balancePayment.amount', 0] } },
          totalRealized: { $sum: { $add: ['$advancePaid', { $ifNull: ['$balancePayment.amount', 0] }] } }
        }
      },
      { $sort: { totalRealized: -1 } }
    ]);

    // 4. Donations by Category
    const donationsAggr = await Donation.aggregate([
      { $match: { ...templeFilter, createdAt: { $gte: startDate, $lte: endDate }, paymentStatus: 'completed' } },
      {
        $group: {
          _id: { $ifNull: ['$category', 'General Fund'] },
          donorCount: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          cashAmount: { $sum: { $cond: [{ $eq: ['$paymentMode', 'Cash'] }, '$amount', 0] } },
          onlineAmount: { $sum: { $cond: [{ $ne: ['$paymentMode', 'Cash'] }, '$amount', 0] } }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    // 5. Prasadam / Laddu Orders
    const laddusAggr = await LadduOrder.aggregate([
      { $match: { ...templeFilter, createdAt: { $gte: startDate, $lte: endDate }, paymentStatus: 'completed' } },
      {
        $group: {
          _id: null,
          totalQty: { $sum: '$quantity' },
          totalAmount: { $sum: '$totalPrice' },
          cashAmount: { $sum: { $cond: [{ $eq: ['$paymentMethod', 'Cash'] }, '$totalPrice', 0] } },
          onlineAmount: { $sum: { $cond: [{ $ne: ['$paymentMethod', 'Cash'] }, '$totalPrice', 0] } }
        }
      }
    ]);

    // 6. Expenses Breakdown (Approved vs Pending Approval vs Rejected)
    const expensesAggr = await Expense.aggregate([
      { $match: { ...templeFilter, date: { $gte: startDate, $lte: endDate } } },
      {
        $group: {
          _id: '$status',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    let pendingExpenses = 0;
    let pendingExpensesCount = 0;
    let approvedExpenses = 0;
    let approvedExpensesCount = 0;
    let rejectedExpenses = 0;
    let rejectedExpensesCount = 0;

    expensesAggr.forEach(item => {
      if (item._id === 'pending_approval') {
        pendingExpenses = item.totalAmount;
        pendingExpensesCount = item.count;
      } else if (item._id === 'approved') {
        approvedExpenses = item.totalAmount;
        approvedExpensesCount = item.count;
      } else if (item._id === 'rejected') {
        rejectedExpenses = item.totalAmount;
        rejectedExpensesCount = item.count;
      }
    });

    // 7. Receipts Audit by Terminal / Counter
    const countersAggr = await Receipt.aggregate([
      { $match: { ...templeFilter, createdAt: { $gte: startDate, $lte: endDate }, status: 'completed' } },
      {
        $group: {
          _id: { $ifNull: ['$counterName', 'Counter 1 - Main Entry'] },
          receiptsCount: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          cashAmount: { $sum: { $cond: [{ $eq: ['$paymentMethod', 'Cash'] }, '$totalAmount', 0] } },
          onlineAmount: { $sum: { $cond: [{ $ne: ['$paymentMethod', 'Cash'] }, '$totalAmount', 0] } }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    // Grand Totals Calculation
    const totalTicketRev = ticketsAggr.reduce((sum, item) => sum + item.totalRevenue, 0);
    const totalPoojaRev = poojasAggr.reduce((sum, item) => sum + item.totalAmount, 0);
    const totalFunctionRev = functionsAggr.reduce((sum, item) => sum + item.totalRealized, 0);
    const totalDonationRev = donationsAggr.reduce((sum, item) => sum + item.totalAmount, 0);
    const totalLadduRev = laddusAggr[0]?.totalAmount || 0;

    const grossRevenue = totalTicketRev + totalPoojaRev + totalFunctionRev + totalDonationRev + totalLadduRev;
    const netOperatingIncome = grossRevenue - approvedExpenses;

    const totalCash = 
      ticketsAggr.reduce((sum, item) => sum + item.cashRevenue, 0) +
      poojasAggr.reduce((sum, item) => sum + item.cashAmount, 0) +
      donationsAggr.reduce((sum, item) => sum + item.cashAmount, 0) +
      (laddusAggr[0]?.cashAmount || 0);

    const totalOnline = grossRevenue - totalCash;

    return res.status(200).json({
      success: true,
      data: {
        period,
        startDate,
        endDate,
        kpis: {
          grossRevenue,
          approvedExpenses,
          pendingExpenses,
          pendingExpensesCount,
          netOperatingIncome,
          totalCash,
          totalOnline,
          totalTicketRev,
          totalPoojaRev,
          totalFunctionRev,
          totalDonationRev,
          totalLadduRev
        },
        sections: {
          tickets: ticketsAggr.map(t => ({
            sectionName: t._id,
            headcount: t.headcount,
            totalRevenue: t.totalRevenue,
            cashRevenue: t.cashRevenue,
            onlineRevenue: t.onlineRevenue,
            ticketCount: t.count
          })),
          poojas: poojasAggr.map(p => ({
            poojaId: p._id.poojaId,
            poojaName: p._id.poojaName,
            deityName: p._id.deityName || '',
            bookingCount: p.bookingCount,
            totalAmount: p.totalAmount,
            cashAmount: p.cashAmount,
            onlineAmount: p.onlineAmount
          })),
          functions: functionsAggr.map(f => ({
            venueName: f._id,
            totalBookings: f.totalBookings,
            totalContractValue: f.totalContractValue,
            advanceCollected: f.advanceCollected,
            balanceCollected: f.balanceCollected,
            totalRealized: f.totalRealized
          })),
          donations: donationsAggr.map(d => ({
            category: d._id,
            donorCount: d.donorCount,
            totalAmount: d.totalAmount,
            cashAmount: d.cashAmount,
            onlineAmount: d.onlineAmount
          })),
          laddus: {
            totalQuantity: laddusAggr[0]?.totalQty || 0,
            totalAmount: totalLadduRev,
            cashAmount: laddusAggr[0]?.cashAmount || 0,
            onlineAmount: laddusAggr[0]?.onlineAmount || 0
          }
        },
        expenses: {
          pendingAmount: pendingExpenses,
          pendingCount: pendingExpensesCount,
          approvedAmount: approvedExpenses,
          approvedCount: approvedExpensesCount,
          rejectedAmount: rejectedExpenses,
          rejectedCount: rejectedExpensesCount,
          netDeducted: approvedExpenses
        },
        counters: countersAggr.map(c => ({
          counterName: c._id,
          receiptsCount: c.receiptsCount,
          totalAmount: c.totalAmount,
          cashAmount: c.cashAmount,
          onlineAmount: c.onlineAmount
        }))
      }
    });
  } catch (error) {
    console.error('Financial Analytics Error:', error);
    return res.status(500).json({ success: false, message: 'Server Error in financial analytics', error: error.message });
  }
};
