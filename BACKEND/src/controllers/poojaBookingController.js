const PoojaBooking = require('../models/PoojaBooking');
const Pooja = require('../models/Pooja');
const Receipt = require('../models/Receipt');
const Payment = require('../models/Payment');
const { emitLiveUpdate } = require('../utils/socketEmitter');
const { resolveTempleFilter, resolveTargetTempleId } = require('../services/financeService');
const crypto = require('crypto');
const QRCode = require('qrcode');
const { isStaffRequest, confirmOrderPayment, sendPaymentError } = require('../utils/razorpayGateway');

// Helper to format date YYYY-MM-DD in local/IST string
const formatDateYMD = (d) => {
  const dateObj = new Date(d);
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// @desc    Create a new pooja booking (Online via Razorpay or Pay at Temple Counter)
// @route   POST /api/v1/pooja-bookings
// @access  Public / Devotee Authenticated
exports.createBooking = async (req, res) => {
  try {
    const {
      poojaId,
      devoteeName,
      devoteePhone,
      devoteeGotra,
      devoteeNakshatra,
      devoteeRashi,
      sankalpamNames,
      familyMembers,
      paymentMode = 'Cash',
      startDate,
      razorpayPaymentId,
      razorpayOrderId,
      razorpaySignature,
      templeId,
    } = req.body;

    if (!poojaId || !devoteeName || !devoteePhone) {
      return res.status(400).json({ success: false, message: 'Pooja ID, Devotee Name, and Mobile Number are required.' });
    }

    const pooja = await Pooja.findById(poojaId);
    if (!pooja) {
      return res.status(404).json({ success: false, message: 'Pooja not found.' });
    }

    const targetTempleId = await resolveTargetTempleId(req, templeId || pooja.templeId);
    const totalDays = Math.max(Number(pooja.durationDays) || 1, 1);

    const bookingStartDate = startDate ? new Date(startDate) : new Date();
    bookingStartDate.setHours(0, 0, 0, 0);

    const bookingEndDate = new Date(bookingStartDate.getTime() + (totalDays - 1) * 86400000);
    bookingEndDate.setHours(23, 59, 59, 999);

    // Generate unique code e.g. PJ-628491
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const uniqueBookingCode = `PJ-${randomSuffix}`;

    // Generate daily attendance slots
    const dailyAttendance = [];
    for (let i = 1; i <= totalDays; i++) {
      const slotDate = new Date(bookingStartDate.getTime() + (i - 1) * 86400000);
      const dateStr = formatDateYMD(slotDate);
      const scheduleItem = pooja.scheduleBreakdown?.find((s) => s.dayNumber === i);
      const ritualName = scheduleItem?.ritualName || `${pooja.name} - Day ${i} Ritual`;
      const dailyToken = `PJQR-${uniqueBookingCode}-D${i}-${crypto.randomBytes(4).toString('hex')}`;

      dailyAttendance.push({
        dayNumber: i,
        date: dateStr,
        ritualName,
        status: 'pending',
        dailyQrCode: dailyToken,
      });
    }

    const isPaidOnline = paymentMode === 'Razorpay' || paymentMode === 'Online';

    // Devotee online payments must be a real, paid Razorpay order for the pooja price.
    // Staff recording a payment taken at the counter are trusted.
    let verifiedPayment = null;
    if (isPaidOnline && !isStaffRequest(req)) {
      try {
        verifiedPayment = await confirmOrderPayment({
          orderId: razorpayOrderId,
          expectedAmount: pooja.price,
          paymentId: razorpayPaymentId,
          signature: razorpaySignature,
        });
      } catch (err) {
        return sendPaymentError(res, err);
      }
    }

    const paymentStatus = isPaidOnline ? 'completed' : 'pending_counter_payment';
    const bookingStatus = isPaidOnline ? 'confirmed' : 'pending_cash';

    // Resolve sankalpam names from devotee and family members
    const cleanFamily = Array.isArray(familyMembers) ? familyMembers.filter((m) => m && m.name && m.name.trim()) : [];
    const resolvedSankalpam = Array.isArray(sankalpamNames) && sankalpamNames.length > 0
      ? sankalpamNames
      : [devoteeName.trim(), ...cleanFamily.map((m) => m.name.trim())];

    const booking = new PoojaBooking({
      templeId: targetTempleId,
      devoteeId: req.user?._id || null,
      devoteeName: devoteeName.trim(),
      devoteePhone: devoteePhone.trim(),
      devoteeGotra: devoteeGotra || '',
      devoteeNakshatra: devoteeNakshatra || '',
      devoteeRashi: devoteeRashi || '',
      maxAllowedPersons: pooja.maxAllowedPersons || 4,
      sankalpamNames: resolvedSankalpam,
      familyMembers: cleanFamily,
      poojaId: pooja._id,
      poojaName: pooja.name,
      deityName: pooja.deityName || '',
      duration: pooja.duration || 'Single Day',
      totalDays,
      startDate: bookingStartDate,
      endDate: bookingEndDate,
      timing: pooja.timing || `${pooja.startTime || '06:00 AM'} - ${pooja.endTime || '07:30 AM'}`,
      amount: pooja.price,
      paymentMode,
      paymentStatus,
      bookingStatus,
      uniqueBookingCode,
      dailyAttendance,
      prasadamIncluded: !!pooja.prasadamSubscription?.included,
      prasadamItems: pooja.prasadamSubscription?.items || [],
      prasadamStatus: pooja.prasadamSubscription?.included ? 'pending' : 'not_eligible',
    });

    if (isPaidOnline) {
      const receiptCount = await Receipt.countDocuments({ templeId: targetTempleId });
      const receiptNumber = `RCT-PJ-${String(receiptCount + 1).padStart(5, '0')}`;
      const receipt = await Receipt.create({
        templeId: targetTempleId,
        receiptNumber,
        issuedToName: devoteeName,
        issuedToPhone: devoteePhone,
        totalAmount: pooja.price,
        paymentMethod: paymentMode === 'Razorpay' ? 'Razorpay' : 'Online',
        items: [
          {
            itemType: 'Pooja',
            referenceId: pooja._id,
            description: `${pooja.name} (${pooja.duration})`,
            categoryName: 'Pooja',
            quantity: 1,
            price: pooja.price,
          },
        ],
      });

      const payment = await Payment.create({
        templeId: targetTempleId,
        receiptId: receipt._id,
        userId: req.user?._id,
        amount: pooja.price,
        method: paymentMode === 'Razorpay' ? 'Razorpay' : 'Online',
        status: 'captured',
        razorpayPaymentId: verifiedPayment ? verifiedPayment.paymentId : razorpayPaymentId,
        razorpayOrderId: verifiedPayment ? verifiedPayment.orderId : razorpayOrderId,
        referenceModel: 'Pooja',
        referenceId: booking._id,
      });

      booking.receiptNumber = receiptNumber;
      booking.receiptId = receipt._id;
      booking.paymentId = payment._id;
    }

    await booking.save();
    emitLiveUpdate(req, 'pooja_bookings', { type: 'POOJA_BOOKING_CREATED', data: booking });

    return res.status(201).json({
      success: true,
      message: isPaidOnline
        ? 'Pooja reserved successfully!'
        : 'Pooja booking created. Please submit cash at temple counter to activate your daily pass.',
      data: booking,
    });
  } catch (error) {
    console.error('createBooking error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error creating booking' });
  }
};

// @desc    Get devotee's personal pooja bookings with dynamic daily QR
// @route   GET /api/v1/pooja-bookings/my-bookings
// @access  Private (Devotee Auth)
exports.getMyBookings = async (req, res) => {
  try {
    const userPhone = req.user?.phone || req.user?.mobile;
    const query = {
      $or: [
        { devoteeId: req.user._id },
        ...(userPhone ? [{ devoteePhone: userPhone }] : []),
      ],
    };

    const bookings = await PoojaBooking.find(query)
      .populate('templeId', 'name location city logo')
      .populate('poojaId', 'images description scheduleBreakdown prasadamSubscription')
      .sort({ createdAt: -1 })
      .lean();

    const todayStr = formatDateYMD(new Date());

    const enriched = await Promise.all(
      bookings.map(async (b) => {
        const todaySlot = b.dailyAttendance?.find((d) => d.date === todayStr);
        const isConfirmed = b.bookingStatus === 'confirmed';
        const attendedDays = b.dailyAttendance?.filter((d) => d.status === 'attended').length || 0;

        let passStatus = 'upcoming';
        let activeQrCode = null;

        if (!isConfirmed) {
          passStatus = 'pending_cash';
        } else if (todaySlot) {
          if (todaySlot.status === 'attended') {
            passStatus = 'completed_today';
            activeQrCode = null; // Expire QR for today once scanned!
          } else {
            passStatus = 'active_today';
            activeQrCode = todaySlot.dailyQrCode;
          }
        } else {
          const todayDate = new Date();
          if (new Date(b.endDate) < todayDate) {
            passStatus = 'completed';
          } else if (new Date(b.startDate) > todayDate) {
            passStatus = 'upcoming';
          } else {
            passStatus = 'active_today';
          }
        }

        let activeQrImageData = null;
        if (activeQrCode) {
          try {
            activeQrImageData = await QRCode.toDataURL(activeQrCode, { width: 240, margin: 1 });
          } catch (qrErr) {
            console.warn('Failed to generate base64 QR:', qrErr);
          }
        }

        return {
          ...b,
          attendedDays,
          remainingDays: Math.max(b.totalDays - attendedDays, 0),
          todayDate: todayStr,
          todaySlot,
          passStatus,
          activeQrCode,
          activeQrImageData,
          canShowQr: isConfirmed && passStatus === 'active_today' && !!activeQrCode,
        };
      })
    );

    return res.status(200).json({ success: true, data: enriched });
  } catch (error) {
    console.error('getMyBookings error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get all pooja bookings for Admin, Accountant, & Counter
// @route   GET /api/v1/pooja-bookings
// @access  Private (Staff/Admin)
exports.getAllBookings = async (req, res) => {
  try {
    const { search = '', status, paymentMode, date, page = 1, limit = 50, templeId } = req.query;
    const query = { ...resolveTempleFilter(req, templeId) };

    if (search) {
      query.$or = [
        { devoteeName: { $regex: search, $options: 'i' } },
        { devoteePhone: { $regex: search, $options: 'i' } },
        { poojaName: { $regex: search, $options: 'i' } },
        { uniqueBookingCode: { $regex: search, $options: 'i' } },
      ];
    }

    if (status && status !== 'all') {
      query.bookingStatus = status;
    }

    if (paymentMode && paymentMode !== 'all') {
      query.paymentMode = paymentMode;
    }

    if (date) {
      const targetDate = new Date(date);
      const nextDay = new Date(targetDate.getTime() + 86400000);
      query.startDate = { $lte: nextDay };
      query.endDate = { $gte: targetDate };
    }

    const bookings = await PoojaBooking.find(query)
      .populate('cashCollectedBy', 'name role')
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))
      .lean();

    const totalCount = await PoojaBooking.countDocuments(query);

    // Summary calculations for ledger & audit
    const allMatching = await PoojaBooking.find(query).select('amount paymentMode paymentStatus bookingStatus').lean();
    let totalCollectedRevenue = 0;
    let cashRevenue = 0;
    let onlineRevenue = 0;
    let pendingCashAmount = 0;
    let activeSubscribersCount = 0;

    allMatching.forEach((b) => {
      if (b.paymentStatus === 'completed') {
        totalCollectedRevenue += b.amount || 0;
        if (b.paymentMode === 'Cash') cashRevenue += b.amount || 0;
        else onlineRevenue += b.amount || 0;
      } else if (b.bookingStatus === 'pending_cash') {
        pendingCashAmount += b.amount || 0;
      }
      if (b.bookingStatus === 'confirmed') {
        activeSubscribersCount += 1;
      }
    });

    return res.status(200).json({
      success: true,
      data: bookings,
      summary: {
        totalBookings: totalCount,
        activeSubscribers: activeSubscribersCount,
        totalCollectedRevenue,
        cashRevenue,
        onlineRevenue,
        pendingCashAmount,
      },
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / Number(limit)),
      },
    });
  } catch (error) {
    console.error('getAllBookings error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Collect cash at Counter and activate the Pooja Pass
// @route   POST /api/v1/pooja-bookings/collect-cash
// @access  Private (Counter / Admin / Accountant)
exports.collectCash = async (req, res) => {
  try {
    const { bookingId, uniqueBookingCode } = req.body;

    const query = bookingId ? { _id: bookingId } : { uniqueBookingCode };
    const booking = await PoojaBooking.findOne(query);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    if (booking.bookingStatus === 'confirmed' && booking.paymentStatus === 'completed') {
      return res.status(400).json({ success: false, message: 'Cash has already been collected and pass is already confirmed.' });
    }

    const receiptCount = await Receipt.countDocuments({ templeId: booking.templeId });
    const receiptNumber = `RCT-PJ-${String(receiptCount + 1).padStart(5, '0')}`;

    const receipt = await Receipt.create({
      templeId: booking.templeId,
      receiptNumber,
      issuedBy: req.user._id,
      issuedToName: booking.devoteeName,
      issuedToPhone: booking.devoteePhone,
      totalAmount: booking.amount,
      paymentMethod: 'Cash',
      items: [
        {
          itemType: 'Pooja',
          referenceId: booking.poojaId,
          description: `${booking.poojaName} (${booking.duration})`,
          categoryName: 'Pooja',
          quantity: 1,
          price: booking.amount,
        },
      ],
    });

    const payment = await Payment.create({
      templeId: booking.templeId,
      receiptId: receipt._id,
      userId: req.user._id,
      amount: booking.amount,
      method: 'Cash',
      status: 'captured',
      referenceModel: 'Pooja',
      referenceId: booking._id,
    });

    booking.paymentMode = 'Cash';
    booking.paymentStatus = 'completed';
    booking.bookingStatus = 'confirmed';
    booking.cashCollectedBy = req.user._id;
    booking.cashCollectedAt = new Date();
    booking.receiptNumber = receiptNumber;
    booking.receiptId = receipt._id;
    booking.paymentId = payment._id;

    await booking.save();
    emitLiveUpdate(req, 'pooja_bookings', { type: 'POOJA_CASH_COLLECTED', data: booking });

    return res.status(200).json({
      success: true,
      message: `Cash ₹${booking.amount} collected successfully! Pooja Pass is now active.`,
      data: booking,
    });
  } catch (error) {
    console.error('collectCash error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// @desc    Scan attendance at Temple Counter (Hardware USB scanner or Camera scan)
// @route   POST /api/v1/pooja-bookings/scan-attendance
// @access  Private (Counter Staff / Admin)
exports.scanAttendance = async (req, res) => {
  try {
    const { qrCode, code } = req.body;
    const inputToken = (qrCode || code || '').trim();

    if (!inputToken) {
      return res.status(400).json({ success: false, message: 'Please provide a valid QR code or Booking Code.' });
    }

    const todayStr = formatDateYMD(new Date());

    // Locate booking either by dailyQrCode or by uniqueBookingCode
    let booking = await PoojaBooking.findOne({
      $or: [
        { 'dailyAttendance.dailyQrCode': inputToken },
        { uniqueBookingCode: inputToken },
      ],
    }).populate('poojaId', 'name deityName duration');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'No valid Pooja Pass found matching this QR or code.' });
    }

    if (booking.bookingStatus === 'pending_cash') {
      return res.status(400).json({
        success: false,
        message: `Pass is not active. Devotee must submit ₹${booking.amount} cash at counter first.`,
        bookingCode: booking.uniqueBookingCode,
        devoteeName: booking.devoteeName,
        amountDue: booking.amount,
      });
    }

    if (booking.bookingStatus === 'cancelled') {
      return res.status(400).json({ success: false, message: 'This Pooja booking has been cancelled.' });
    }

    // Verify today's slot
    const slotIndex = booking.dailyAttendance.findIndex((d) => d.date === todayStr);

    if (slotIndex === -1) {
      // Check if start date is in the future
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      if (new Date(booking.startDate) > now) {
        return res.status(400).json({
          success: false,
          message: `Pooja has not started yet. Valid from ${formatDateYMD(booking.startDate)}. QR generates only on pooja start date.`,
        });
      }
      return res.status(400).json({
        success: false,
        message: `Pooja duration expired on ${formatDateYMD(booking.endDate)}.`,
      });
    }

    const currentSlot = booking.dailyAttendance[slotIndex];

    if (currentSlot.status === 'attended') {
      return res.status(400).json({
        success: false,
        message: `Attendance already marked today at ${currentSlot.attendedAt ? new Date(currentSlot.attendedAt).toLocaleTimeString() : 'earlier'}. QR code has expired for today.`,
        alreadyAttended: true,
        devoteeName: booking.devoteeName,
        dayNumber: currentSlot.dayNumber,
        totalDays: booking.totalDays,
      });
    }

    // Mark attended for today!
    booking.dailyAttendance[slotIndex].status = 'attended';
    booking.dailyAttendance[slotIndex].attendedAt = new Date();
    booking.dailyAttendance[slotIndex].scannedBy = req.user._id;

    // Check if all days are attended to mark completed
    const attendedCount = booking.dailyAttendance.filter((d) => d.status === 'attended').length;
    if (attendedCount >= booking.totalDays) {
      booking.bookingStatus = 'completed';
    }

    await booking.save();
    emitLiveUpdate(req, 'pooja_bookings', {
      type: 'POOJA_ATTENDANCE_RECORDED',
      data: {
        bookingId: booking._id,
        devoteeName: booking.devoteeName,
        dayNumber: currentSlot.dayNumber,
        attendedAt: new Date(),
      },
    });

    return res.status(200).json({
      success: true,
      message: `Attendance marked successfully for Day ${currentSlot.dayNumber} of ${booking.totalDays}! Completed Today.`,
      data: {
        devoteeName: booking.devoteeName,
        poojaName: booking.poojaName,
        dayNumber: currentSlot.dayNumber,
        totalDays: booking.totalDays,
        ritualName: currentSlot.ritualName,
        attendedAt: new Date(),
        attendedDays: attendedCount,
        remainingDays: Math.max(booking.totalDays - attendedCount, 0),
        status: 'Completed Today',
      },
    });
  } catch (error) {
    console.error('scanAttendance error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};
