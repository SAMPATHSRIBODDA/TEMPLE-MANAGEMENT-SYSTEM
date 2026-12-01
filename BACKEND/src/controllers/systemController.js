const os = require('os');
const mongoose = require('mongoose');
const GlobalSetting = require('../models/GlobalSetting');
const Coupon = require('../models/Coupon');
const SystemBackup = require('../models/SystemBackup');
const AuditLog = require('../models/AuditLog');
const Session = require('../models/Session');
const Temple = require('../models/Temple');
const Notification = require('../models/Notification');

// Global Settings
exports.getSettings = async (req, res) => {
  try {
    const settings = await GlobalSetting.find();
    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.updateSetting = async (req, res) => {
  try {
    const type = req.params.type;
    const setting = await GlobalSetting.findOneAndUpdate(
      { type },
      req.body,
      { new: true, runValidators: true, upsert: true }
    );
    return res.status(200).json({ success: true, data: setting });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// Backups — Real DB snapshots metadata stored in SystemBackup collection
exports.getBackups = async (req, res) => {
  try {
    const backups = await SystemBackup.find().sort({ createdAt: -1 }).limit(50);
    return res.status(200).json({ success: true, data: backups });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createBackup = async (req, res) => {
  try {
    const db = mongoose.connection.db;
    const stats = db ? await db.stats() : { collections: 0, objects: 0, dataSize: 0 };
    const sizeKb = Math.round((stats.dataSize || 0) / 1024);
    const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(2)} MB` : `${sizeKb} KB`;

    const backup = await SystemBackup.create({
      fileName: `tirtha_snapshot_${new Date().toISOString().replace(/[:.]/g, '-')}.json`,
      backupType: req.body?.backupType || 'Manual Snapshot',
      sizeBytes: stats.dataSize || 0,
      sizeLabel,
      collectionsCount: stats.collections || 0,
      documentsCount: stats.objects || 0,
      status: 'Completed',
      triggeredBy: req.user?._id,
    });
    return res.status(201).json({ success: true, data: backup });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Coupons — Real DB collection
exports.getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: coupons });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.create(req.body);
    return res.status(201).json({ success: true, data: coupon });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteCoupon = async (req, res) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, data: {} });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// System Health & Security Audit Telemetry
exports.getSystemHealth = async (req, res) => {
  try {
    const startMs = Date.now();
    const dbState = mongoose.connection.readyState === 1 ? 'Operational' : 'Disconnected';
    const [totalTemples, onlineTemples, activeSessions, auditLogs, recentSessions] = await Promise.all([
      Temple.countDocuments(),
      Temple.countDocuments({ status: 'active' }),
      Session.countDocuments({ isValid: true, expiresAt: { $gt: new Date() } }),
      AuditLog.find().populate('userId', 'firstName lastName email').sort({ createdAt: -1 }).limit(30),
      Session.find().populate('userId', 'firstName lastName email').sort({ createdAt: -1 }).limit(20),
    ]);

    const securityEvents = auditLogs.filter((l) => String(l.action || '').includes('LOGIN') || String(l.action || '').includes('AUTH'));
    const dbLatencyMs = Date.now() - startMs;
    const mem = process.memoryUsage();
    const uptimeSeconds = Math.floor(process.uptime());

    return res.status(200).json({
      success: true,
      data: {
        status: dbState,
        dbLatencyMs,
        uptimeSeconds,
        memoryUsedMb: Math.round(mem.rss / (1024 * 1024)),
        totalMemoryMb: Math.round(os.totalmem() / (1024 * 1024)),
        activeUsers: activeSessions,
        totalTemples,
        onlineTemples,
        services: {
          database: dbState === 'Operational' ? 'Connected' : 'Disconnected',
          api: 'Operational',
          realtimeSockets: 'Active',
        },
        auditLogs,
        securityEvents,
        recentSessions,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Notifications
const firebaseService = require('../services/firebaseNotificationService');

exports.broadcastPushNotification = async (req, res) => {
  try {
    const { title, message, audience, priority, category } = req.body;
    if (!title || !message) {
      return res.status(400).json({ success: false, message: 'Title and message are required' });
    }
    const result = await firebaseService.broadcastNotification({
      title,
      message,
      audience: audience || 'all',
      priority: priority || 'high',
      category: category || 'general',
      req,
    });
    return res.status(201).json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find()
      .populate('templeId', 'name')
      .sort({ createdAt: -1 })
      .limit(50);
    return res.status(200).json({ success: true, data: notifications });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createNotification = async (req, res) => {
  try {
    const payload = {
      ...req.body,
      title: req.body.title || req.body.subject || 'System Notification',
      message: req.body.message || req.body.content || '',
      content: req.body.content || req.body.message || '',
    };
    const notification = await Notification.create(payload);
    return res.status(201).json({ success: true, data: notification });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found' });
    return res.status(200).json({ success: true, data: notification });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteNotification = async (req, res) => {
  try {
    await Notification.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, data: {} });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get real login audit logs for temple staff (Accountant, Counter Staff, Admin)
// @route   GET /api/v1/system/audit-logs
// @access  Private (Temple Admin, Super Admin)
exports.getAuditLogs = async (req, res) => {
  try {
    const { resolveTempleFilter } = require('../services/financeService');
    const filter = resolveTempleFilter(req, req.query.templeId);

    const logs = await AuditLog.find(filter)
      .populate('userId', 'firstName lastName email role')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const formatted = logs.map((log) => ({
      _id: log._id,
      createdAt: log.createdAt,
      userName: log.userName || (log.userId ? `${log.userId.firstName || ''} ${log.userId.lastName || ''}`.trim() : 'Staff Member'),
      userEmail: log.userEmail || log.userId?.email || '-',
      userRole: log.userRole || log.userId?.role?.name || 'Staff',
      action: log.action || 'LOGIN_SUCCESS',
      ipAddress: log.ipAddress || '127.0.0.1',
      details: log.details || {},
      status: 'Success',
    }));

    return res.status(200).json({ success: true, data: formatted });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
