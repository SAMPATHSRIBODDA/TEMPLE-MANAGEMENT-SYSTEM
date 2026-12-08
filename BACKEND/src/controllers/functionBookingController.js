const mongoose = require('mongoose');
const QRCode = require('qrcode');
const FunctionVenue = require('../models/FunctionVenue');
const FunctionBooking = require('../models/FunctionBooking');
const Payment = require('../models/Payment');
const Income = require('../models/Income');
const Temple = require('../models/Temple');
const { emitLiveUpdate } = require('../utils/socketEmitter');
const { resolveTargetTempleId } = require('../services/financeService');
const { isStaffRequest, confirmOrderPayment, sendPaymentError } = require('../utils/razorpayGateway');

// Helper to resolve templeId
const getTempleId = async (req) => {
  if (req.query?.templeId && req.query.templeId !== 'all') return req.query.templeId;
  if (req.body?.templeId && req.body.templeId !== 'all') return req.body.templeId;
  if (req.user?.templeId) return req.user.templeId;
  
  // Default to first active temple in the database if not specified
  const firstTemple = await Temple.findOne({ status: 'active' });
  return firstTemple ? firstTemple._id : null;
};

// ----------------------------------------------------
// VENUE MANAGEMENT (ADMIN / ACCOUNTANT & DEVOTEES)
// ----------------------------------------------------

// GET /api/v1/function-venues — List venues
exports.getVenues = async (req, res) => {
  try {
    const templeId = await getTempleId(req);
    const filter = {};
    if (templeId) filter.templeId = templeId;

    // Devotees or public only see active venues
    const isStaff = ['Temple Admin', 'Super Admin', 'Accountant', 'Counter Staff', 'Admin'].includes(
      req.user?.role?.name || req.user?.role
    );
    if (!isStaff) {
      filter.isActive = true;
    }

    const venues = await FunctionVenue.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: venues.length, data: venues });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/v1/function-venues/:id — Get venue details
exports.getVenueById = async (req, res) => {
  try {
    const venue = await FunctionVenue.findById(req.params.id);
    if (!venue) {
      return res.status(404).json({ success: false, message: 'Venue not found' });
    }
    res.status(200).json({ success: true, data: venue });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/v1/function-venues — Create a new venue (Admin / Accountant)
exports.createVenue = async (req, res) => {
  try {
    const templeId = await getTempleId(req);
    if (!templeId) {
      return res.status(400).json({ success: false, message: 'Temple ID is required' });
    }

    const {
      name,
      description,
      venueType,
      supportedEvents,
      seatingCapacity,
      floatingCapacity,
      diningCapacity,
      hasAirConditioning,
      hasKitchenFacility,
      hasDiningHall,
      hasPriestRooms,
      inclusions,
      rulesAndGuidelines,
      totalPricePerDay,
      advanceAmountRequired,
      cautionDeposit,
      cleaningFee,
      allowedSlots,
      images,
    } = req.body;

    if (!name || totalPricePerDay == null || advanceAmountRequired == null) {
      return res.status(400).json({
        success: false,
        message: 'Venue name, total price per day, and advance amount required are required.',
      });
    }

    // Default standard slots if not provided
    const defaultSlots = allowedSlots && allowedSlots.length > 0 ? allowedSlots : [
      { slotId: 'full_day', label: 'Full Day (24 Hrs: 06:00 AM - Next Day 06:00 AM)', timings: '06:00 AM - 06:00 AM', rateMultiplier: 1.0 },
      { slotId: 'morning', label: 'Morning Muhurtham Slot (06:00 AM - 02:00 PM)', timings: '06:00 AM - 02:00 PM', rateMultiplier: 0.6 },
      { slotId: 'evening', label: 'Evening Reception Slot (03:00 PM - 10:30 PM)', timings: '03:00 PM - 10:30 PM', rateMultiplier: 0.6 },
    ];

    const venue = await FunctionVenue.create({
      templeId,
      name,
      description,
      venueType: venueType || 'Kalyana Mandapam',
      supportedEvents: supportedEvents || ['Marriage', 'Birthday / Ayushya Homam', 'Upanayanam', 'Shastipoorthi', 'General Function'],
      seatingCapacity: Number(seatingCapacity) || 300,
      floatingCapacity: Number(floatingCapacity) || 500,
      diningCapacity: Number(diningCapacity) || 150,
      hasAirConditioning: hasAirConditioning !== false,
      hasKitchenFacility: hasKitchenFacility !== false,
      hasDiningHall: hasDiningHall !== false,
      hasPriestRooms: hasPriestRooms !== false,
      inclusions: inclusions || [
        'Grand Stage Decoration Backdrop',
        '300 Banquet Chairs with covers',
        'Air-conditioned Main Kalyana Mandapam Hall',
        'Spacious Dining Hall with 30 tables',
        'Kitchen facility with traditional cooking vessels',
        '2 Furnished Bride & Groom AC Green Rooms',
        '24/7 Full Generator Electricity Backup',
        'Post-event sanitization and cleaning service',
      ],
      rulesAndGuidelines: rulesAndGuidelines || [
        'Strictly pure vegetarian Satvik temple prasadam food only.',
        'No alcohol, smoking, or non-veg food permitted inside sacred temple premises.',
        'Music and DJ systems allowed up to 10:00 PM strictly.',
        'Advance payment mandatory to confirm the reservation.',
        'Caution deposit is 100% refundable after inspection.',
      ],
      totalPricePerDay: Number(totalPricePerDay),
      advanceAmountRequired: Number(advanceAmountRequired),
      cautionDeposit: Number(cautionDeposit) || 0,
      cleaningFee: Number(cleaningFee) || 0,
      allowedSlots: defaultSlots,
      images: images || [],
      isActive: true,
      createdBy: req.user?._id,
    });

    emitLiveUpdate('function_venues', { action: 'created', venue });
    res.status(201).json({ success: true, message: 'Function venue created successfully', data: venue });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/v1/function-venues/:id — Update venue
exports.updateVenue = async (req, res) => {
  try {
    const venue = await FunctionVenue.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!venue) {
      return res.status(404).json({ success: false, message: 'Venue not found' });
    }
    emitLiveUpdate('function_venues', { action: 'updated', venue });
    res.status(200).json({ success: true, message: 'Venue updated successfully', data: venue });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/v1/function-venues/:id — Soft-delete / deactivate venue
exports.deleteVenue = async (req, res) => {
  try {
    const venue = await FunctionVenue.findById(req.params.id);
    if (!venue) {
      return res.status(404).json({ success: false, message: 'Venue not found' });
    }
    venue.isActive = false;
    await venue.save();
    emitLiveUpdate('function_venues', { action: 'deactivated', venueId: req.params.id });
    res.status(200).json({ success: true, message: 'Venue deactivated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ----------------------------------------------------
// AVAILABILITY CHECKING (PREVENTS DOUBLE BOOKINGS)
// ----------------------------------------------------

// GET /api/v1/function-bookings/check-availability
exports.checkAvailability = async (req, res) => {
  try {
    const { venueId, startDate, endDate, slot } = req.query;

    if (!venueId || !startDate) {
      return res.status(400).json({ success: false, message: 'venueId and startDate are required' });
    }

    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : new Date(startDate);
    
    // Normalize to date bounds (start of day to end of day)
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    // Query overlapping confirmed bookings for this venue
    const query = {
      venueId: new mongoose.Types.ObjectId(venueId),
      bookingStatus: 'confirmed',
      startDate: { $lte: end },
      endDate: { $gte: start },
    };

    // If a specific half-day slot is requested, check slot collision
    const existingBookings = await FunctionBooking.find(query);

    let isAvailable = true;
    let collision = null;

    if (existingBookings.length > 0) {
      for (const b of existingBookings) {
        // If existing booking is full_day or multi_day, whole day is blocked
        if (b.slot === 'full_day' || b.slot === 'multi_day') {
          isAvailable = false;
          collision = b;
          break;
        }
        // If requested slot is full_day, any existing booking blocks it
        if (!slot || slot === 'full_day' || slot === 'multi_day') {
          isAvailable = false;
          collision = b;
          break;
        }
        // If both specify matching slots (e.g. morning vs morning)
        if (b.slot === slot) {
          isAvailable = false;
          collision = b;
          break;
        }
      }
    }

    res.status(200).json({
      success: true,
      available: isAvailable,
      venueId,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      slot: slot || 'full_day',
      message: isAvailable 
        ? 'Selected date and slot are available for booking.' 
        : `Selected slot is already reserved (${collision?.eventType || 'Confirmed Event'}: ${collision?.primaryPersons || 'Devotee'}). Please choose another slot or date.`,
      conflictsCount: existingBookings.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ----------------------------------------------------
// BOOKING CREATION & ADVANCE PAYMENT PROCESSING
// ----------------------------------------------------

// POST /api/v1/function-bookings — Create booking with Advance payment
exports.createBooking = async (req, res) => {
  try {
    const {
      venueId,
      devoteeName,
      devoteePhone,
      devoteeEmail,
      devoteeAddress,
      eventType,
      eventTitle,
      primaryPersons,
      guestCount,
      startDate,
      endDate,
      slot,
      slotTimings,
      totalDays,
      paymentMode, // 'Razorpay', 'Online', 'Cash', 'UPI'
      paidAmount, // usually the advance amount
      specialRequests,
      bookingChannel, // 'Mobile App', 'Counter POS', 'Accountant Desk'
      transactionId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    } = req.body;

    if (!venueId || !devoteeName || !devoteePhone || !eventType || !startDate) {
      return res.status(400).json({
        success: false,
        message: 'venueId, devoteeName, devoteePhone, eventType, and startDate are required.',
      });
    }

    const venue = await FunctionVenue.findById(venueId);
    if (!venue || !venue.isActive) {
      return res.status(404).json({ success: false, message: 'Venue not found or currently inactive.' });
    }

    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : new Date(startDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    // Double-check availability to prevent race conditions
    const existingConflict = await FunctionBooking.findOne({
      venueId: venue._id,
      bookingStatus: 'confirmed',
      startDate: { $lte: end },
      endDate: { $gte: start },
      $or: [
        { slot: 'full_day' },
        { slot: 'multi_day' },
        { slot: slot || 'full_day' },
      ],
    });

    if (existingConflict) {
      return res.status(409).json({
        success: false,
        message: 'This venue is already booked for the selected date and slot. Please choose another date.',
      });
    }

    const days = Math.max(1, Number(totalDays) || 1);
    const totalRent = venue.totalPricePerDay * days;
    const requiredAdvance = venue.advanceAmountRequired;
    const advancePaid = Number(paidAmount) || requiredAdvance;
    const balanceDue = Math.max(0, totalRent - advancePaid);

    // Generate unique human-readable booking code
    const year = new Date().getFullYear();
    const randomHex = Math.floor(1000 + Math.random() * 9000);
    const bookingNumber = `KLM-${year}-${randomHex}`;

    const isOnline = ['Razorpay', 'Online', 'UPI'].includes(paymentMode);
    const userRole = (req.user?.role?.name || req.user?.role || '').toLowerCase();
    const isStaffCounter = isStaffRequest(req) || ['admin', 'superadmin', 'staff', 'counter', 'counter staff', 'clerk', 'manager'].includes(userRole);
    const isCashPending = paymentMode === 'Cash' && !isStaffCounter;

    // A devotee paying anything other than cash-at-counter must pay the advance through
    // a real Razorpay order; staff recording counter collections are trusted.
    let verifiedPayment = null;
    if (!isStaffCounter && paymentMode !== 'Cash') {
      if (advancePaid < requiredAdvance || advancePaid > totalRent) {
        return res.status(400).json({
          success: false,
          message: `Advance must be between ₹${requiredAdvance} and ₹${totalRent}.`,
        });
      }
      try {
        verifiedPayment = await confirmOrderPayment({
          orderId: razorpayOrderId,
          expectedAmount: advancePaid,
          paymentId: razorpayPaymentId,
          signature: razorpaySignature,
        });
      } catch (err) {
        return sendPaymentError(res, err);
      }
    }
    const advanceTxnId = verifiedPayment ? verifiedPayment.paymentId : transactionId;

    const actualAdvancePaid = isCashPending ? 0 : advancePaid;
    const actualBalanceDue = isCashPending ? totalRent : balanceDue;
    const finalPaymentStatus = isCashPending ? 'pending_cash' : (actualBalanceDue === 0 ? 'fully_paid' : 'advance_paid');
    const finalBookingStatus = isCashPending ? 'pending_cash' : 'confirmed';

    // Generate Base64 QR Code ONLY IF PAYMENT IS VERIFIED / ONLINE / STAFF-COLLECTED
    let qrCodeData = null;
    if (!isCashPending) {
      const qrPayload = JSON.stringify({
        code: bookingNumber,
        venue: venue.name,
        devotee: devoteeName,
        phone: devoteePhone,
        event: eventType,
        date: start.toISOString().split('T')[0],
        slot: slot || 'full_day',
        advancePaid: actualAdvancePaid,
        balanceDue: actualBalanceDue,
      });
      qrCodeData = await QRCode.toDataURL(qrPayload, {
        errorCorrectionLevel: 'H',
        margin: 2,
        width: 256,
        color: { dark: '#652D27', light: '#FFFFFF' },
      });
    }

    const collectorName = isOnline
      ? 'Devotee Online Gateway'
      : (isStaffCounter ? `${req.user?.firstName || 'Counter Staff'} ${req.user?.lastName || ''}`.trim() : 'Pending Temple Counter Collection');

    // Create Function Booking
    const booking = await FunctionBooking.create({
      bookingNumber,
      templeId: venue.templeId,
      venueId: venue._id,
      venueName: venue.name,
      devoteeId: req.user?._id || undefined,
      devoteeName: devoteeName.trim(),
      devoteePhone: devoteePhone.trim(),
      devoteeEmail: devoteeEmail?.trim() || '',
      devoteeAddress: devoteeAddress?.trim() || '',
      eventType: eventType.trim(),
      eventTitle: eventTitle || `${eventType} - ${primaryPersons || devoteeName}`,
      primaryPersons: primaryPersons?.trim() || devoteeName.trim(),
      guestCount: Number(guestCount) || 100,
      startDate: start,
      endDate: end,
      slot: slot || 'full_day',
      slotTimings: slotTimings || '06:00 AM - 06:00 AM',
      totalDays: days,
      totalAmount: totalRent,
      advancePaid: actualAdvancePaid,
      cautionDeposit: venue.cautionDeposit || 0,
      cleaningFee: venue.cleaningFee || 0,
      balanceDue: actualBalanceDue,
      paymentStatus: finalPaymentStatus,
      paymentMode: paymentMode || 'Razorpay',
      advancePayment: {
        amount: actualAdvancePaid,
        mode: paymentMode || 'Razorpay',
        transactionId: isCashPending ? `PENDING-CASH-${Date.now()}` : (advanceTxnId || `TXN-ADV-${Date.now()}`),
        paidAt: isCashPending ? undefined : new Date(),
        collectedByName: collectorName,
        collectedById: isStaffCounter ? req.user?._id : undefined,
      },
      bookingStatus: finalBookingStatus,
      qrCodeData: qrCodeData || '',
      bookingChannel: bookingChannel || (isStaffCounter ? 'Counter POS' : 'Mobile App'),
      bookedByUserId: req.user?._id || undefined,
      specialRequests: specialRequests || '',
    });

    // Create Payment record & Income only if money was actually paid
    if (!isCashPending && actualAdvancePaid > 0) {
      await Payment.create({
        templeId: venue.templeId,
        userId: req.user?._id || undefined,
        amount: actualAdvancePaid,
        method: paymentMode || 'Online',
        status: 'captured',
        referenceModel: 'FunctionBooking',
        referenceId: booking._id,
        razorpayPaymentId: advanceTxnId || undefined,
        razorpayOrderId: verifiedPayment ? verifiedPayment.orderId : undefined,
      });

      // Record in Income Ledgers so advance revenue reflects in reports
      await Income.create({
        templeId: venue.templeId,
        category: 'Function & Kalyana Mandapam Rent',
        amount: actualAdvancePaid,
        description: `Advance paid for ${eventType} (${bookingNumber}) by ${devoteeName}`,
        sourceName: devoteeName,
        date: new Date(),
        paymentMethod: ['Cash', 'UPI'].includes(paymentMode) ? paymentMode : 'Bank Transfer',
        recordedBy: req.user?._id || venue.createdBy || venue.templeId,
      });

      emitLiveUpdate('revenue', { action: 'new_sale', amount: actualAdvancePaid, source: 'Function Booking' });
    }

    emitLiveUpdate('function_bookings', { action: 'created', booking });

    res.status(201).json({
      success: true,
      message: isCashPending
        ? `Booking reserved. Please pay advance of ₹${advancePaid.toLocaleString('en-IN')} at the temple counter to receive your entry pass.`
        : `Function booking ${bookingNumber} confirmed successfully. Advance received: ₹${actualAdvancePaid.toLocaleString('en-IN')}`,
      data: booking,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ----------------------------------------------------
// BOOKINGS ROSTER, TELEMETRY & SETTLEMENTS
// ----------------------------------------------------

// GET /api/v1/function-bookings — List bookings with Role Scoping & Telemetry
exports.getBookings = async (req, res) => {
  try {
    const templeId = await getTempleId(req);
    const { period, status, paymentStatus, venueId, eventType, search } = req.query;

    const filter = {};
    if (templeId) filter.templeId = templeId;

    const userRole = req.user?.role?.name || req.user?.role;
    const isDevotee = userRole === 'Devotee' || req.user?.userType === 'devotee';

    if (isDevotee) {
      // Devotee only sees their own bookings
      filter.$or = [
        { devoteeId: req.user._id },
        { devoteePhone: req.user.phone },
      ];
    } else {
      // Staff / Admin / Accountant can filter by period, venue, status
      if (status && status !== 'All') filter.bookingStatus = status;
      if (paymentStatus && paymentStatus !== 'All') filter.paymentStatus = paymentStatus;
      if (venueId && venueId !== 'All') filter.venueId = venueId;
      if (eventType && eventType !== 'All') filter.eventType = eventType;

      if (period && period !== 'overall') {
        const now = new Date();
        let startDateFilter;
        if (period === 'day' || period === 'today') {
          startDateFilter = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        } else if (period === 'week') {
          startDateFilter = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
        } else if (period === 'month') {
          startDateFilter = new Date(now.getFullYear(), now.getMonth(), 1);
        }
        if (startDateFilter) {
          filter.createdAt = { $gte: startDateFilter };
        }
      }
    }

    if (search) {
      filter.$or = [
        { bookingNumber: { $regex: search, $options: 'i' } },
        { devoteeName: { $regex: search, $options: 'i' } },
        { devoteePhone: { $regex: search, $options: 'i' } },
        { primaryPersons: { $regex: search, $options: 'i' } },
      ];
    }

    const bookings = await FunctionBooking.find(filter).sort({ startDate: 1 });

    // Calculate live telemetry aggregates for Accountant & Admin
    let totalBookings = bookings.length;
    let totalContractValue = 0;
    let totalAdvanceCollected = 0;
    let totalBalancePending = 0;
    let totalBalanceCollected = 0;

    bookings.forEach((b) => {
      if (b.bookingStatus !== 'cancelled') {
        totalContractValue += b.totalAmount || 0;
        totalAdvanceCollected += b.advancePaid || 0;
        totalBalancePending += b.balanceDue || 0;
        if (b.balancePayment?.amount) {
          totalBalanceCollected += b.balancePayment.amount;
        }
      }
    });

    res.status(200).json({
      success: true,
      count: bookings.length,
      telemetry: {
        totalBookings,
        totalContractValue,
        totalAdvanceCollected,
        totalBalancePending,
        totalBalanceCollected,
        netRevenueRealized: totalAdvanceCollected + totalBalanceCollected,
      },
      data: bookings,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/v1/function-bookings/:id/settle-balance — Record Balance Payment
exports.recordBalancePayment = async (req, res) => {
  try {
    const { amount, paymentMode, transactionId, notes } = req.body;
    const booking = await FunctionBooking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.bookingStatus === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Cannot collect balance on a cancelled booking' });
    }

    const balanceAmount = Number(amount) || booking.balanceDue;
    if (balanceAmount <= 0) {
      return res.status(400).json({ success: false, message: 'No remaining balance due for this booking' });
    }

    const collectorName = `${req.user?.firstName || 'Accountant'} ${req.user?.lastName || ''}`.trim();

    booking.balancePayment = {
      amount: balanceAmount,
      mode: paymentMode || 'Cash',
      transactionId: transactionId || `TXN-BAL-${Date.now()}`,
      paidAt: new Date(),
      collectedByName: collectorName,
      collectedById: req.user?._id,
      notes: notes || 'Balance collected at temple office',
    };

    if (booking.paymentStatus === 'pending_cash') {
      booking.advancePaid = balanceAmount;
      booking.advancePayment = {
        amount: balanceAmount,
        mode: paymentMode || 'Cash',
        transactionId: transactionId || `TXN-ADV-${Date.now()}`,
        paidAt: new Date(),
        collectedByName: collectorName,
        collectedById: req.user?._id,
      };
    } else {
      booking.advancePaid = (booking.advancePaid || 0) + balanceAmount;
    }

    booking.balanceDue = Math.max(0, booking.totalAmount - booking.advancePaid);
    booking.bookingStatus = 'confirmed';
    if (booking.balanceDue === 0) {
      booking.paymentStatus = 'fully_paid';
    } else {
      booking.paymentStatus = 'advance_paid';
    }

    // Generate QR Code if not previously generated
    if (!booking.qrCodeData) {
      const qrPayload = JSON.stringify({
        code: booking.bookingNumber,
        venue: booking.venueName,
        devotee: booking.devoteeName,
        phone: booking.devoteePhone,
        event: booking.eventType,
        date: booking.startDate ? new Date(booking.startDate).toISOString().split('T')[0] : '',
        slot: booking.slot || 'full_day',
        balanceDue: booking.balanceDue,
      });
      booking.qrCodeData = await QRCode.toDataURL(qrPayload, {
        errorCorrectionLevel: 'H',
        margin: 2,
        width: 256,
        color: { dark: '#652D27', light: '#FFFFFF' },
      });
    }

    await booking.save();

    // Record Payment
    await Payment.create({
      templeId: booking.templeId,
      userId: req.user?._id,
      amount: balanceAmount,
      method: paymentMode || 'Cash',
      status: 'captured',
      referenceModel: 'FunctionBooking',
      referenceId: booking._id,
    });

    // Record Income ledger
    await Income.create({
      templeId: booking.templeId,
      category: 'Function & Kalyana Mandapam Rent - Balance Settlement',
      amount: balanceAmount,
      description: `Final balance settlement for ${booking.bookingNumber} (${booking.eventType}) by ${booking.devoteeName}`,
      sourceName: booking.devoteeName,
      date: new Date(),
      paymentMethod: ['Cash', 'UPI'].includes(paymentMode) ? paymentMode : 'Bank Transfer',
      recordedBy: req.user?._id || booking.templeId,
    });

    emitLiveUpdate('function_bookings', { action: 'balance_paid', booking });
    emitLiveUpdate('revenue', { action: 'balance_collected', amount: balanceAmount });

    res.status(200).json({
      success: true,
      message: `Balance payment of ₹${balanceAmount.toLocaleString('en-IN')} recorded successfully.`,
      data: booking,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/v1/function-bookings/:id/cancel — Cancel booking
exports.cancelBooking = async (req, res) => {
  try {
    const { reason } = req.body;
    const booking = await FunctionBooking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    booking.bookingStatus = 'cancelled';
    booking.cancellationReason = reason || 'Cancelled by user / temple administration';
    booking.cancelledAt = new Date();
    await booking.save();

    emitLiveUpdate('function_bookings', { action: 'cancelled', bookingId: booking._id });
    res.status(200).json({ success: true, message: 'Booking cancelled successfully', data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
