const mongoose = require('mongoose');
const Receipt = require('../models/Receipt');
const Payment = require('../models/Payment');
const Ticket = require('../models/Ticket');
const LadduOrder = require('../models/LadduOrder');
const Donation = require('../models/Donation');
const PoojaBooking = require('../models/PoojaBooking');
const FunctionBooking = require('../models/FunctionBooking');
const User = require('../models/User');
const TicketCategory = require('../models/TicketCategory');
const { PaymentError, isStaffRequest, confirmOrderPayment, sendPaymentError } = require('../utils/razorpayGateway');

const COUNTER_ROLES = ['counter staff', 'counter', 'staff', 'admin', 'accountant'];

/**
 * For a devotee paying online, price every item from its ticket category on the server
 * (never from the app) and confirm the Razorpay order was paid for that total.
 * Returns { items, totalAmount, verifiedPayment } to use instead of the request values.
 */
const verifyDevoteeOnlineCheckout = async (req) => {
  const { items, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    throw new PaymentError('No items to book.');
  }

  const pricedItems = [];
  let totalAmount = 0;
  for (const item of items) {
    const category = item?.categoryId && mongoose.isValidObjectId(item.categoryId)
      ? await TicketCategory.findById(item.categoryId).lean()
      : null;
    if (item?.type !== 'Ticket' || !category || category.isActive === false) {
      throw new PaymentError('Online payment is only available for listed ticket types.');
    }
    const quantity = Math.min(Math.max(parseInt(item.quantity, 10) || 1, 1), 50);
    pricedItems.push({
      ...item,
      name: category.name,
      description: category.name,
      sectionName: category.sectionName,
      price: category.price,
      quantity,
    });
    totalAmount += category.price * quantity;
  }

  const verifiedPayment = await confirmOrderPayment({
    orderId: razorpayOrderId,
    expectedAmount: totalAmount,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
  });

  return { items: pricedItems, totalAmount, verifiedPayment };
};

// Helper to broadcast real-time update to all connected clients
const broadcastUpdate = (req) => {
  const io = req.app.get('socketio');
  if (io) io.emit('DASHBOARD_UPDATE', { timestamp: Date.now() });
};

// POST /api/v1/transactions  — Counter staff creates a sale
exports.createTransaction = async (req, res) => {
  let { items, paymentMethod, totalAmount } = req.body;
  const userRoleName = (req.user?.role?.name || req.user?.role || '').toLowerCase();
  const isStaff = isStaffRequest(req) || COUNTER_ROLES.includes(userRoleName);

  // Devotees may only self-issue tickets online against a verified Razorpay payment.
  let verifiedPayment = null;
  if (!isStaff && paymentMethod !== 'Cash') {
    try {
      ({ items, totalAmount, verifiedPayment } = await verifyDevoteeOnlineCheckout(req));
      paymentMethod = 'Razorpay';
    } catch (err) {
      return sendPaymentError(res, err);
    }
  }

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const templeId = req.user.templeId;

    const receipt = new Receipt({
      templeId,
      receiptNumber: `RCT-${Date.now()}`,
      issuedBy: req.user._id,
      totalAmount,
      paymentMethod,
      items: []
    });

    for (const item of items) {
      if (item.type === 'Ticket') {
        const qty = item.quantity || 1;
        const isCounter = isStaff;
        const isPendingCash = paymentMethod === 'Cash' && !isCounter;

        const ticket = new Ticket({
          templeId,
          ticketNumber: `TKT-${Date.now()}-${Math.random().toString(36).substr(2,4)}`,
          ticketType: item.name || 'General Ticket',
          sectionName: item.sectionName || (item.name?.includes('Darshan') ? 'Darshan' : 'Entry Tickets'),
          price: item.price,
          adultCount: qty, // Single QR for all persons
          validForDate: item.date ? new Date(item.date) : new Date(),
          qrCode: `QR-${Math.random().toString(36).substr(2,9)}`,
          issuedTo: req.user?._id,
          issuedBy: isCounter ? req.user._id : undefined,
          status: isPendingCash ? 'pending_cash' : 'issued'
        });
        await ticket.save({ session });
        receipt.items.push({ itemType: 'Ticket', referenceId: ticket._id, price: item.price, quantity: qty, categoryName: ticket.sectionName, description: ticket.ticketType });
      } else if (item.type === 'Laddu') {
        const ladduProductId = new mongoose.Types.ObjectId();
        const laddu = new LadduOrder({
          templeId,
          productId: ladduProductId,
          quantity: item.quantity,
          totalPrice: item.price * item.quantity,
          orderType: 'Counter',
          status: 'collected',
          issuedBy: req.user._id
        });
        await laddu.save({ session });
        receipt.items.push({ itemType: 'LadduOrder', referenceId: laddu._id, price: item.price, quantity: item.quantity, categoryName: 'Laddu Sales', description: 'Laddu Prasad' });
      } else if (item.type === 'Donation') {
        const donation = new Donation({
          templeId,
          donorName: 'Anonymous',
          amount: item.price,
          donationCategory: item.name || 'General Donation',
          paymentMethod
        });
        await donation.save({ session });
        receipt.items.push({ itemType: 'Donation', referenceId: donation._id, price: item.price, quantity: 1, categoryName: 'Donations', description: donation.donationCategory });
      }
    }

    await receipt.save({ session });

    // Link transaction to current active Shift & update session revenue counters
    const Shift = require('../models/Shift');
    const activeShift = await Shift.findOne({ userId: req.user._id, status: 'Open' }).session(session);
    if (activeShift) {
      if (paymentMethod === 'Cash') {
        activeShift.systemCashSales = (activeShift.systemCashSales || 0) + Number(totalAmount || 0);
      } else {
        activeShift.systemOnlineSales = (activeShift.systemOnlineSales || 0) + Number(totalAmount || 0);
      }
      const breakdown = activeShift.categoryBreakdown || {};
      for (const item of items) {
        const cat = item.sectionName || item.categoryName || item.type || 'General Tickets';
        if (!breakdown[cat]) breakdown[cat] = { cash: 0, online: 0, count: 0 };
        breakdown[cat].count = (breakdown[cat].count || 0) + (Number(item.quantity) || 1);
        const itemTotal = (Number(item.price) || 0) * (Number(item.quantity) || 1);
        if (paymentMethod === 'Cash') {
          breakdown[cat].cash = (breakdown[cat].cash || 0) + itemTotal;
        } else {
          breakdown[cat].online = (breakdown[cat].online || 0) + itemTotal;
        }
      }
      activeShift.categoryBreakdown = breakdown;
      activeShift.markModified('categoryBreakdown');
      await activeShift.save({ session });
    }

    const isPendingCash = paymentMethod === 'Cash' && !isStaff;

    const payment = new Payment({
      templeId,
      receiptId: receipt._id,
      userId: req.user?._id,
      amount: totalAmount,
      method: paymentMethod,
      status: isPendingCash ? 'created' : 'captured',
      razorpayOrderId: verifiedPayment?.orderId,
      razorpayPaymentId: verifiedPayment?.paymentId,
    });
    await payment.save({ session });

    await session.commitTransaction();
    session.endSession();

    // Broadcast to all dashboards via socket
    broadcastUpdate(req);

    res.status(201).json({ success: true, data: receipt });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    res.status(500).json({ success: false, error: error.message });
  }
};

// GET /api/v1/transactions  — paginated transaction list
exports.getTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 20, section, startDate, endDate, date, counterId } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const matchStage = { templeId: req.user.templeId };

    // STRICT COUNTER ROLE ISOLATION:
    // Once a counter shift is closed, counter staff cannot see historical tickets.
    // They can only see transactions issued during their currently OPEN active shift.
    const userRole = (req.user?.role?.name || req.user?.role || '').toLowerCase();
    const isCounterRole = ['counter', 'counter staff', 'staff'].includes(userRole);

    if (isCounterRole) {
      const Shift = require('../models/Shift');
      const activeShift = await Shift.findOne({ userId: req.user._id, status: 'Open' });
      if (!activeShift) {
        return res.json({
          success: true,
          data: [],
          total: 0,
          isShiftClosed: true,
          message: 'Counter shift is closed. Historical receipts are sealed and accessible only to Temple Admin & Accountant.',
          sectionTotals: { cash: 0, online: 0, total: 0, ticketCount: 0 },
        });
      }
      // Counter only sees tickets from their active open shift
      matchStage.createdAt = { $gte: activeShift.startTime };
      matchStage.issuedBy = req.user._id;
    }
    
    // Dynamic Section filtering
    if (section && section !== 'All') {
      if (section === 'Laddu Sales') matchStage['items.categoryName'] = 'Laddu Sales';
      else if (section === 'Poojas') matchStage['items.itemType'] = 'Pooja'; // Or use categoryName if we saved it
      else if (section === 'Donations') matchStage['items.itemType'] = 'Donation';
      else matchStage['items.categoryName'] = section;
    }
    
    // Counter filtering
    if (counterId && counterId !== 'All') {
      const mongoose = require('mongoose');
      matchStage.issuedBy = new mongoose.Types.ObjectId(counterId);
    }

    // Date Filtering
    if (startDate && endDate) {
      matchStage.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
    } else if (date) {
      const d = new Date(date);
      const next = new Date(date);
      next.setDate(next.getDate() + 1);
      matchStage.createdAt = { $gte: d, $lt: next };
    }

    let query = Receipt.find(matchStage)
      .populate('issuedBy', 'firstName lastName role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const [receipts, total] = await Promise.all([
      query,
      Receipt.countDocuments(matchStage)
    ]);
    
    // Calculate Section Totals
    const cashTotalAggr = await Receipt.aggregate([
      { $match: { ...matchStage, paymentMethod: 'Cash' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);
    const onlineTotalAggr = await Receipt.aggregate([
      { $match: { ...matchStage, paymentMethod: { $in: ['UPI', 'Card', 'Bank Transfer'] } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    const sectionTotals = {
      cash: cashTotalAggr[0]?.total || 0,
      online: onlineTotalAggr[0]?.total || 0,
      total: (cashTotalAggr[0]?.total || 0) + (onlineTotalAggr[0]?.total || 0)
    };

    res.json({ success: true, data: receipts, total, sectionTotals, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// GET /api/v1/transactions/summary  — today's summary for closing dashboard
exports.getTransactionSummary = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const templeId = req.user.templeId;

    const [cashTotal, onlineTotal, donationTotal, ticketCount, ladduTotal] = await Promise.all([
      Payment.aggregate([
        { $match: { templeId, status: 'captured', method: 'Cash', createdAt: { $gte: today } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Payment.aggregate([
        { $match: { templeId, status: 'captured', method: { $in: ['UPI', 'Card'] }, createdAt: { $gte: today } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Donation.aggregate([
        { $match: { templeId, createdAt: { $gte: today } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Ticket.countDocuments({ templeId, validForDate: { $gte: today }, status: { $in: ['issued', 'used'] } }),
      LadduOrder.aggregate([
        { $match: { templeId, createdAt: { $gte: today }, status: 'collected' } },
        { $group: { _id: null, qty: { $sum: '$quantity' }, rev: { $sum: '$totalPrice' } } }
      ])
    ]);

    const cash = cashTotal[0]?.total || 0;
    const online = onlineTotal[0]?.total || 0;

    res.json({
      success: true,
      data: {
        cashCollection: cash,
        onlineCollection: online,
        totalRevenue: cash + online,
        donationTotal: donationTotal[0]?.total || 0,
        ticketCount,
        ladduQuantity: ladduTotal[0]?.qty || 0,
        ladduRevenue: ladduTotal[0]?.rev || 0,
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// GET /api/v1/transactions/reports?period=daily|monthly|yearly
exports.getReport = async (req, res) => {
  try {
    const { period = 'daily' } = req.query;

    let startDate = new Date();
    let groupFormat = '%Y-%m-%d';

    if (period === 'monthly') {
      startDate = new Date(startDate.getFullYear(), startDate.getMonth() - 11, 1);
      groupFormat = '%Y-%m';
    } else if (period === 'yearly') {
      startDate = new Date(startDate.getFullYear() - 4, 0, 1);
      groupFormat = '%Y';
    } else {
      // daily — last 30 days
      startDate.setDate(startDate.getDate() - 29);
      startDate.setHours(0, 0, 0, 0);
    }

    const revenueByPeriod = await Payment.aggregate([
      { $match: { status: 'captured', createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: groupFormat, date: '$createdAt' } },
          cash: { $sum: { $cond: [{ $eq: ['$method', 'Cash'] }, '$amount', 0] } },
          online: { $sum: { $cond: [{ $ne: ['$method', 'Cash'] }, '$amount', 0] } },
          total: { $sum: '$amount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({ success: true, data: revenueByPeriod });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// GET /api/v1/transactions/tickets — fetch tickets for wallet
exports.getTickets = async (req, res) => {
  try {
    const isDevotee = (req.user?.role?.name || req.user?.role || '').toLowerCase() === 'devotee';
    const filter = isDevotee && req.user?._id ? { issuedTo: req.user._id } : {};
    const tickets = await Ticket.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    const mapped = tickets.map((t) => {
      const isPendingCash = t.status === 'pending_cash';
      return {
        ...t,
        isPendingCash,
        qrCode: isPendingCash ? null : t.qrCode,
      };
    });
    res.json({ success: true, data: mapped });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// POST /api/v1/transactions/tickets/:id/confirm-cash — Confirm cash payment at counter
exports.confirmCashTicketPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }
    if (ticket.status !== 'pending_cash') {
      return res.status(400).json({ success: false, message: 'Ticket is already confirmed or processed' });
    }

    ticket.status = 'issued';
    ticket.issuedBy = req.user?._id || ticket.issuedBy;
    await ticket.save();

    await Payment.updateMany(
      { referenceId: ticket._id, method: 'Cash' },
      { $set: { status: 'captured' } }
    );

    return res.json({
      success: true,
      message: 'Cash payment confirmed and ticket issued successfully',
      data: ticket,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/v1/transactions/online-bookings — fetch unified online bookings by category
exports.getOnlineBookings = async (req, res) => {
  try {
    const { page = 1, limit = 20, category } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // For now, to allow testing and demonstrate the UI, we will fetch the underlying items 
    // across the system depending on category, mimicking "Online" source.
    let data = [];
    let total = 0;
    
    if (category === 'Laddu Sales') {
      const query = LadduOrder.find({ templeId: req.user.templeId }).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));
      const [orders, count] = await Promise.all([query, LadduOrder.countDocuments({ templeId: req.user.templeId })]);
      data = orders.map(o => ({
        id: o._id,
        transactionId: o.productId, // using productId as proxy
        time: o.createdAt,
        name: 'Devotee',
        itemBooked: 'Laddu Prasad',
        quantity: o.quantity,
        status: o.status
      }));
      total = count;
    } 
    else if (category === 'Poojas') {
      const match = { templeId: req.user.templeId, 'items.itemType': 'Pooja' };
      const query = Receipt.find(match).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));
      const [receipts, count] = await Promise.all([query, Receipt.countDocuments(match)]);
      
      receipts.forEach(r => {
        r.items.filter(i => i.itemType === 'Pooja').forEach(i => {
          data.push({
            id: r._id + '_' + i._id,
            transactionId: r.receiptNumber,
            time: r.createdAt,
            name: r.issuedToName || 'Devotee',
            itemBooked: i.description || 'Pooja Booking',
            quantity: i.quantity,
            status: r.status === 'valid' ? 'Used' : 'Not Used' // Mocking usage status for pooja
          });
        });
      });
      total = count;
    }
    else {
      // Entry Tickets & Darshan
      const sectionMatch = category || 'Entry Tickets';
      const match = { templeId: req.user.templeId, sectionName: sectionMatch };
      const query = Ticket.find(match).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));
      const [tickets, count] = await Promise.all([query, Ticket.countDocuments(match)]);
      data = tickets.map(t => ({
        id: t._id,
        transactionId: t.ticketNumber,
        time: t.createdAt,
        name: 'Devotee',
        itemBooked: t.ticketType,
        quantity: t.adultCount + t.childCount,
        status: t.status
      }));
      total = count;
    }

    res.json({ success: true, data, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// GET /api/v1/transactions/app-transactions — fetch detailed online app payments
exports.getAppTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 20, startDate, endDate, section } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Identify app transactions by filtering online payments that have a userId attached (Mobile App auth)
    // or filtering out counter sales (where userId is often not present on Payment but exists on offline flows).
    // For TMS, we'll assume App transactions are online (method in UPI/Card) and have userId.
    const matchStage = { 
      templeId: req.user.templeId,
      method: { $in: ['UPI', 'Card', 'Bank Transfer'] },
      userId: { $exists: true }
    };
    
    if (startDate && endDate) {
      matchStage.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    
    if (section && section !== 'All') {
      matchStage.referenceModel = section; // Assuming referenceModel maps to section (e.g. LadduOrder, Pooja, Ticket)
      // Actually, let's map section string to model names
      if (section === 'Laddu Sales') matchStage.referenceModel = 'LadduOrder';
      else if (section === 'Poojas') matchStage.referenceModel = 'Pooja';
      else if (section === 'Donations') matchStage.referenceModel = 'Donation';
      else {
        // If it's a dynamic ticket category like VIP Darshan, we might just query Tickets. 
        // We'll leave referenceModel='Ticket' but ideally we need to match exactly.
        matchStage.referenceModel = 'Ticket';
      }
    }
    
    const query = Payment.find(matchStage)
      .populate('userId', 'name phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
      
    const [payments, total] = await Promise.all([
      query,
      Payment.countDocuments(matchStage)
    ]);

    // Calculate Section Totals
    const upiTotalAggr = await Payment.aggregate([
      { $match: { ...matchStage, method: 'UPI' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const cardTotalAggr = await Payment.aggregate([
      { $match: { ...matchStage, method: { $in: ['Card', 'Bank Transfer'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const sectionTotals = {
      upi: upiTotalAggr[0]?.total || 0,
      card: cardTotalAggr[0]?.total || 0,
      total: (upiTotalAggr[0]?.total || 0) + (cardTotalAggr[0]?.total || 0)
    };
    
    // Map them to detailed view
    const data = payments.map(p => ({
      _id: p._id,
      transactionId: p.razorpayPaymentId || p._id,
      date: p.createdAt,
      user: p.userId ? `${p.userId.name} (${p.userId.phone})` : 'App Devotee',
      amount: p.amount,
      method: p.method,
      status: p.status,
      module: p.referenceModel || 'App Service'
    }));
    
    res.json({ success: true, data, total, sectionTotals, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// POST /api/v1/transactions/:id/refund — Refund / cancel a transaction receipt
exports.refundTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = 'Refund requested by devotee' } = req.body;

    const receipt = await Receipt.findById(id);
    if (!receipt) {
      return res.status(404).json({ success: false, message: 'Receipt / transaction not found' });
    }

    receipt.status = 'cancelled';
    receipt.cancelledAt = new Date();
    receipt.cancelReason = reason;
    await receipt.save();

    await Payment.updateMany(
      { receiptId: receipt._id },
      { $set: { status: 'refunded' } }
    );

    return res.status(200).json({
      success: true,
      message: 'Transaction refunded / cancelled successfully',
      data: receipt,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

// =========================================================================
// MASTER UNIFIED REVENUE & TRANSACTIONS AUDIT CONTROLLER
// Covering: Tickets, Poojas, Donations, Hall Bookings, Counter & Mobile App
// =========================================================================

// GET /api/v1/transactions/unified
exports.getUnifiedTransactions = async (req, res) => {
  try {
    const templeId = req.user?.templeId || (await require('../models/Temple').findOne().select('_id'))?._id;
    if (!templeId) {
      return res.status(400).json({ success: false, message: 'Temple context required' });
    }

    const {
      page = 1,
      limit = 25,
      category = 'All', // 'All' | 'Tickets' | 'Poojas' | 'Donations' | 'Halls'
      channel = 'All', // 'All' | 'Counter' | 'Mobile App'
      paymentMode = 'All', // 'All' | 'Cash' | 'Online' | 'UPI' | 'Card'
      cashStatus = 'All', // 'All' | 'Received' | 'Pending'
      period = 'today', // 'today' | 'yesterday' | 'week' | 'month' | 'custom'
      startDate,
      endDate,
      search = '',
    } = req.query;

    // Date range calculation
    let dateFilter = {};
    const now = new Date();

    if (period === 'today') {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      dateFilter = { $gte: start, $lte: end };
    } else if (period === 'yesterday') {
      const start = new Date(now);
      start.setDate(start.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setDate(end.getDate() - 1);
      end.setHours(23, 59, 59, 999);
      dateFilter = { $gte: start, $lte: end };
    } else if (period === 'week') {
      const start = new Date(now);
      start.setDate(start.getDate() - 7);
      start.setHours(0, 0, 0, 0);
      dateFilter = { $gte: start, $lte: now };
    } else if (period === 'month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      dateFilter = { $gte: start, $lte: now };
    } else if (period === 'custom' && startDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = endDate ? new Date(endDate) : new Date(now);
      end.setHours(23, 59, 59, 999);
      dateFilter = { $gte: start, $lte: end };
    }

    // Normalized items collection
    const unifiedList = [];

    // 1. POOJAS & SEVAS
    if (category === 'All' || category === 'Poojas') {
      const pFilter = { templeId };
      if (Object.keys(dateFilter).length > 0) pFilter.createdAt = dateFilter;

      const poojas = await PoojaBooking.find(pFilter)
        .populate('devoteeId', 'firstName lastName phone email')
        .sort({ createdAt: -1 })
        .lean();

      poojas.forEach((p) => {
        const isCash = (p.paymentMode || '').toLowerCase().includes('cash');
        const isPending =
          p.paymentStatus === 'pending_counter_payment' ||
          p.bookingStatus === 'pending_cash' ||
          p.paymentStatus === 'failed';
        const isCounter = Boolean(p.bookedByStaffId || (isCash && !p.devoteeId));

        unifiedList.push({
          id: String(p._id),
          transactionId: p.uniqueBookingCode || `PJ-${String(p._id).slice(-6).toUpperCase()}`,
          date: p.createdAt || p.startDate,
          category: 'Poojas',
          categoryBadge: '🙏 Sacred Poojas',
          itemTitle: p.poojaName || 'Daily Seva Pooja',
          channel: isCounter ? 'Counter' : 'Mobile App',
          customerName: p.devoteeName || p.devoteeId?.firstName || 'Devotee',
          customerPhone: p.devoteePhone || p.devoteeId?.phone || '—',
          counterStaffName: p.bookedByStaffName || (isCounter ? 'Counter Terminal #1' : 'Mobile Devotee'),
          counterNotes: p.sankalpamNames?.join(', ') || p.notes || '',
          totalAmount: Number(p.amount) || 0,
          isHallBooking: false,
          hallAdvancePaid: 0,
          hallBalanceDue: 0,
          paymentMode: p.paymentMode || (isCash ? 'Cash' : 'Online'),
          paymentStatus: isPending ? 'Pending Cash' : 'Received',
          isCash,
          cashReceived: !isPending,
          rawId: String(p._id),
          rawModel: 'PoojaBooking',
          additionalMeta: {
            deityName: p.deityName,
            timing: p.timing,
            gotra: p.devoteeGotra,
            persons: p.maxAllowedPersons,
          },
        });
      });
    }

    // 2. FUNCTION / KALYANA MANDAPAM HALL BOOKINGS
    if (category === 'All' || category === 'Halls') {
      const hFilter = { templeId };
      if (Object.keys(dateFilter).length > 0) hFilter.createdAt = dateFilter;

      const halls = await FunctionBooking.find(hFilter)
        .populate('devoteeId', 'firstName lastName phone email')
        .sort({ createdAt: -1 })
        .lean();

      halls.forEach((h) => {
        const isCash = (h.paymentMode || '').toLowerCase().includes('cash');
        const isFullyPaid = h.paymentStatus === 'fully_paid' || h.balanceDue === 0;
        const isPendingCash = h.paymentStatus === 'pending_cash' || h.paymentStatus === 'pending';
        const isCounter = Boolean(h.advancePayment?.collectedById || h.balancePayment?.collectedById);

        unifiedList.push({
          id: String(h._id),
          transactionId: h.bookingNumber || `HAL-${String(h._id).slice(-6).toUpperCase()}`,
          date: h.createdAt || h.startDate,
          category: 'Halls',
          categoryBadge: '🏛️ Hall Bookings',
          itemTitle: `${h.venueName || 'Function Hall'} (${h.eventType || 'Ceremony'})`,
          channel: isCounter ? 'Counter' : 'Mobile App',
          customerName: h.devoteeName || h.devoteeId?.firstName || 'Host / Devotee',
          customerPhone: h.devoteePhone || h.devoteeId?.phone || '—',
          counterStaffName: h.advancePayment?.collectedByName || (isCounter ? 'Office Desk' : 'Mobile Devotee'),
          counterNotes: h.eventTitle || h.primaryPersons || '',
          totalAmount: Number(h.totalAmount) || 0,
          isHallBooking: true,
          hallAdvancePaid: Number(h.advancePaid) || 0,
          hallBalanceDue: Number(h.balanceDue) || 0,
          paymentMode: h.paymentMode || 'Online',
          paymentStatus: isPendingCash ? 'Pending Cash' : isFullyPaid ? 'Fully Paid' : 'Advance Paid',
          isCash,
          cashReceived: isFullyPaid || (h.advancePaid > 0 && !isPendingCash),
          rawId: String(h._id),
          rawModel: 'FunctionBooking',
          additionalMeta: {
            venueName: h.venueName,
            eventType: h.eventType,
            dates: `${new Date(h.startDate).toLocaleDateString()} - ${new Date(h.endDate).toLocaleDateString()}`,
            guests: h.guestCount,
          },
        });
      });
    }

    // 3. DARSHAN & ENTRY TICKETS
    if (category === 'All' || category === 'Tickets') {
      const tFilter = { templeId };
      if (Object.keys(dateFilter).length > 0) tFilter.createdAt = dateFilter;

      const tickets = await Ticket.find(tFilter)
        .populate('issuedBy', 'firstName lastName role')
        .populate('issuedTo', 'firstName lastName phone')
        .sort({ createdAt: -1 })
        .lean();

      tickets.forEach((t) => {
        const isCounter = Boolean(t.issuedBy);
        const isPending = t.status === 'pending_cash';
        const totalPersons = (t.adultCount || 1) + (t.childCount || 0);

        unifiedList.push({
          id: String(t._id),
          transactionId: t.ticketNumber || `TKT-${String(t._id).slice(-6).toUpperCase()}`,
          date: t.createdAt,
          category: 'Tickets',
          categoryBadge: '🎟️ Darshan Tickets',
          itemTitle: `${t.ticketType || 'Darshan Ticket'} (${totalPersons} Persons)`,
          channel: isCounter ? 'Counter' : 'Mobile App',
          customerName: t.issuedTo?.firstName ? `${t.issuedTo.firstName} ${t.issuedTo.lastName || ''}`.trim() : 'Walk-in Devotee',
          customerPhone: t.issuedTo?.phone || '—',
          counterStaffName: t.issuedBy?.firstName ? `${t.issuedBy.firstName} (${t.issuedBy.role || 'Staff'})` : 'Mobile Devotee',
          counterNotes: t.sectionName || '',
          totalAmount: Number(t.price) || 0,
          isHallBooking: false,
          hallAdvancePaid: 0,
          hallBalanceDue: 0,
          paymentMode: isPending ? 'Cash' : isCounter ? 'Cash' : 'Online',
          paymentStatus: isPending ? 'Pending Cash' : 'Received',
          isCash: isPending || isCounter,
          cashReceived: !isPending,
          rawId: String(t._id),
          rawModel: 'Ticket',
          additionalMeta: {
            sectionName: t.sectionName,
            validForDate: t.validForDate,
            persons: totalPersons,
          },
        });
      });
    }

    // 4. DONATIONS & HUNDI
    if (category === 'All' || category === 'Donations') {
      const dFilter = { templeId };
      if (Object.keys(dateFilter).length > 0) dFilter.createdAt = dateFilter;

      const donations = await Donation.find(dFilter)
        .sort({ createdAt: -1 })
        .lean();

      donations.forEach((d) => {
        const isCounter = d.source !== 'Mobile App';
        const isCash = (d.paymentMethod || '').toLowerCase().includes('cash');

        unifiedList.push({
          id: String(d._id),
          transactionId: d.receiptNumber || `DON-${String(d._id).slice(-6).toUpperCase()}`,
          date: d.createdAt,
          category: 'Donations',
          categoryBadge: '🪙 Hundi & Donations',
          itemTitle: d.donationCategory || 'Temple Hundi & Seva Contribution',
          channel: isCounter ? 'Counter' : 'Mobile App',
          customerName: d.donorName || 'Anonymous Donor',
          customerPhone: d.donorPhone || '—',
          counterStaffName: d.collectedBy?.name || (isCounter ? 'Counter Desk' : 'Mobile Devotee'),
          counterNotes: d.sankalpam || d.panNumber ? `PAN: ${d.panNumber || ''}` : '',
          totalAmount: Number(d.amount) || 0,
          isHallBooking: false,
          hallAdvancePaid: 0,
          hallBalanceDue: 0,
          paymentMode: d.paymentMethod || (isCash ? 'Cash' : 'Online'),
          paymentStatus: 'Received',
          isCash,
          cashReceived: true,
          rawId: String(d._id),
          rawModel: 'Donation',
          additionalMeta: {
            taxExempt: d.taxExempt,
            gotra: d.gotra,
            sankalpam: d.sankalpam,
          },
        });
      });
    }

    // In-memory Filtering
    let filtered = unifiedList;

    // Filter: Channel
    if (channel !== 'All') {
      filtered = filtered.filter((item) => item.channel.toLowerCase() === channel.toLowerCase());
    }

    // Filter: Payment Mode
    if (paymentMode !== 'All') {
      if (paymentMode.toLowerCase() === 'cash') {
        filtered = filtered.filter((item) => item.isCash);
      } else if (paymentMode.toLowerCase() === 'online') {
        filtered = filtered.filter((item) => !item.isCash);
      } else {
        filtered = filtered.filter((item) =>
          item.paymentMode.toLowerCase().includes(paymentMode.toLowerCase())
        );
      }
    }

    // Filter: Cash Status
    if (cashStatus !== 'All') {
      if (cashStatus.toLowerCase() === 'received') {
        filtered = filtered.filter((item) => item.cashReceived);
      } else if (cashStatus.toLowerCase() === 'pending') {
        filtered = filtered.filter((item) => !item.cashReceived || item.hallBalanceDue > 0);
      }
    }

    // Filter: Search Keyword
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((item) => {
        return (
          item.transactionId.toLowerCase().includes(q) ||
          item.customerName.toLowerCase().includes(q) ||
          item.customerPhone.toLowerCase().includes(q) ||
          item.itemTitle.toLowerCase().includes(q) ||
          item.counterStaffName.toLowerCase().includes(q)
        );
      });
    }

    // Sort by Date Descending
    filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Calculate Master Financial KPI Summary
    let totalRevenue = 0;
    let totalCash = 0;
    let totalOnline = 0;
    let pendingCash = 0;

    const categoryTotals = {
      Tickets: { total: 0, cash: 0, online: 0, count: 0 },
      Poojas: { total: 0, cash: 0, online: 0, count: 0 },
      Donations: { total: 0, cash: 0, online: 0, count: 0 },
      Halls: { total: 0, advance: 0, balance: 0, cash: 0, online: 0, count: 0 },
    };

    const channelTotals = {
      Counter: { total: 0, cash: 0, online: 0, count: 0 },
      'Mobile App': { total: 0, cash: 0, online: 0, count: 0 },
    };

    filtered.forEach((item) => {
      const amt = Number(item.totalAmount) || 0;
      totalRevenue += amt;

      if (item.isCash) {
        if (item.cashReceived) totalCash += amt;
        else pendingCash += amt;
      } else {
        totalOnline += amt;
      }

      // Hall balance due adds to pending
      if (item.isHallBooking && item.hallBalanceDue > 0) {
        pendingCash += item.hallBalanceDue;
      }

      // Category breakup
      const catKey = item.category;
      if (categoryTotals[catKey]) {
        categoryTotals[catKey].total += amt;
        categoryTotals[catKey].count += 1;
        if (item.isCash && item.cashReceived) categoryTotals[catKey].cash += amt;
        else if (!item.isCash) categoryTotals[catKey].online += amt;

        if (item.isHallBooking) {
          categoryTotals.Halls.advance += item.hallAdvancePaid || 0;
          categoryTotals.Halls.balance += item.hallBalanceDue || 0;
        }
      }

      // Channel breakup
      const chKey = item.channel === 'Counter' ? 'Counter' : 'Mobile App';
      channelTotals[chKey].total += amt;
      channelTotals[chKey].count += 1;
      if (item.isCash && item.cashReceived) channelTotals[chKey].cash += amt;
      else if (!item.isCash) channelTotals[chKey].online += amt;
    });

    // Pagination
    const pageNum = parseInt(String(page)) || 1;
    const limitNum = parseInt(String(limit)) || 25;
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedRows = filtered.slice(startIndex, startIndex + limitNum);

    return res.status(200).json({
      success: true,
      total: filtered.length,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(filtered.length / limitNum),
      data: paginatedRows,
      summary: {
        totalRevenue,
        totalCash,
        totalOnline,
        pendingCash,
        categoryTotals,
        channelTotals,
      },
    });
  } catch (error) {
    console.error('Unified Transactions Error:', error);
    return res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// POST /api/v1/transactions/confirm-cash-payment — Mark cash received for Pooja, Ticket, or Hall
exports.confirmUnifiedCashPayment = async (req, res) => {
  try {
    const { rawModel, rawId, notes = '' } = req.body;
    if (!rawModel || !rawId) {
      return res.status(400).json({ success: false, message: 'rawModel and rawId required' });
    }

    const staffName = `${req.user?.firstName || 'Staff'} ${req.user?.lastName || ''}`.trim();

    if (rawModel === 'PoojaBooking') {
      const pooja = await PoojaBooking.findById(rawId);
      if (!pooja) return res.status(404).json({ success: false, message: 'Pooja booking not found' });

      pooja.paymentStatus = 'completed';
      pooja.bookingStatus = 'confirmed';
      pooja.bookedByStaffId = req.user?._id;
      pooja.bookedByStaffName = staffName;
      await pooja.save();

      broadcastUpdate(req);
      return res.status(200).json({
        success: true,
        message: `Cash payment of ₹${pooja.amount} received & Pooja pass confirmed!`,
        data: pooja,
      });
    }

    if (rawModel === 'FunctionBooking') {
      const hall = await FunctionBooking.findById(rawId);
      if (!hall) return res.status(404).json({ success: false, message: 'Hall booking not found' });

      const collectedAmount = hall.balanceDue > 0 ? hall.balanceDue : hall.totalAmount;
      hall.balanceDue = 0;
      hall.paymentStatus = 'fully_paid';
      hall.bookingStatus = 'confirmed';
      hall.balancePayment = {
        amount: collectedAmount,
        mode: 'Cash',
        transactionId: `CASH-${Date.now()}`,
        paidAt: new Date(),
        collectedByName: staffName,
        collectedById: req.user?._id,
        notes: notes || 'Counter cash settlement verified by accountant/staff',
      };
      await hall.save();

      broadcastUpdate(req);
      return res.status(200).json({
        success: true,
        message: `Cash collection of ₹${collectedAmount} recorded & Hall booking marked Fully Paid!`,
        data: hall,
      });
    }

    if (rawModel === 'Ticket') {
      const ticket = await Ticket.findById(rawId);
      if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });

      ticket.status = 'issued';
      ticket.issuedBy = req.user?._id;
      await ticket.save();

      await Payment.updateMany(
        { referenceId: ticket._id, method: 'Cash' },
        { $set: { status: 'captured' } }
      );

      broadcastUpdate(req);
      return res.status(200).json({
        success: true,
        message: `Cash payment received and Darshan ticket activated!`,
        data: ticket,
      });
    }

    return res.status(400).json({ success: false, message: 'Unsupported rawModel type' });
  } catch (error) {
    console.error('Confirm Cash Payment Error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// =========================================================================
// REFUNDS & CANCELLATIONS MANAGEMENT CONTROLLER
// Covering: Tickets, Poojas, Donations, Hall Bookings, Receipts
// =========================================================================

// GET /api/v1/transactions/refunds
exports.getRefunds = async (req, res) => {
  try {
    const templeId = req.user?.templeId || (await require('../models/Temple').findOne().select('_id'))?._id;
    if (!templeId) {
      return res.status(400).json({ success: false, message: 'Temple context required' });
    }

    const { category = 'All', status = 'All', search = '' } = req.query;

    const [poojas, halls, tickets, receipts] = await Promise.all([
      PoojaBooking.find({
        templeId,
        $or: [
          { bookingStatus: 'cancelled' },
          { paymentStatus: 'refunded' },
          { refundStatus: { $in: ['pending', 'settled'] } },
        ],
      }).sort({ updatedAt: -1 }).lean(),

      FunctionBooking.find({
        templeId,
        $or: [
          { bookingStatus: 'cancelled' },
          { paymentStatus: 'refunded' },
          { refundStatus: { $in: ['pending', 'settled'] } },
        ],
      }).sort({ updatedAt: -1 }).lean(),

      Ticket.find({
        templeId,
        $or: [
          { status: 'cancelled' },
          { refundStatus: { $in: ['pending', 'settled'] } },
        ],
      }).populate('categoryId').sort({ updatedAt: -1 }).lean(),

      Receipt.find({
        templeId,
        $or: [
          { status: 'cancelled' },
          { status: 'refunded' },
        ],
      }).sort({ updatedAt: -1 }).lean(),
    ]);

    let unifiedRefunds = [];

    // Map Poojas
    poojas.forEach((p) => {
      unifiedRefunds.push({
        id: String(p._id),
        rawId: String(p._id),
        rawModel: 'PoojaBooking',
        bookingRef: p.bookingReference || `PB-${String(p._id).slice(-6).toUpperCase()}`,
        category: 'Poojas',
        serviceName: p.poojaName || 'Sacred Pooja / Archana',
        customerName: p.devoteeName || 'Devotee',
        customerPhone: p.devoteePhone || '-',
        originalAmount: Number(p.amount || 0),
        originalPaymentMode: p.paymentMode || 'Online',
        requestedDate: p.updatedAt || p.createdAt,
        reason: p.cancellationReason || p.notes || 'Devotee requested cancellation',
        refundStatus: p.refundStatus || (p.paymentStatus === 'refunded' ? 'settled' : 'pending'),
        refundAmount: Number(p.refundAmount || p.amount || 0),
        refundDate: p.refundSettledAt || (p.paymentStatus === 'refunded' ? p.updatedAt : null),
        settledBy: p.refundSettledBy || '-',
        refundMode: p.refundMode || '-',
        refundRef: p.refundRef || '-',
        notes: p.refundNotes || '',
      });
    });

    // Map Halls
    halls.forEach((h) => {
      unifiedRefunds.push({
        id: String(h._id),
        rawId: String(h._id),
        rawModel: 'FunctionBooking',
        bookingRef: h.bookingReference || `FB-${String(h._id).slice(-6).toUpperCase()}`,
        category: 'Halls',
        serviceName: h.hallName || 'Mandapam / Function Hall',
        customerName: h.customerName || 'Devotee',
        customerPhone: h.customerPhone || '-',
        originalAmount: Number(h.advancePaid || h.totalAmount || 0),
        originalPaymentMode: h.advancePayment?.mode || h.paymentMode || 'Online',
        requestedDate: h.updatedAt || h.createdAt,
        reason: h.cancellationReason || 'Hall reservation cancelled',
        refundStatus: h.refundStatus || (h.paymentStatus === 'refunded' ? 'settled' : 'pending'),
        refundAmount: Number(h.refundAmount || h.advancePaid || h.totalAmount || 0),
        refundDate: h.refundSettledAt || (h.paymentStatus === 'refunded' ? h.updatedAt : null),
        settledBy: h.refundSettledBy || '-',
        refundMode: h.refundMode || '-',
        refundRef: h.refundRef || '-',
        notes: h.refundNotes || '',
      });
    });

    // Map Tickets
    tickets.forEach((t) => {
      unifiedRefunds.push({
        id: String(t._id),
        rawId: String(t._id),
        rawModel: 'Ticket',
        bookingRef: t.ticketNumber || `TKT-${String(t._id).slice(-6).toUpperCase()}`,
        category: 'Tickets',
        serviceName: t.categoryId?.name || 'Darshan / Entry Ticket',
        customerName: t.devoteeDetails?.name || 'Devotee',
        customerPhone: t.devoteeDetails?.phone || '-',
        originalAmount: Number(t.totalAmount || 0),
        originalPaymentMode: t.paymentMethod || 'Online',
        requestedDate: t.updatedAt || t.createdAt,
        reason: t.cancellationReason || 'Ticket slot cancelled',
        refundStatus: t.refundStatus || (t.status === 'cancelled' ? 'settled' : 'pending'),
        refundAmount: Number(t.refundAmount || t.totalAmount || 0),
        refundDate: t.refundSettledAt || (t.status === 'cancelled' ? t.updatedAt : null),
        settledBy: t.refundSettledBy || '-',
        refundMode: t.refundMode || '-',
        refundRef: t.refundRef || '-',
        notes: t.refundNotes || '',
      });
    });

    // Map Receipts
    receipts.forEach((r) => {
      unifiedRefunds.push({
        id: String(r._id),
        rawId: String(r._id),
        rawModel: 'Receipt',
        bookingRef: r.receiptNumber || `RCP-${String(r._id).slice(-6).toUpperCase()}`,
        category: 'Tickets',
        serviceName: 'Counter POS Receipt',
        customerName: r.devoteeName || 'Devotee',
        customerPhone: r.devoteePhone || '-',
        originalAmount: Number(r.totalAmount || 0),
        originalPaymentMode: r.paymentMode || 'Cash',
        requestedDate: r.cancelledAt || r.updatedAt,
        reason: r.cancelReason || 'Receipt cancelled by counter staff',
        refundStatus: 'settled',
        refundAmount: Number(r.totalAmount || 0),
        refundDate: r.cancelledAt || r.updatedAt,
        settledBy: r.cancelledBy || 'Staff',
        refundMode: r.paymentMode || 'Cash',
        refundRef: r.receiptNumber,
        notes: r.cancelReason || '',
      });
    });

    // Filter by category
    if (category !== 'All') {
      unifiedRefunds = unifiedRefunds.filter((r) => r.category.toLowerCase() === category.toLowerCase());
    }

    // Filter by status
    if (status !== 'All') {
      unifiedRefunds = unifiedRefunds.filter((r) => r.refundStatus.toLowerCase() === status.toLowerCase());
    }

    // Filter by search
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      unifiedRefunds = unifiedRefunds.filter((r) =>
        r.bookingRef.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerPhone.toLowerCase().includes(q) ||
        r.serviceName.toLowerCase().includes(q)
      );
    }

    // Sort by requestedDate descending
    unifiedRefunds.sort((a, b) => new Date(b.requestedDate).getTime() - new Date(a.requestedDate).getTime());

    // Stats
    const totalCount = unifiedRefunds.length;
    const pendingCount = unifiedRefunds.filter((r) => r.refundStatus === 'pending').length;
    const settledCount = unifiedRefunds.filter((r) => r.refundStatus === 'settled').length;
    const totalRefundedAmount = unifiedRefunds
      .filter((r) => r.refundStatus === 'settled')
      .reduce((sum, r) => sum + r.refundAmount, 0);

    return res.status(200).json({
      success: true,
      data: unifiedRefunds,
      stats: {
        totalCount,
        pendingCount,
        settledCount,
        totalRefundedAmount,
      },
    });
  } catch (error) {
    console.error('Get Refunds Error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/v1/transactions/settle-refund
exports.settleRefund = async (req, res) => {
  try {
    const { rawModel, rawId, refundAmount, refundMode = 'Cash', refundRef = '', notes = '' } = req.body;
    if (!rawModel || !rawId) {
      return res.status(400).json({ success: false, message: 'rawModel and rawId required' });
    }

    const staffName = `${req.user?.firstName || 'Staff'} ${req.user?.lastName || ''}`.trim();
    const settlementDate = new Date();
    const settledAmt = Number(refundAmount) || 0;
    const refNum = refundRef || `RFD-${Date.now()}`;

    if (rawModel === 'PoojaBooking') {
      const pooja = await PoojaBooking.findById(rawId);
      if (!pooja) return res.status(404).json({ success: false, message: 'Pooja booking not found' });

      pooja.paymentStatus = 'refunded';
      pooja.bookingStatus = 'cancelled';
      pooja.refundStatus = 'settled';
      pooja.refundAmount = settledAmt || pooja.amount;
      pooja.refundSettledAt = settlementDate;
      pooja.refundSettledBy = staffName;
      pooja.refundMode = refundMode;
      pooja.refundRef = refNum;
      pooja.refundNotes = notes;
      await pooja.save();

      broadcastUpdate(req);
      return res.status(200).json({
        success: true,
        message: `Refund of ₹${pooja.refundAmount} successfully settled for ${pooja.devoteeName} via ${refundMode}!`,
        data: pooja,
      });
    }

    if (rawModel === 'FunctionBooking') {
      const hall = await FunctionBooking.findById(rawId);
      if (!hall) return res.status(404).json({ success: false, message: 'Hall booking not found' });

      hall.paymentStatus = 'refunded';
      hall.bookingStatus = 'cancelled';
      hall.refundStatus = 'settled';
      hall.refundAmount = settledAmt || (hall.advancePaid || hall.totalAmount);
      hall.refundSettledAt = settlementDate;
      hall.refundSettledBy = staffName;
      hall.refundMode = refundMode;
      hall.refundRef = refNum;
      hall.refundNotes = notes;
      await hall.save();

      broadcastUpdate(req);
      return res.status(200).json({
        success: true,
        message: `Refund of ₹${hall.refundAmount} successfully settled for ${hall.customerName} via ${refundMode}!`,
        data: hall,
      });
    }

    if (rawModel === 'Ticket') {
      const ticket = await Ticket.findById(rawId);
      if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });

      ticket.status = 'cancelled';
      ticket.refundStatus = 'settled';
      ticket.refundAmount = settledAmt || ticket.totalAmount;
      ticket.refundSettledAt = settlementDate;
      ticket.refundSettledBy = staffName;
      ticket.refundMode = refundMode;
      ticket.refundRef = refNum;
      ticket.refundNotes = notes;
      await ticket.save();

      await Payment.updateMany(
        { referenceId: ticket._id },
        { $set: { status: 'refunded' } }
      );

      broadcastUpdate(req);
      return res.status(200).json({
        success: true,
        message: `Refund of ₹${ticket.refundAmount} successfully settled via ${refundMode}!`,
        data: ticket,
      });
    }

    return res.status(400).json({ success: false, message: 'Unsupported rawModel type' });
  } catch (error) {
    console.error('Settle Refund Error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};



