const SupportTicket = require('../models/SupportTicket');
const Ticket = require('../models/Ticket');
const { emitLiveUpdate } = require('../utils/socketEmitter');

// @desc    Get all support tickets with filtering
// @route   GET /api/v1/support/tickets
// @access  Private (Super Admin / Support)
exports.getTickets = async (req, res) => {
  try {
    const { source, status, search, page = 1, limit = 50 } = req.query;
    const query = {};

    if (source && source !== 'all') {
      query.source = source;
    }
    if (status && status !== 'all') {
      query.status = status;
    }
    if (search) {
      query.$or = [
        { ticketNumber: { $regex: search, $options: 'i' } },
        { userName: { $regex: search, $options: 'i' } },
        { userPhone: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
        { bookingNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const [tickets, total, devoteeCount, templeCount, websiteCount, openCount] = await Promise.all([
      SupportTicket.find(query)
        .sort({ createdAt: -1 })
        .limit(Number(limit))
        .skip((Number(page) - 1) * Number(limit))
        .populate('bookingId')
        .lean(),
      SupportTicket.countDocuments(query),
      SupportTicket.countDocuments({ source: 'devotee_app' }),
      SupportTicket.countDocuments({ source: 'temple_admin' }),
      SupportTicket.countDocuments({ source: 'website_inquiry' }),
      SupportTicket.countDocuments({ status: 'Open' }),
    ]);

    return res.status(200).json({
      success: true,
      data: tickets,
      counts: {
        total,
        devoteeApp: devoteeCount,
        templeAdmin: templeCount,
        websiteInquiry: websiteCount,
        open: openCount,
      },
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

// @desc    Create a new support ticket (Devotee App, Temple Software, or Website Form)
// @route   POST /api/v1/support/tickets
// @access  Public / Private
exports.createTicket = async (req, res) => {
  try {
    const {
      source = 'devotee_app',
      userName,
      userPhone,
      userEmail,
      templeId,
      templeName,
      bookingId,
      bookingNumber,
      bookingDetails,
      category = 'General Inquiry',
      subject,
      description,
      priority = 'Medium',
    } = req.body;

    if (!userName || !subject || !description) {
      return res.status(400).json({ success: false, message: 'Name, subject, and description are required.' });
    }

    // If a bookingId is provided, enrich details if available
    let enrichedBookingNumber = bookingNumber;
    let enrichedBookingDetails = bookingDetails;
    if (bookingId) {
      const b = await Ticket.findById(bookingId).catch(() => null);
      if (b) {
        enrichedBookingNumber = b.ticketNumber || enrichedBookingNumber;
        enrichedBookingDetails = `${b.sectionName || b.ticketType || 'Darshan'} (₹${b.price || 0})`;
      }
    }

    const ticket = await SupportTicket.create({
      source,
      userName,
      userPhone,
      userEmail,
      userId: req.user?._id || undefined,
      templeId,
      templeName: templeName || (templeId ? 'Temple Sanctuary' : 'General'),
      bookingId: bookingId || undefined,
      bookingNumber: enrichedBookingNumber,
      bookingDetails: enrichedBookingDetails,
      category,
      subject,
      description,
      priority,
      status: 'Open',
    });

    emitLiveUpdate(req, 'support', { type: 'TICKET_CREATED', ticketId: ticket._id });

    return res.status(201).json({
      success: true,
      data: ticket,
      message: 'Support ticket registered successfully.',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

// @desc    Update support ticket status or resolution
// @route   PUT /api/v1/support/tickets/:id
// @access  Private (Super Admin / Support)
exports.updateTicket = async (req, res) => {
  try {
    const { status, resolutionNotes, priority } = req.body;
    const update = {};
    if (status) {
      update.status = status;
      if (status === 'Resolved' || status === 'Closed') {
        update.resolvedAt = new Date();
      }
    }
    if (resolutionNotes !== undefined) update.resolutionNotes = resolutionNotes;
    if (priority) update.priority = priority;

    const ticket = await SupportTicket.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    emitLiveUpdate(req, 'support', { type: 'TICKET_UPDATED', ticketId: ticket._id });

    return res.status(200).json({ success: true, data: ticket });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

// @desc    Get devotee's own tickets from mobile app
// @route   GET /api/v1/support/my-tickets
// @access  Private (Devotee / App User)
exports.getMyTickets = async (req, res) => {
  try {
    const userPhone = req.user?.phone || req.query.phone;
    const userEmail = req.user?.email || req.query.email;
    const userId = req.user?._id;

    const conditions = [];
    if (userId) conditions.push({ userId });
    if (userPhone) conditions.push({ userPhone });
    if (userEmail) conditions.push({ userEmail });

    if (conditions.length === 0) {
      return res.status(200).json({ success: true, data: [] });
    }

    const tickets = await SupportTicket.find({ $or: conditions })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    return res.status(200).json({ success: true, data: tickets });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};
