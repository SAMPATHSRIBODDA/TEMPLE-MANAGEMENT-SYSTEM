const Donation = require('../models/Donation');
const Payment = require('../models/Payment');
const Receipt = require('../models/Receipt');
const Temple = require('../models/Temple');
const mongoose = require('mongoose');
const { resolveTempleFilter, resolveTargetTempleId } = require('../services/financeService');
const { emitLiveUpdate } = require('../utils/socketEmitter');
const whatsappCloudService = require('../services/whatsappCloudService');
const { createOrder, confirmOrderPayment, sendPaymentError } = require('../utils/razorpayGateway');

// Default Master Donation Categories & Schemes
const DEFAULT_CATEGORIES = [
  { id: '1', name: 'Sri Venkateswara Nitya Annadanam', category: 'Annadanam', minAmount: 100, taxExempt: true },
  { id: '2', name: 'Sri Venkateswara Gosamrakshana (Goshala)', category: 'Goshala', minAmount: 200, taxExempt: true },
  { id: '3', name: 'Temple Renovation & Sannidhi Nirmana', category: 'Renovation', minAmount: 500, taxExempt: true },
  { id: '4', name: 'Sri Venkateswara Pranadanam Trust', category: 'General Hundi', minAmount: 500, taxExempt: true },
  { id: '5', name: 'Veda Pathashala & Vidya Daanam', category: 'Education', minAmount: 250, taxExempt: true },
  { id: '6', name: 'General Sacred Hundi Offering', category: 'Hundi', minAmount: 10, taxExempt: false },
  { id: '7', name: 'Saswatha Nitya Pooja Fund', category: 'Rituals', minAmount: 1000, taxExempt: true },
];

/**
 * Generate formatted unique receipt number
 */
const generateReceiptNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `RCT-DON-${datePart}-${randomPart}`;
};

// @desc    Get master donation categories & schemes
// @route   GET /api/v1/donations/categories
// @access  Public
exports.getDonationCategories = async (req, res) => {
  try {
    const targetTempleId = await resolveTargetTempleId(req, req.query.templeId);
    let temple = null;

    if (targetTempleId) {
      temple = await Temple.findById(targetTempleId);
    } else {
      temple = await Temple.findOne();
    }

    if (temple) {
      // If temple has no donationSchemes initialized, initialize from DEFAULT_CATEGORIES so admin can edit them
      if (!Array.isArray(temple.donationSchemes) || temple.donationSchemes.length === 0) {
        temple.donationSchemes = DEFAULT_CATEGORIES.map((cat) => ({
          id: cat.id,
          name: cat.name,
          category: cat.category,
          minAmount: cat.minAmount,
          taxExempt: cat.taxExempt,
          description: cat.name,
          isActive: true,
        }));
        await temple.save();
      }

      // Return ONLY the active schemes configured for this temple by admin
      const activeSchemes = temple.donationSchemes.filter((s) => s.isActive !== false);
      return res.status(200).json({
        success: true,
        data: activeSchemes,
      });
    }

    return res.status(200).json({
      success: true,
      data: DEFAULT_CATEGORIES,
    });
  } catch (error) {
    console.error('getDonationCategories error:', error);
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Get all donations with source, payment mode & collector details
// @route   GET /api/v1/donations
// @access  Private
exports.getDonations = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      templeId,
      source,
      paymentMethod,
      startDate,
      endDate,
    } = req.query;

    const query = { ...resolveTempleFilter(req, templeId) };

    if (search) {
      query.$or = [
        { donorName: { $regex: search, $options: 'i' } },
        { donorPhone: { $regex: search, $options: 'i' } },
        { donorEmail: { $regex: search, $options: 'i' } },
        { donationCategory: { $regex: search, $options: 'i' } },
        { receiptNumber: { $regex: search, $options: 'i' } },
        { submittedTo: { $regex: search, $options: 'i' } },
        { gotra: { $regex: search, $options: 'i' } },
        { panNumber: { $regex: search, $options: 'i' } },
      ];
    }

    if (source && source !== 'All') {
      query.source = source;
    }

    if (paymentMethod && paymentMethod !== 'All') {
      query.paymentMethod = paymentMethod;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const donations = await Donation.find(query)
      .populate('templeId', 'name profileImage address phone email')
      .populate('collectedBy.userId', 'name role')
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))
      .lean();

    const count = await Donation.countDocuments(query);

    // Aggregate summary metrics
    const stats = await Donation.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$amount' },
          cashTotal: {
            $sum: { $cond: [{ $eq: ['$paymentMethod', 'Cash'] }, '$amount', 0] },
          },
          onlineTotal: {
            $sum: {
              $cond: [
                { $in: ['$paymentMethod', ['Online', 'Razorpay', 'UPI', 'Card', 'Bank Transfer']] },
                '$amount',
                0,
              ],
            },
          },
        },
      },
    ]);

    const totalRevenue = stats[0]?.totalAmount || 0;
    const cashRevenue = stats[0]?.cashTotal || 0;
    const onlineRevenue = stats[0]?.onlineTotal || 0;

    return res.status(200).json({
      success: true,
      data: donations,
      summary: {
        totalAmount: totalRevenue,
        cashTotal: cashRevenue,
        onlineTotal: onlineRevenue,
        count,
      },
      pagination: {
        total: count,
        page: Number(page),
        pages: Math.ceil(count / Number(limit)),
        limit: Number(limit),
      },
    });
  } catch (error) {
    console.error('getDonations error:', error);
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Get devotee's personal donation history (Mobile App)
// @route   GET /api/v1/donations/my-history
// @access  Private / Public with phone query
exports.getMyDonations = async (req, res) => {
  try {
    const userPhone = req.user?.phone || req.query.phone;
    const userEmail = req.user?.email || req.query.email;

    if (!userPhone && !userEmail && !req.user?._id) {
      return res.status(200).json({ success: true, data: [] });
    }

    const orConditions = [];
    if (userPhone) orConditions.push({ donorPhone: userPhone });
    if (userEmail) orConditions.push({ donorEmail: userEmail });
    if (req.user?._id) orConditions.push({ 'collectedBy.userId': req.user._id });

    const query = {
      $or: orConditions,
      status: 'completed',
    };

    if (req.query.templeId) {
      query.templeId = req.query.templeId;
    }

    const donations = await Donation.find(query)
      .populate('templeId', 'name profileImage address phone email taxId')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: donations,
    });
  } catch (error) {
    console.error('getMyDonations error:', error);
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Get single donation by ID or receipt number
// @route   GET /api/v1/donations/:id
// @access  Public
exports.getDonationById = async (req, res) => {
  try {
    const param = req.params.id;
    const query = mongoose.Types.ObjectId.isValid(param)
      ? { _id: param }
      : { receiptNumber: param };

    const donation = await Donation.findOne(query)
      .populate('templeId', 'name profileImage bannerImage address phone emergencyPhone email helpDeskEmail taxId')
      .lean();

    if (!donation) {
      return res.status(404).json({ success: false, message: 'Donation receipt not found' });
    }

    return res.status(200).json({ success: true, data: donation });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

// @desc    Create new donation (Counter Staff / Accountant Desk)
// @route   POST /api/v1/donations
// @access  Private / Optional Protect
exports.createDonation = async (req, res) => {
  try {
    const targetTempleId = await resolveTargetTempleId(req, req.body.templeId);
    if (!targetTempleId) {
      return res.status(400).json({ success: false, message: 'No active temple found' });
    }

    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Donation amount must be greater than 0' });
    }

    const temple = await Temple.findById(targetTempleId);
    const receiptNumber = generateReceiptNumber();

    // Determine role and collector info
    let collectorName = 'Counter Staff';
    let collectorRole = 'Counter Staff';
    let collectorUserId = null;

    if (req.user) {
      collectorName = req.user.name || `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || 'Staff';
      collectorRole = req.user.role?.name || req.user.role || req.user.backendRole || 'Staff';
      collectorUserId = req.user._id;
    }

    const source = req.body.source || (collectorRole === 'Accountant' ? 'Accountant Desk' : 'Counter Staff');
    const paymentMethod = req.body.paymentMethod || 'Cash';
    const submittedTo = req.body.submittedTo || 'Main Temple Treasury Vault';

    const donationData = {
      templeId: targetTempleId,
      donorName: (req.body.donorName || 'Anonymous Devotee').trim(),
      donorPhone: (req.body.donorPhone || '').trim(),
      donorEmail: (req.body.donorEmail || '').trim(),
      gotra: (req.body.gotra || '').trim(),
      nakshatra: (req.body.nakshatra || '').trim(),
      panNumber: (req.body.panNumber || '').trim().toUpperCase(),
      address: (req.body.address || '').trim(),
      sankalpam: (req.body.sankalpam || '').trim(),
      amount,
      donationCategory: (req.body.donationCategory || 'General Hundi Offering').trim(),
      paymentMethod,
      transactionId: req.body.transactionId || `TXN-${Date.now()}`,
      receiptNumber,
      receiptIssued: true,
      taxExempt: req.body.taxExempt !== false,
      source,
      collectedBy: {
        userId: collectorUserId,
        name: collectorName,
        role: collectorRole,
      },
      submittedTo,
      status: 'completed',
    };

    const donation = await Donation.create(donationData);

    // Create official Receipt record
    const receipt = new Receipt({
      templeId: targetTempleId,
      receiptNumber,
      issuedBy: collectorUserId || targetTempleId,
      issuedToName: donationData.donorName,
      issuedToPhone: donationData.donorPhone,
      totalAmount: amount,
      paymentMethod,
      items: [
        {
          itemType: 'Donation',
          referenceId: donation._id,
          categoryName: donationData.donationCategory,
          price: amount,
          quantity: 1,
        },
      ],
    });
    await receipt.save();

    // Record in Payment ledger
    const payment = new Payment({
      templeId: targetTempleId,
      receiptId: receipt._id,
      amount,
      method: paymentMethod === 'Online' || paymentMethod === 'Razorpay' ? 'UPI' : paymentMethod,
      status: 'captured',
      referenceModel: 'Donation',
      referenceId: donation._id,
    });
    await payment.save();

    // Trigger WhatsApp Cloud API receipt if phone is provided
    let whatsAppResult = null;
    if (donationData.donorPhone) {
      try {
        whatsAppResult = await whatsappCloudService.sendDonationReceipt({
          to: donationData.donorPhone,
          templeName: temple?.name || 'TIRTHA Sacred Sanctuary',
          donorName: donationData.donorName,
          amount,
          receiptNumber,
          category: donationData.donationCategory,
          paymentMethod,
          panNumber: donationData.panNumber,
          sankalpam: donationData.sankalpam,
          submittedTo,
        });

        if (whatsAppResult?.success) {
          await Donation.findByIdAndUpdate(donation._id, {
            whatsAppReceiptStatus: {
              sent: true,
              sentAt: new Date(),
              messageId: whatsAppResult.messageId,
              recipientPhone: donationData.donorPhone,
            },
          });
        }
      } catch (err) {
        console.warn('WhatsApp receipt dispatch error:', err.message);
      }
    }

    emitLiveUpdate(req, 'donations', { type: 'DONATION_RECORDED', donationId: donation._id });
    emitLiveUpdate(req, 'dashboard', { type: 'REVENUE_UPDATED' });

    return res.status(201).json({
      success: true,
      data: donation,
      receiptNumber,
      whatsAppSent: !!whatsAppResult?.success,
    });
  } catch (error) {
    console.error('createDonation error:', error);
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

// @desc    Create Razorpay Order for Mobile App Online Donation
// @route   POST /api/v1/donations/razorpay-order
// @access  Public / Devotee Authenticated
exports.createRazorpayDonationOrder = async (req, res) => {
  try {
    const targetTempleId = await resolveTargetTempleId(req, req.body.templeId);
    if (!targetTempleId) {
      return res.status(400).json({ success: false, message: 'Temple not found' });
    }

    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount < 1) {
      return res.status(400).json({ success: false, message: 'Amount must be at least ₹1' });
    }

    const temple = await Temple.findById(targetTempleId).lean();
    const order = await createOrder({
      amount,
      receipt: `don_${Date.now()}`,
      notes: { purpose: 'donation', templeId: String(targetTempleId) },
    });
    const orderId = order.id;

    // Create a pending donation entry
    const pendingDonation = new Donation({
      templeId: targetTempleId,
      donorName: (req.body.donorName || 'Devotee').trim(),
      donorPhone: (req.body.donorPhone || '').trim(),
      donorEmail: (req.body.donorEmail || '').trim(),
      gotra: (req.body.gotra || '').trim(),
      nakshatra: (req.body.nakshatra || '').trim(),
      panNumber: (req.body.panNumber || '').trim().toUpperCase(),
      address: (req.body.address || '').trim(),
      sankalpam: (req.body.sankalpam || '').trim(),
      amount,
      donationCategory: (req.body.donationCategory || 'Online E-Hundi').trim(),
      paymentMethod: 'Razorpay',
      razorpayOrderId: orderId,
      source: 'Mobile App',
      status: 'pending',
      receiptIssued: false,
    });

    await pendingDonation.save();

    return res.status(200).json({
      success: true,
      orderId,
      keyId: process.env.RAZORPAY_KEY_ID,
      amount: order.amount, // Amount in paise
      currency: 'INR',
      donationId: pendingDonation._id,
      templeName: temple?.name || 'TIRTHA Sanctuary',
      templeLogo: temple?.profileImage || null,
    });
  } catch (error) {
    console.error('createRazorpayDonationOrder error:', error);
    return sendPaymentError(res, error);
  }
};

// @desc    Verify Razorpay Payment & Generate Official Receipt
// @route   POST /api/v1/donations/verify-payment
// @access  Public / Devotee Authenticated
exports.verifyRazorpayDonation = async (req, res) => {
  try {
    const {
      donationId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    } = req.body;

    let donation = await Donation.findById(donationId);
    if (!donation && razorpayOrderId) {
      donation = await Donation.findOne({ razorpayOrderId });
    }

    if (!donation) {
      return res.status(404).json({ success: false, message: 'Donation order not found' });
    }

    if (razorpayOrderId && donation.razorpayOrderId !== razorpayOrderId) {
      return res.status(400).json({ success: false, message: 'Payment does not belong to this donation.' });
    }

    if (donation.status === 'completed') {
      const confirmedTemple = await Temple.findById(donation.templeId).lean();
      return res.status(200).json({
        success: true,
        message: 'Donation already confirmed.',
        data: {
          donationId: donation._id,
          receiptNumber: donation.receiptNumber,
          amount: donation.amount,
          donorName: donation.donorName,
          donorPhone: donation.donorPhone,
          gotra: donation.gotra,
          panNumber: donation.panNumber,
          donationCategory: donation.donationCategory,
          paymentMethod: 'Razorpay / Online',
          transactionId: donation.transactionId,
          date: donation.createdAt,
          templeName: confirmedTemple?.name,
          templeAddress: confirmedTemple?.address,
          templeLogo: confirmedTemple?.profileImage,
          taxId: confirmedTemple?.taxId,
        },
      });
    }

    // Confirm with Razorpay that this order was actually paid for the donation amount
    let confirmed;
    try {
      confirmed = await confirmOrderPayment({
        orderId: donation.razorpayOrderId,
        expectedAmount: donation.amount,
        paymentId: razorpayPaymentId,
        signature: razorpaySignature,
      });
    } catch (err) {
      return sendPaymentError(res, err);
    }

    const receiptNumber = generateReceiptNumber();
    const finalPaymentId = confirmed.paymentId;

    donation.status = 'completed';
    donation.receiptIssued = true;
    donation.receiptNumber = receiptNumber;
    donation.razorpayPaymentId = finalPaymentId;
    donation.transactionId = finalPaymentId;
    donation.razorpaySignature = razorpaySignature || '';
    await donation.save();

    // Official Receipt
    const receipt = new Receipt({
      templeId: donation.templeId,
      receiptNumber,
      issuedToName: donation.donorName,
      issuedToPhone: donation.donorPhone,
      totalAmount: donation.amount,
      paymentMethod: 'Online',
      items: [
        {
          itemType: 'Donation',
          referenceId: donation._id,
          categoryName: donation.donationCategory,
          price: donation.amount,
          quantity: 1,
        },
      ],
    });
    await receipt.save();

    // Official Payment
    const payment = new Payment({
      templeId: donation.templeId,
      receiptId: receipt._id,
      amount: donation.amount,
      method: 'UPI',
      status: 'captured',
      razorpayOrderId: donation.razorpayOrderId,
      razorpayPaymentId: finalPaymentId,
      referenceModel: 'Donation',
      referenceId: donation._id,
    });
    await payment.save();

    const temple = await Temple.findById(donation.templeId).lean();

    // Trigger WhatsApp receipt dispatch
    let whatsAppSent = false;
    if (donation.donorPhone) {
      try {
        const waRes = await whatsappCloudService.sendDonationReceipt({
          to: donation.donorPhone,
          templeName: temple?.name || 'TIRTHA Sacred Sanctuary',
          donorName: donation.donorName,
          amount: donation.amount,
          receiptNumber,
          category: donation.donationCategory,
          paymentMethod: 'Razorpay / Online',
          panNumber: donation.panNumber,
          sankalpam: donation.sankalpam,
        });
        whatsAppSent = !!waRes?.success;

        if (whatsAppSent) {
          await Donation.findByIdAndUpdate(donation._id, {
            whatsAppReceiptStatus: {
              sent: true,
              sentAt: new Date(),
              messageId: waRes.messageId,
              recipientPhone: donation.donorPhone,
            },
          });
        }
      } catch (err) {
        console.warn('WhatsApp notification error:', err.message);
      }
    }

    emitLiveUpdate(req, 'donations', { type: 'DONATION_RECORDED', donationId: donation._id });
    emitLiveUpdate(req, 'dashboard', { type: 'REVENUE_UPDATED' });

    return res.status(200).json({
      success: true,
      message: 'Donation payment verified and official receipt generated.',
      data: {
        donationId: donation._id,
        receiptNumber,
        amount: donation.amount,
        donorName: donation.donorName,
        donorPhone: donation.donorPhone,
        gotra: donation.gotra,
        panNumber: donation.panNumber,
        donationCategory: donation.donationCategory,
        paymentMethod: 'Razorpay / Online',
        transactionId: finalPaymentId,
        date: donation.createdAt,
        templeName: temple?.name,
        templeAddress: temple?.address,
        templeLogo: temple?.profileImage,
        taxId: temple?.taxId,
        whatsAppSent,
      },
    });
  } catch (error) {
    console.error('verifyRazorpayDonation error:', error);
    return res.status(500).json({ success: false, message: 'Payment verification failed', error: error.message });
  }
};

// @desc    Delete donation
// @route   DELETE /api/v1/donations/:id
// @access  Private (Admin only)
exports.deleteDonation = async (req, res) => {
  try {
    const donation = await Donation.findOneAndDelete({
      _id: req.params.id,
      ...resolveTempleFilter(req),
    });
    if (!donation) {
      return res.status(404).json({ success: false, message: 'Donation not found' });
    }
    emitLiveUpdate(req, 'donations', { type: 'DONATION_DELETED' });
    return res.status(200).json({ success: true, data: {} });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Admin: Add or update donation scheme
// @route   POST /api/v1/donations/schemes/admin
// @access  Private (Temple Admin, Super Admin)
exports.addOrUpdateDonationScheme = async (req, res) => {
  try {
    const templeId = await resolveTargetTempleId(req, req.body?.templeId);
    if (!templeId) return res.status(400).json({ success: false, message: 'Temple ID required' });

    const schemeData = {
      id: req.body.id || `scheme_${Date.now()}`,
      name: req.body.name,
      category: req.body.category || 'General',
      minAmount: Number(req.body.minAmount) || 100,
      taxExempt: req.body.taxExempt !== false,
      description: req.body.description || req.body.name,
      isActive: req.body.isActive !== false,
    };

    if (!schemeData.name) {
      return res.status(400).json({ success: false, message: 'Scheme name is required' });
    }

    const temple = await Temple.findById(templeId);
    if (!temple) return res.status(404).json({ success: false, message: 'Temple not found' });

    if (!temple.donationSchemes) temple.donationSchemes = [];

    const existingIdx = temple.donationSchemes.findIndex((s) => s.id === schemeData.id);
    if (existingIdx >= 0) {
      temple.donationSchemes[existingIdx] = schemeData;
    } else {
      temple.donationSchemes.push(schemeData);
    }

    await temple.save();
    emitLiveUpdate(req, 'donations', { type: 'DONATION_SCHEMES_UPDATED', templeId });
    return res.status(200).json({ success: true, data: temple.donationSchemes });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Admin: Delete donation scheme
// @route   DELETE /api/v1/donations/schemes/admin/:id
// @access  Private (Temple Admin, Super Admin)
exports.deleteDonationScheme = async (req, res) => {
  try {
    const templeId = await resolveTargetTempleId(req, req.query?.templeId);
    if (!templeId) return res.status(400).json({ success: false, message: 'Temple ID required' });

    const temple = await Temple.findById(templeId);
    if (!temple) return res.status(404).json({ success: false, message: 'Temple not found' });

    temple.donationSchemes = (temple.donationSchemes || []).filter((s) => s.id !== req.params.id);
    await temple.save();
    emitLiveUpdate(req, 'donations', { type: 'DONATION_SCHEMES_DELETED', templeId });
    return res.status(200).json({ success: true, data: temple.donationSchemes });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};


// @desc    Get donations sorted by C++ Merge Sort algorithm
// @route   GET /api/v1/donations/optimized-sort
// @access  Private
exports.getDonationsSortedByCPP = async (req, res) => {
  try {
    const query = { ...resolveTempleFilter(req, req.query.templeId) };
    const donations = await Donation.find(query).exec();

    if (donations.length === 0) {
      return res.status(200).json({ success: true, data: [] });
    }

    return res.status(200).json({
      success: true,
      data: donations.sort((a, b) => b.amount - a.amount),
    });
  } catch (error) {
    console.error('getDonationsSortedByCPP error:', error);
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};
