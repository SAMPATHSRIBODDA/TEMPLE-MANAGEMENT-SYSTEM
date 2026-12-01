const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Role = require('../models/Role');
const Subscription = require('../models/Subscription');
const bcrypt = require('bcryptjs');
const { emitLiveUpdate } = require('../utils/socketEmitter');
const { resolveTempleFilter, resolveTargetTempleId } = require('../services/financeService');

// @desc    Get all employees
// @route   GET /api/v1/staff
// @access  Private
exports.getStaff = async (req, res) => {
  try {
    const { page = 1, limit = 50, search = '' } = req.query;
    const query = { ...resolveTempleFilter(req, req.query.templeId) };

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { employeeCode: { $regex: search, $options: 'i' } },
        { designation: { $regex: search, $options: 'i' } },
      ];
    }

    const parsedLimit = Math.min(200, Math.max(1, Number(limit) || 50));
    const parsedPage = Math.max(1, Number(page) || 1);

    const [staff, count] = await Promise.all([
      Employee.find(query)
        .sort({ createdAt: -1 })
        .limit(parsedLimit)
        .skip((parsedPage - 1) * parsedLimit),
      Employee.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: staff,
      pagination: { total: count, page: parsedPage, pages: Math.ceil(count / parsedLimit), limit: parsedLimit },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Create new employee
// @route   POST /api/v1/staff
// Helper to format duplicate/mongo errors cleanly
const formatMongoError = (error, req) => {
  const isDup =
    error.code === 11000 ||
    error.errorResponse?.code === 11000 ||
    error.name === 'MongoServerError' ||
    String(error.message || '').includes('E11000') ||
    String(error.message || '').includes('duplicate key');

  if (isDup) {
    const phoneVal = req?.body?.phone || req?.body?.contactDetails?.phone || error.keyValue?.phone || '';
    const emailVal = req?.body?.email || req?.body?.contactDetails?.email || error.keyValue?.email || '';
    if (String(error.message || '').includes('phone') || phoneVal) {
      return `A user or staff member with phone number "${phoneVal}" already exists in the system. Please use a different phone number.`;
    }
    if (String(error.message || '').includes('email') || emailVal) {
      return `A user or staff member with email "${emailVal}" already exists. Please use a different email.`;
    }
    return 'A user or staff member with this phone number or email already exists. Please use unique contact details.';
  }
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors || {}).map((e) => e.message);
    return messages.join(', ') || 'Validation failed. Please verify all required fields.';
  }
  return error.message || 'An unexpected error occurred.';
};

// @desc    Create staff member
// @route   POST /api/v1/staff
// @access  Private
exports.createStaff = async (req, res) => {
  let createdStaff = null;
  try {
    const templeId = await resolveTargetTempleId(req, req.body?.templeId);
    if (!templeId) {
      return res.status(400).json({ success: false, message: 'No temple associated with account' });
    }

    const staffEmail = (req.body.email || req.body.contactDetails?.email)?.trim().toLowerCase();
    const staffPhone = (req.body.phone || req.body.contactDetails?.phone)?.trim();

    // Pre-validate User and Employee uniqueness for phone & email to prevent duplicate keys
    if (staffPhone) {
      const [existingPhoneUser, existingPhoneEmp] = await Promise.all([
        User.findOne({ phone: staffPhone }),
        Employee.findOne({ templeId, $or: [{ phone: staffPhone }, { 'contactDetails.phone': staffPhone }] }),
      ]);
      if (existingPhoneUser || existingPhoneEmp) {
        return res.status(400).json({
          success: false,
          message: `A staff member or user account with mobile number "${staffPhone}" already exists. Please use a different phone number.`,
        });
      }
    }

    if (staffEmail) {
      const [existingEmailUser, existingEmailEmp] = await Promise.all([
        User.findOne({ email: staffEmail }),
        Employee.findOne({ templeId, $or: [{ email: staffEmail }, { 'contactDetails.email': staffEmail }] }),
      ]);
      if (existingEmailUser || existingEmailEmp) {
        return res.status(400).json({
          success: false,
          message: `A staff member or user account with email "${staffEmail}" already exists. Please use a different email.`,
        });
      }
    }

    // Enforce Plan Counter Limits for this temple
    const sub = await Subscription.findOne({
      templeId,
      status: { $in: ['Active', 'Trial'] },
    }).populate('planId');

    if (sub && sub.planId && typeof sub.planId.maxCounters === 'number' && sub.planId.maxCounters < 900) {
      const activeStaffCount = await Employee.countDocuments({
        templeId,
        status: { $ne: 'terminated' },
      });
      if (activeStaffCount >= sub.planId.maxCounters) {
        return res.status(400).json({
          success: false,
          message: `Plan counter limit reached (${sub.planId.maxCounters} counters max on "${sub.planId.name}"). Please upgrade your plan to add more staff/counters.`,
        });
      }
    }

    const payload = {
      ...req.body,
      templeId,
      designation: req.body.designation || req.body.roleTitle || 'Staff',
      contactDetails: req.body.contactDetails || {
        phone: staffPhone,
        email: staffEmail,
      },
      status: req.body.status === 'inactive' ? 'terminated' : (req.body.status || 'active'),
      employeeCode: req.body.employeeCode || `EMP-${Date.now().toString().slice(-6)}`,
      joiningDate: req.body.joiningDate || new Date(),
      baseSalary: Number(req.body.baseSalary) || 0,
    };

    createdStaff = await Employee.create(payload);

    // Auto-provision User login credentials for Counter Staff or Accountant if email is provided
    if (staffEmail) {
      let roleName = 'Counter Staff';
      const desLower = String(req.body.designation || '').toLowerCase();
      if (desLower.includes('accountant') || desLower.includes('finance')) {
        roleName = 'Accountant';
      } else if (desLower.includes('admin')) {
        roleName = 'Temple Admin';
      }

      const role = await Role.findOne({ name: roleName });
      if (role) {
        const hashedPassword = await bcrypt.hash(req.body.password || 'Staff@123', 10);
        await User.create({
          firstName: req.body.firstName || 'Staff',
          lastName: req.body.lastName || '',
          email: staffEmail,
          phone: staffPhone || undefined,
          password: hashedPassword,
          role: role._id,
          templeId,
          status: 'active',
          isEmailVerified: true,
        });
      }
    }

    emitLiveUpdate(req, 'staff', { type: 'STAFF_CREATED', templeId });
    return res.status(201).json({ success: true, data: createdStaff });
  } catch (error) {
    // TRANSACTION ROLLBACK: if Employee was created but anything downstream failed, rollback Employee!
    if (createdStaff?._id) {
      try {
        await Employee.findByIdAndDelete(createdStaff._id);
      } catch (rollbackErr) {
        console.error('Failed to rollback staff record:', rollbackErr);
      }
    }
    const cleanMessage = formatMongoError(error, req);
    return res.status(400).json({ success: false, message: cleanMessage });
  }
};

exports.getStaffById = async (req, res) => {
  try {
    const staff = await Employee.findOne({ _id: req.params.id, ...resolveTempleFilter(req) });
    if (!staff) return res.status(404).json({ success: false, message: 'Employee not found' });
    return res.status(200).json({ success: true, data: staff });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.updateStaff = async (req, res) => {
  try {
    const staff = await Employee.findOneAndUpdate(
      { _id: req.params.id, ...resolveTempleFilter(req) },
      req.body,
      { new: true, runValidators: true }
    );
    if (!staff) return res.status(404).json({ success: false, message: 'Employee not found' });
    emitLiveUpdate(req, 'staff', { type: 'STAFF_UPDATED' });
    return res.status(200).json({ success: true, data: staff });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteStaff = async (req, res) => {
  try {
    const staff = await Employee.findOneAndDelete({ _id: req.params.id, ...resolveTempleFilter(req) });
    if (!staff) return res.status(404).json({ success: false, message: 'Employee not found' });
    emitLiveUpdate(req, 'staff', { type: 'STAFF_DELETED' });
    return res.status(200).json({ success: true, data: {} });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get attendance logs for a date
// @route   GET /api/v1/staff/attendance
// @access  Private
exports.getAttendance = async (req, res) => {
  try {
    const filter = resolveTempleFilter(req, req.query.templeId);
    if (req.query.date) {
      const start = new Date(req.query.date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(req.query.date);
      end.setHours(23, 59, 59, 999);
      filter.date = { $gte: start, $lte: end };
    }
    const records = await Attendance.find(filter)
      .populate('employeeId', 'firstName lastName employeeCode designation status')
      .sort({ createdAt: -1 })
      .limit(200);
    return res.status(200).json({ success: true, data: records });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Mark or update staff attendance
// @route   POST /api/v1/staff/attendance
// @access  Private
exports.markAttendance = async (req, res) => {
  try {
    const templeId = await resolveTargetTempleId(req, req.body?.templeId);
    if (!templeId || !req.body.employeeId) {
      return res.status(400).json({ success: false, message: 'templeId and employeeId are required' });
    }
    const statusMap = {
      'Clocked In': 'present',
      Pending: 'half_day',
      Absent: 'absent',
      Present: 'present',
      'Half Day': 'half_day',
      Leave: 'leave',
    };
    const normalizedStatus = statusMap[req.body.status] || req.body.status || 'present';
    const targetDate = req.body.date ? new Date(req.body.date) : new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const updateData = {
      templeId,
      employeeId: req.body.employeeId,
      status: normalizedStatus,
      checkInTime: req.body.checkInTime || (normalizedStatus === 'present' ? new Date() : undefined),
      remarks: req.body.remarks || req.body.location || '',
      date: targetDate,
    };

    const record = await Attendance.findOneAndUpdate(
      {
        templeId,
        employeeId: req.body.employeeId,
        date: { $gte: startOfDay, $lte: endOfDay },
      },
      { $set: updateData },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).populate('employeeId', 'firstName lastName employeeCode designation status');

    emitLiveUpdate(req, 'staff', { type: 'ATTENDANCE_MARKED', templeId });
    return res.status(200).json({ success: true, data: record });
  } catch (error) {
    const cleanMessage = formatMongoError(error, req);
    return res.status(400).json({ success: false, message: cleanMessage });
  }
};
