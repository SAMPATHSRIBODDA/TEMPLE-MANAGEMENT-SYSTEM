const AuditLog = require('../models/AuditLog');

const logAudit = async (req, action, resource, resourceId, details) => {
  try {
    const u = req.user || {};
    const templeId = u.templeId?._id || u.templeId || null;
    const roleName = u.role?.name || u.roleTitle || (typeof u.role === 'string' ? u.role : 'Staff');
    const userName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || 'System User';

    const auditLog = new AuditLog({
      templeId,
      userId: u._id || null,
      userName,
      userEmail: u.email,
      userRole: roleName,
      action: action || 'LOGIN_SUCCESS',
      resource: resource || 'Auth',
      resourceId: resourceId || u._id,
      details: details || { status: 'Success', method: 'Password Login' },
      ipAddress: req.ip || req.connection?.remoteAddress || '127.0.0.1',
      userAgent: typeof req.get === 'function' ? req.get('user-agent') : '',
    });
    await auditLog.save();
  } catch (error) {
    console.error('Audit Log Error:', error);
  }
};

module.exports = { logAudit };
