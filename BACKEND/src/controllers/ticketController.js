const Ticket = require('../models/Ticket');
const { resolveTempleFilter } = require('../services/financeService');
const QRCode = require('qrcode');

// @desc    Validate a scanned ticket by QR or Ticket Number
// @route   POST /api/v1/tickets/validate
// @access  Private
exports.validateTicket = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Code is required' });
    }

    const cleanCode = String(code).trim().replace(/[\r\n\t]/g, '');

    const ticket = await Ticket.findOne({
      templeId: req.user.templeId,
      $or: [{ ticketNumber: cleanCode }, { qrCode: cleanCode }]
    });

    if (!ticket) {
      return res.json({ success: true, validationStatus: 'INVALID', data: null, message: 'Ticket not found in database.' });
    }

    // Determine validation status
    let validationStatus = 'VALID';
    const now = new Date();

    if (ticket.status === 'used') {
      validationStatus = 'USED';
    } else if (ticket.status === 'cancelled') {
      validationStatus = 'INVALID';
    } else {
      // Check 24-hr expiration window
      const is24HrExpired = ticket.expiresAt && now > new Date(ticket.expiresAt);
      const isDateExpired = new Date(ticket.validForDate).setHours(23, 59, 59, 999) < now.getTime();

      if (is24HrExpired || isDateExpired) {
        validationStatus = 'EXPIRED';
        if (ticket.status === 'issued') {
          ticket.status = 'expired';
          await ticket.save();
        }
      }
    }

    const data = {
      id: ticket.ticketNumber,
      type: ticket.ticketType,
      section: ticket.sectionName,
      description: ticket.description || '',
      persons: Math.max(1, (ticket.adultCount || 1) + (ticket.childCount || 0)),
      date: ticket.validForDate.toISOString().split('T')[0],
      slot: ticket.slotTime || 'All Day',
      channel: ticket.bookingChannel || 'Counter POS',
      expiresAt: ticket.expiresAt ? ticket.expiresAt.toISOString() : undefined,
      scannedAt: ticket.usedAt ? ticket.usedAt.toISOString() : undefined
    };

    return res.json({ success: true, validationStatus, data });
  } catch (error) {
    console.error('validateTicket error:', error);
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Mark a valid ticket as used (expires QR immediately)
// @route   POST /api/v1/tickets/mark-used
// @access  Private
exports.markTicketUsed = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Code is required' });
    }

    const cleanCode = String(code).trim().replace(/[\r\n\t]/g, '');

    const ticket = await Ticket.findOne({
      templeId: req.user.templeId,
      $or: [{ ticketNumber: cleanCode }, { qrCode: cleanCode }]
    });

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    if (ticket.status !== 'issued') {
      return res.status(400).json({ success: false, message: `Ticket cannot be used, currently ${ticket.status}` });
    }

    ticket.status = 'used';
    ticket.usedAt = new Date();
    await ticket.save();

    const io = req.app.get('socketio');
    if (io) io.emit('DASHBOARD_UPDATE', { timestamp: Date.now() });

    return res.json({
      success: true,
      message: `Ticket validated and marked as used (${ticket.adultCount + ticket.childCount} Persons admitted).`,
      data: ticket
    });
  } catch (error) {
    console.error('markTicketUsed error:', error);
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Get ticket issuance history scoped by role: Counter only sees today, Admin/Accountant sees Day/Week/Month/Overall
// @route   GET /api/v1/tickets/history
// @access  Private
exports.getTicketsHistory = async (req, res) => {
  try {
    const { period = 'day', page = 1, limit = 50, section, channel } = req.query;
    const filter = { ...resolveTempleFilter(req, req.query.templeId) };
    const userRole = req.user?.role?.name || '';
    const isCounter = userRole === 'Counter Staff';

    const now = new Date();
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);

    if (isCounter) {
      // Counter staff can ONLY see today's tickets issued before closing
      filter.createdAt = { $gte: todayMidnight };
      filter.issuedBy = req.user._id;
    } else {
      // Admin and Accountant can see Day, Week, Month, or Overall
      if (period === 'day') {
        filter.createdAt = { $gte: todayMidnight };
      } else if (period === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        weekAgo.setHours(0, 0, 0, 0);
        filter.createdAt = { $gte: weekAgo };
      } else if (period === 'month') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        filter.createdAt = { $gte: monthStart };
      }
      // period === 'overall': no time restriction
    }

    if (section && section !== 'All') {
      filter.sectionName = section;
    }

    if (channel && channel !== 'All') {
      filter.bookingChannel = channel === 'Mobile' ? 'Mobile App' : 'Counter POS';
    }

    const parsedPage = Math.max(1, parseInt(page) || 1);
    const parsedLimit = Math.min(200, Math.max(1, parseInt(limit) || 50));
    const skip = (parsedPage - 1) * parsedLimit;

    const [tickets, totalCount, statsAggr] = await Promise.all([
      Ticket.find(filter)
        .populate('issuedBy', 'firstName lastName role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      Ticket.countDocuments(filter),
      Ticket.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalTickets: { $sum: 1 },
            totalPersons: { $sum: { $add: ['$adultCount', '$childCount'] } },
            totalRevenue: { $sum: '$price' },
            mobileCount: {
              $sum: { $cond: [{ $eq: ['$bookingChannel', 'Mobile App'] }, 1, 0] }
            },
            counterCount: {
              $sum: { $cond: [{ $ne: ['$bookingChannel', 'Mobile App'] }, 1, 0] }
            }
          }
        }
      ])
    ]);

    const stats = statsAggr[0] || {
      totalTickets: 0,
      totalPersons: 0,
      totalRevenue: 0,
      mobileCount: 0,
      counterCount: 0
    };

    return res.json({
      success: true,
      data: tickets,
      totalCount,
      stats,
      isCounterScoped: isCounter,
      period: isCounter ? 'day' : period,
      page: parsedPage,
      limit: parsedLimit
    });
  } catch (error) {
    console.error('getTicketsHistory error:', error);
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};
