const User = require('../models/User');
const Role = require('../models/Role');
const Devotee = require('../models/Devotee');
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');
const { resolveTempleFilter, resolveTargetTempleId } = require('../services/financeService');
const { emitLiveUpdate } = require('../utils/socketEmitter');

// Helper to calculate statistics for a given user/devotee ID or phone/email
async function enrichDevoteeDetails(item) {
  const matchCriteria = [];
  if (item._id) matchCriteria.push({ issuedTo: item._id }, { userId: item._id });

  const ticketMatch = matchCriteria.filter(c => 'issuedTo' in c);
  const paymentMatch = matchCriteria.filter(c => 'userId' in c);

  const [tickets, payments] = await Promise.all([
    ticketMatch.length > 0 ? Ticket.find({ $or: ticketMatch }).sort({ createdAt: -1 }).limit(10).lean() : [],
    paymentMatch.length > 0 ? Payment.find({ $or: paymentMatch }).sort({ createdAt: -1 }).limit(10).lean() : [],
  ]);

  const totalBookings = tickets.length;
  const capturedPayments = payments.filter((p) => p.status === 'captured');
  const totalSpends = capturedPayments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);

  const refundedPayments = payments.filter((p) => p.status === 'refunded' || (p.refundAmount && p.refundAmount > 0));
  const totalRefunds = refundedPayments.reduce((acc, p) => acc + (Number(p.refundAmount || p.amount) || 0), 0);

  return {
    ...item,
    totalBookings,
    totalSpends,
    refundsCount: refundedPayments.length,
    totalRefunds,
    refundStatus: refundedPayments.length > 0 ? (refundedPayments[0].refundStatus || 'Refunded') : 'None',
    recentBookings: tickets.map((t) => ({
      _id: t._id,
      ticketNumber: t.ticketNumber,
      ticketType: t.ticketType,
      sectionName: t.sectionName,
      price: t.price,
      status: t.status,
      validForDate: t.validForDate,
      slotTime: t.slotTime,
      createdAt: t.createdAt,
    })),
    recentPayments: payments.map((p) => ({
      _id: p._id,
      amount: p.amount,
      method: p.method,
      status: p.status,
      referenceModel: p.referenceModel,
      refundAmount: p.refundAmount,
      refundStatus: p.refundStatus,
      createdAt: p.createdAt,
    })),
  };
}

// @desc    Get all devotees (both Mobile App registered users & offline devotees)
// @route   GET /api/v1/devotees
// @access  Private
exports.getDevotees = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '' } = req.query;

    const devoteeRole = await Role.findOne({ name: 'Devotee' }).lean();

    // 1. Build search filters
    const userFilter = {};
    if (devoteeRole) {
      userFilter.role = devoteeRole._id;
    }

    if (search && String(search).trim()) {
      const rx = new RegExp(String(search).trim(), 'i');
      userFilter.$or = [
        { firstName: rx },
        { lastName: rx },
        { phone: rx },
        { email: rx },
      ];
    }

    const devoteeFilter = {};
    if (search && String(search).trim()) {
      const rx = new RegExp(String(search).trim(), 'i');
      devoteeFilter.$or = [
        { firstName: rx },
        { lastName: rx },
        { phone: rx },
        { email: rx },
      ];
    }

    // 2. Fetch mobile app users (Devotees) and offline devotee records
    const [appUsers, offlineDevotees] = await Promise.all([
      User.find(userFilter).select('-password').sort({ createdAt: -1 }).lean(),
      Devotee.find(devoteeFilter).sort({ createdAt: -1 }).lean(),
    ]);

    // Format app users into consistent devotee structure
    const formattedAppUsers = appUsers.map((u) => ({
      _id: u._id,
      firstName: u.firstName,
      lastName: u.lastName || '',
      email: u.email,
      phone: u.phone || '—',
      status: u.status || 'active',
      isAppUser: true,
      authMethod: u.googleId ? 'Google Login' : 'Mobile / Email',
      lastLogin: u.lastLogin,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
      isEmailVerified: u.isEmailVerified,
    }));

    // Format offline devotees, avoiding duplicates if phone/email matches
    const appEmails = new Set(appUsers.map((u) => String(u.email || '').toLowerCase()));
    const appPhones = new Set(appUsers.filter((u) => u.phone).map((u) => String(u.phone).trim()));

    const formattedOffline = offlineDevotees
      .filter((d) => {
        const emailMatch = d.email && appEmails.has(String(d.email).toLowerCase());
        const phoneMatch = d.phone && appPhones.has(String(d.phone).trim());
        return !emailMatch && !phoneMatch;
      })
      .map((d) => ({
        _id: d._id,
        firstName: d.firstName,
        lastName: d.lastName || '',
        email: d.email || '—',
        phone: d.phone,
        gotra: d.gotra || '—',
        status: d.status || 'active',
        isAppUser: false,
        authMethod: 'Offline Counter',
        lastLogin: null,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
        address: d.address,
      }));

    const combined = [...formattedAppUsers, ...formattedOffline];

    // 3. Paginate
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const total = combined.length;
    const startIndex = (parsedPage - 1) * parsedLimit;
    const pagedItems = combined.slice(startIndex, startIndex + parsedLimit);

    // 4. Enrich each devotee with real-time bookings, spends & refunds
    const enrichedData = await Promise.all(pagedItems.map(enrichDevoteeDetails));

    // Summary KPIs
    const totalAppUsers = combined.filter((d) => d.isAppUser).length;
    const totalSpendsSum = enrichedData.reduce((acc, d) => acc + (d.totalSpends || 0), 0);
    const totalBookingsSum = enrichedData.reduce((acc, d) => acc + (d.totalBookings || 0), 0);
    const totalRefundsSum = enrichedData.reduce((acc, d) => acc + (d.totalRefunds || 0), 0);

    res.status(200).json({
      success: true,
      data: enrichedData,
      kpis: {
        totalDevotees: total,
        totalAppUsers,
        totalSpendsSum,
        totalBookingsSum,
        totalRefundsSum,
      },
      pagination: {
        total,
        page: parsedPage,
        pages: Math.ceil(total / parsedLimit) || 1,
        limit: parsedLimit,
      },
    });
  } catch (error) {
    console.error('getDevotees error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Get single devotee with full booking & refund activity history
// @route   GET /api/v1/devotees/:id
// @access  Private
exports.getDevotee = async (req, res) => {
  try {
    const id = req.params.id;

    // Check in User collection first
    let user = await User.findById(id).select('-password').lean();
    let devoteeItem = null;

    if (user) {
      devoteeItem = {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName || '',
        email: user.email,
        phone: user.phone || '—',
        status: user.status || 'active',
        isAppUser: true,
        authMethod: user.googleId ? 'Google Login' : 'Mobile / Email',
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };
    } else {
      // Check in Devotee collection
      const devotee = await Devotee.findById(id).lean();
      if (!devotee) {
        return res.status(404).json({ success: false, message: 'Devotee record not found' });
      }
      devoteeItem = {
        _id: devotee._id,
        firstName: devotee.firstName,
        lastName: devotee.lastName || '',
        email: devotee.email || '—',
        phone: devotee.phone,
        gotra: devotee.gotra || '—',
        status: devotee.status || 'active',
        isAppUser: false,
        authMethod: 'Offline Counter',
        lastLogin: null,
        createdAt: devotee.createdAt,
        updatedAt: devotee.updatedAt,
        address: devotee.address,
        familyMembers: devotee.familyMembers,
      };
    }

    const fullProfile = await enrichDevoteeDetails(devoteeItem);
    res.status(200).json({ success: true, data: fullProfile });
  } catch (error) {
    console.error('getDevotee error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Create new devotee
// @route   POST /api/v1/devotees
// @access  Private
exports.createDevotee = async (req, res) => {
  try {
    const targetTempleId = await resolveTargetTempleId(req, req.body.templeId);
    if (!targetTempleId) {
      return res.status(400).json({ success: false, message: 'No active temple available' });
    }
    req.body.templeId = targetTempleId;

    const existing = await Devotee.findOne({ templeId: targetTempleId, phone: req.body.phone });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Devotee with this phone number already exists' });
    }

    const devotee = await Devotee.create(req.body);
    emitLiveUpdate(req, 'devotees', { type: 'DEVOTEE_CREATED' });
    res.status(201).json({ success: true, data: devotee });
  } catch (error) {
    console.error('createDevotee error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Update devotee
// @route   PUT /api/v1/devotees/:id
// @access  Private
exports.updateDevotee = async (req, res) => {
  try {
    let devotee = await Devotee.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!devotee) {
      devotee = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    }
    if (!devotee) {
      return res.status(404).json({ success: false, message: 'Devotee not found' });
    }
    emitLiveUpdate(req, 'devotees', { type: 'DEVOTEE_UPDATED' });
    res.status(200).json({ success: true, data: devotee });
  } catch (error) {
    console.error('updateDevotee error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Delete devotee
// @route   DELETE /api/v1/devotees/:id
// @access  Private
exports.deleteDevotee = async (req, res) => {
  try {
    let devotee = await Devotee.findByIdAndDelete(req.params.id);
    if (!devotee) {
      devotee = await User.findByIdAndDelete(req.params.id);
    }
    if (!devotee) {
      return res.status(404).json({ success: false, message: 'Devotee not found' });
    }
    emitLiveUpdate(req, 'devotees', { type: 'DEVOTEE_DELETED' });
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    console.error('deleteDevotee error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
