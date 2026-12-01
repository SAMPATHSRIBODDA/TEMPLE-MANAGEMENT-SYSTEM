const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const Receipt = require('../models/Receipt');
const Payment = require('../models/Payment');
const { emitLiveUpdate } = require('../utils/socketEmitter');
const { resolveTargetTempleId } = require('../services/financeService');

exports.offlineSync = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const templeId = await resolveTargetTempleId(req, req.body?.templeId);
    if (!templeId) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: 'No temple associated with account' });
    }

    const rawTickets = Array.isArray(req.body?.tickets) ? req.body.tickets : [];
    const rawReceipts = Array.isArray(req.body?.receipts) ? req.body.receipts : [];

    let syncedTickets = 0;
    let syncedReceipts = 0;

    for (const t of rawTickets) {
      if (!t?.ticketNumber) continue;
      const existing = await Ticket.findOne({ ticketNumber: t.ticketNumber }).session(session);
      if (existing) continue;
      await Ticket.create([{
        templeId,
        ticketNumber: t.ticketNumber,
        ticketType: t.ticketType || t.name || 'Offline Ticket',
        sectionName: t.sectionName || 'General',
        price: Math.max(0, Number(t.price) || 0),
        adultCount: Math.max(0, Number(t.adultCount) || 1),
        childCount: Math.max(0, Number(t.childCount) || 0),
        validForDate: t.validForDate ? new Date(t.validForDate) : new Date(),
        slotTime: t.slotTime || undefined,
        qrCode: t.qrCode || `OFFLINE-QR-${t.ticketNumber}`,
        issuedTo: req.user._id,
        issuedBy: req.user._id,
        status: ['issued', 'used', 'cancelled', 'expired'].includes(t.status) ? t.status : 'issued',
      }], { session });
      syncedTickets += 1;
    }

    for (const r of rawReceipts) {
      const receiptNumber = r?.receiptNumber || `OFF-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
      const existing = await Receipt.findOne({ receiptNumber }).session(session);
      if (existing) continue;

      const items = Array.isArray(r?.items) && r.items.length > 0
        ? r.items.map((item) => ({
            itemType: ['Ticket', 'LadduOrder', 'Pooja', 'MonthlyPooja', 'Donation'].includes(item.itemType || item.type)
              ? (item.itemType || item.type)
              : 'Ticket',
            referenceId: mongoose.Types.ObjectId.isValid(item.referenceId)
              ? new mongoose.Types.ObjectId(item.referenceId)
              : new mongoose.Types.ObjectId(),
            description: item.description || item.name || 'Offline Item',
            categoryName: item.categoryName || 'General',
            quantity: Math.max(1, Number(item.quantity) || 1),
            price: Math.max(0, Number(item.price) || 0),
          }))
        : [{
            itemType: 'Ticket',
            referenceId: new mongoose.Types.ObjectId(),
            description: r?.description || 'Offline Transaction',
            categoryName: r?.categoryName || 'General',
            quantity: 1,
            price: Math.max(0, Number(r?.totalAmount) || 0),
          }];

      const totalAmount = Math.max(0, Number(r?.totalAmount) || items.reduce((s, it) => s + it.price * it.quantity, 0));
      const paymentMethod = ['Cash', 'UPI', 'Card'].includes(r?.paymentMethod) ? r.paymentMethod : 'Cash';

      const [createdReceipt] = await Receipt.create([{
        templeId,
        receiptNumber,
        issuedBy: req.user._id,
        issuedToName: r?.issuedToName,
        issuedToPhone: r?.issuedToPhone,
        totalAmount,
        paymentMethod,
        items,
        status: 'valid',
      }], { session });

      await Payment.create([{
        templeId,
        receiptId: createdReceipt._id,
        userId: req.user._id,
        amount: totalAmount,
        method: paymentMethod,
        status: 'captured',
        referenceModel: items[0].itemType,
        referenceId: items[0].referenceId,
      }], { session });

      syncedReceipts += 1;
    }

    await session.commitTransaction();
    session.endSession();
    emitLiveUpdate(req, 'sync', { type: 'OFFLINE_SYNCED', syncedTickets, syncedReceipts });
    emitLiveUpdate(req, 'transactions', { type: 'OFFLINE_SYNCED', syncedReceipts });

    return res.status(200).json({
      success: true,
      message: 'Offline data synchronized successfully',
      data: { syncedTickets, syncedReceipts },
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    return res.status(500).json({ success: false, message: 'Sync failed: ' + error.message });
  }
};
