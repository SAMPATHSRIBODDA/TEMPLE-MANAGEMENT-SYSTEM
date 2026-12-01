const Shift = require('../models/Shift');
const { emitLiveUpdate } = require('../utils/socketEmitter');
const { resolveTempleFilter } = require('../services/financeService');
const Receipt = require('../models/Receipt');
const mongoose = require('mongoose');

// Helper to calculate live totals for a given shift
const calculateShiftTotals = async (shift) => {
  const endTime = shift.endTime || new Date();
  
  // Find all valid receipts created by this user since the shift started, and before it ended
  const receipts = await Receipt.find({
    templeId: shift.templeId,
    issuedBy: shift.userId,
    status: 'valid',
    createdAt: { $gte: shift.startTime, $lte: endTime }
  });

  let systemCashSales = 0;
  let systemOnlineSales = 0;
  const categoryBreakdown = {};

  receipts.forEach(r => {
    if (r.paymentMethod === 'Cash') {
      systemCashSales += r.totalAmount;
    } else {
      systemOnlineSales += r.totalAmount;
    }

    r.items.forEach(item => {
      const cat = item.categoryName || item.itemType || 'Other';
      if (!categoryBreakdown[cat]) {
        categoryBreakdown[cat] = { cash: 0, online: 0 };
      }
      if (r.paymentMethod === 'Cash') {
        categoryBreakdown[cat].cash += (item.quantity * (item.price || 0));
      } else {
        categoryBreakdown[cat].online += (item.quantity * (item.price || 0));
      }
    });
  });

  return { systemCashSales, systemOnlineSales, categoryBreakdown };
};

exports.openShift = async (req, res) => {
  try {
    const { openingBalance } = req.body;
    
    // Check if user already has an open shift
    const existingShift = await Shift.findOne({
      templeId: req.user.templeId,
      userId: req.user._id,
      status: 'Open'
    });

    if (existingShift) {
      return res.status(400).json({ success: false, message: 'You already have an open shift.' });
    }

    const newShift = new Shift({
      templeId: req.user.templeId,
      userId: req.user._id,
      openingBalance: parseFloat(openingBalance) || 0
    });

    await newShift.save();
    emitLiveUpdate(req, 'shifts', { type: 'SHIFT_OPENED' });
    res.json({ success: true, data: newShift });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getCurrentShift = async (req, res) => {
  try {
    const shift = await Shift.findOne({
      templeId: req.user.templeId,
      userId: req.user._id,
      status: 'Open'
    });

    if (!shift) {
      return res.json({ success: true, data: null });
    }

    const totals = await calculateShiftTotals(shift);
    
    res.json({ 
      success: true, 
      data: {
        ...shift.toObject(),
        systemCashSales: totals.systemCashSales,
        systemOnlineSales: totals.systemOnlineSales,
        categoryBreakdown: totals.categoryBreakdown,
        expectedCash: shift.openingBalance + totals.systemCashSales
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.closeShift = async (req, res) => {
  try {
    const { physicalCashCounted, discrepancyReason } = req.body;
    
    const shift = await Shift.findOne({
      templeId: req.user.templeId,
      userId: req.user._id,
      status: 'Open'
    });

    if (!shift) {
      return res.status(404).json({ success: false, message: 'No open shift found.' });
    }

    const totals = await calculateShiftTotals(shift);
    
    shift.endTime = new Date();
    shift.status = 'Pending Verification';
    shift.systemCashSales = totals.systemCashSales;
    shift.systemOnlineSales = totals.systemOnlineSales;
    shift.categoryBreakdown = totals.categoryBreakdown;
    
    shift.physicalCashCounted = parseFloat(physicalCashCounted) || 0;
    
    const expectedCash = shift.openingBalance + shift.systemCashSales;
    shift.discrepancy = shift.physicalCashCounted - expectedCash;
    if (shift.discrepancy !== 0 && discrepancyReason) {
      shift.discrepancyReason = discrepancyReason;
    }

    await shift.save();
    emitLiveUpdate(req, 'shifts', { type: 'SHIFT_CLOSED' });
    res.json({ success: true, data: shift });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getDailySummary = async (req, res) => {
  try {
    const { date } = req.query; // format YYYY-MM-DD
    
    let startOfDay, endOfDay;
    if (date) {
      startOfDay = new Date(date);
      startOfDay.setHours(0,0,0,0);
      endOfDay = new Date(date);
      endOfDay.setHours(23,59,59,999);
    } else {
      startOfDay = new Date();
      startOfDay.setHours(0,0,0,0);
      endOfDay = new Date();
      endOfDay.setHours(23,59,59,999);
    }

    const shifts = await Shift.find({
      ...resolveTempleFilter(req, req.query.templeId),
      startTime: { $gte: startOfDay, $lte: endOfDay }
    }).populate('userId', 'firstName lastName email role').sort({ startTime: -1 });

    const summary = {
      totalShifts: shifts.length,
      totalExpectedCash: 0,
      totalPhysicalCash: 0,
      totalDiscrepancy: 0,
      totalOnline: 0,
      categoryBreakdown: {}
    };

    shifts.forEach(s => {
      if (s.status === 'Verified') {
        const expected = s.openingBalance + s.systemCashSales;
        summary.totalExpectedCash += expected;
        summary.totalPhysicalCash += s.physicalCashCounted;
        summary.totalDiscrepancy += s.discrepancy;
        summary.totalOnline += s.systemOnlineSales;
        
        // Aggregate category breakdown
        if (s.categoryBreakdown) {
          Object.entries(s.categoryBreakdown).forEach(([cat, amounts]) => {
            if (!summary.categoryBreakdown[cat]) {
              summary.categoryBreakdown[cat] = { cash: 0, online: 0 };
            }
            summary.categoryBreakdown[cat].cash += amounts.cash || 0;
            summary.categoryBreakdown[cat].online += amounts.online || 0;
          });
        }
      }
    });

    res.json({ success: true, data: shifts, summary });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getPendingShifts = async (req, res) => {
  try {
    const shifts = await Shift.find({
      ...resolveTempleFilter(req, req.query.templeId),
      status: 'Pending Verification'
    }).populate('userId', 'firstName lastName email role').sort({ endTime: -1 });

    res.json({ success: true, data: shifts });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.verifyShift = async (req, res) => {
  try {
    const shiftId = req.params.id;
    const shift = await Shift.findOne({ _id: shiftId, ...resolveTempleFilter(req) });

    if (!shift) {
      return res.status(404).json({ success: false, message: 'Shift not found.' });
    }

    shift.status = 'Verified';
    shift.isSettled = true;
    shift.settledAt = new Date();
    shift.settledToUserId = req.user._id;
    shift.settledToName = `${req.user.firstName || 'Admin'} ${req.user.lastName || ''}`.trim();
    shift.cashHandoverAmount = shift.physicalCashCounted || 0;
    if (req.body?.notes) shift.settlementNotes = req.body.notes;

    await shift.save();
    emitLiveUpdate(req, 'shifts', { type: 'SHIFT_VERIFIED', shiftId: shift._id });

    return res.json({ success: true, message: 'Shift verified and cash settled successfully.', data: shift });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

exports.getSettlementHistory = async (req, res) => {
  try {
    const { period = 'day', date } = req.query;
    const filter = { ...resolveTempleFilter(req, req.query.templeId) };

    const now = new Date();
    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const next = new Date(date);
      next.setDate(next.getDate() + 1);
      filter.startTime = { $gte: d, $lt: next };
    } else if (period === 'day') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      filter.startTime = { $gte: today };
    } else if (period === 'week') {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      weekAgo.setHours(0, 0, 0, 0);
      filter.startTime = { $gte: weekAgo };
    } else if (period === 'month') {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      filter.startTime = { $gte: monthStart };
    }
    // period === 'overall': no time restriction

    const shifts = await Shift.find(filter)
      .populate('userId', 'firstName lastName email role')
      .populate('settledToUserId', 'firstName lastName role')
      .sort({ startTime: -1 })
      .lean();

    return res.json({ success: true, data: shifts });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// =========================================================================
// COUNTER DAILY DAY-END CLOSING & AUDIT ENFORCEMENT
// =========================================================================

// GET /api/v1/shifts/unclosed-check — Detect unclosed shifts from previous dates
exports.checkUnclosedPreviousShifts = async (req, res) => {
  try {
    const templeFilter = resolveTempleFilter(req, req.query.templeId);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // Find any shift that is still Open but started BEFORE today
    const unclosedShifts = await Shift.find({
      ...templeFilter,
      status: 'Open',
      startTime: { $lt: startOfToday },
    })
      .populate('userId', 'firstName lastName email role')
      .sort({ startTime: 1 });

    const analyzed = [];
    for (const shift of unclosedShifts) {
      const totals = await calculateShiftTotals(shift);
      const shiftDate = new Date(shift.startTime).toISOString().split('T')[0];
      const staffName = shift.userId
        ? `${shift.userId.firstName || ''} ${shift.userId.lastName || ''}`.trim()
        : 'Counter Staff';

      analyzed.push({
        _id: shift._id,
        shiftDate,
        startTime: shift.startTime,
        userId: shift.userId,
        staffName,
        openingBalance: shift.openingBalance || 0,
        systemCashSales: totals.systemCashSales,
        systemOnlineSales: totals.systemOnlineSales,
        totalRevenue: (shift.openingBalance || 0) + totals.systemCashSales + totals.systemOnlineSales,
        expectedCash: (shift.openingBalance || 0) + totals.systemCashSales,
        categoryBreakdown: totals.categoryBreakdown,
      });
    }

    return res.json({
      success: true,
      hasUnclosed: analyzed.length > 0,
      unclosedCount: analyzed.length,
      data: analyzed,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// POST /api/v1/shifts/:id/force-close — Close & reconcile forgotten previous day shift
exports.forceCloseShift = async (req, res) => {
  try {
    const shiftId = req.params.id;
    const { physicalCashCounted, discrepancyReason, notes } = req.body;

    const shift = await Shift.findOne({ _id: shiftId, ...resolveTempleFilter(req) });
    if (!shift) {
      return res.status(404).json({ success: false, message: 'Shift not found.' });
    }

    const totals = await calculateShiftTotals(shift);
    shift.endTime = new Date();
    shift.systemCashSales = totals.systemCashSales;
    shift.systemOnlineSales = totals.systemOnlineSales;
    shift.categoryBreakdown = totals.categoryBreakdown;

    const finalCash =
      physicalCashCounted !== undefined && physicalCashCounted !== null
        ? parseFloat(physicalCashCounted)
        : totals.systemCashSales;

    shift.physicalCashCounted = finalCash;
    shift.discrepancy = finalCash - (shift.openingBalance + totals.systemCashSales);
    if (discrepancyReason) shift.discrepancyReason = discrepancyReason;

    // Directly verify and settle if closed by Accountant / Admin
    const userRole = (req.user?.role?.name || req.user?.role || '').toLowerCase();
    const isAdminOrAccountant = ['accountant', 'temple admin', 'super admin'].includes(userRole);

    if (isAdminOrAccountant) {
      shift.status = 'Verified';
      shift.isSettled = true;
      shift.settledAt = new Date();
      shift.settledToUserId = req.user._id;
      shift.settledToName = `${req.user.firstName || 'Accountant'} ${req.user.lastName || ''}`.trim();
      shift.cashHandoverAmount = finalCash;
      shift.settlementNotes = notes || 'Closed & verified during day-end reconciliation';
    } else {
      shift.status = 'Pending Verification';
    }

    await shift.save();
    emitLiveUpdate(req, 'shifts', { type: 'SHIFT_CLOSED', shiftId: shift._id });

    return res.json({
      success: true,
      message: 'Previous day shift closed and reconciled successfully.',
      data: shift,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// GET /api/v1/shifts/daily-closure-records — Historical Daily Closure Records Register
exports.getDailyDayCloseRecords = async (req, res) => {
  try {
    const { startDate, endDate, period = 'month' } = req.query;
    const filter = { ...resolveTempleFilter(req, req.query.templeId) };

    const now = new Date();
    if (startDate && endDate) {
      const s = new Date(startDate);
      s.setHours(0, 0, 0, 0);
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      filter.startTime = { $gte: s, $lte: e };
    } else if (period === 'month') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      filter.startTime = { $gte: startOfMonth };
    }

    const shifts = await Shift.find(filter)
      .populate('userId', 'firstName lastName email role')
      .populate('settledToUserId', 'firstName lastName role')
      .sort({ startTime: -1 })
      .lean();

    // Group records by calendar date
    const dailyMap = {};

    shifts.forEach((s) => {
      const dateKey = new Date(s.startTime).toISOString().split('T')[0];
      if (!dailyMap[dateKey]) {
        dailyMap[dateKey] = {
          date: dateKey,
          displayDate: new Date(s.startTime).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          totalShifts: 0,
          closedShifts: 0,
          unclosedShifts: 0,
          totalOpeningFloat: 0,
          totalCashSales: 0,
          totalOnlineSales: 0,
          grandTotal: 0,
          totalPhysicalCash: 0,
          totalDiscrepancy: 0,
          categoryBreakdown: {
            Tickets: { cash: 0, online: 0, total: 0 },
            Poojas: { cash: 0, online: 0, total: 0 },
            Donations: { cash: 0, online: 0, total: 0 },
            Halls: { cash: 0, online: 0, total: 0 },
            Laddu: { cash: 0, online: 0, total: 0 },
          },
          shifts: [],
        };
      }

      const day = dailyMap[dateKey];
      day.totalShifts += 1;
      if (s.status === 'Open') day.unclosedShifts += 1;
      else day.closedShifts += 1;

      day.totalOpeningFloat += s.openingBalance || 0;
      day.totalCashSales += s.systemCashSales || 0;
      day.totalOnlineSales += s.systemOnlineSales || 0;
      day.grandTotal += (s.systemCashSales || 0) + (s.systemOnlineSales || 0);
      day.totalPhysicalCash += s.physicalCashCounted || 0;
      day.totalDiscrepancy += s.discrepancy || 0;

      // Aggregate categories
      if (s.categoryBreakdown) {
        Object.entries(s.categoryBreakdown).forEach(([cat, amounts]) => {
          const catKey =
            cat.includes('Ticket') || cat.includes('Darshan')
              ? 'Tickets'
              : cat.includes('Pooja')
              ? 'Poojas'
              : cat.includes('Donation')
              ? 'Donations'
              : cat.includes('Hall')
              ? 'Halls'
              : cat.includes('Laddu')
              ? 'Laddu'
              : 'Tickets';

          if (!day.categoryBreakdown[catKey]) {
            day.categoryBreakdown[catKey] = { cash: 0, online: 0, total: 0 };
          }
          const c = (amounts && amounts.cash) || 0;
          const o = (amounts && amounts.online) || 0;
          day.categoryBreakdown[catKey].cash += c;
          day.categoryBreakdown[catKey].online += o;
          day.categoryBreakdown[catKey].total += c + o;
        });
      }

      day.shifts.push({
        _id: s._id,
        status: s.status,
        staffName: s.userId ? `${s.userId.firstName || ''} ${s.userId.lastName || ''}`.trim() : 'Staff',
        startTime: s.startTime,
        endTime: s.endTime,
        openingBalance: s.openingBalance || 0,
        systemCashSales: s.systemCashSales || 0,
        systemOnlineSales: s.systemOnlineSales || 0,
        physicalCashCounted: s.physicalCashCounted || 0,
        discrepancy: s.discrepancy || 0,
        isSettled: s.isSettled || false,
        settledToName: s.settledToName || '',
        categoryBreakdown: s.categoryBreakdown,
      });
    });

    const records = Object.values(dailyMap).sort((a, b) => b.date.localeCompare(a.date));

    return res.json({ success: true, count: records.length, data: records });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

