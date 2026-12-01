const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    templeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Temple' },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userName: { type: String },
    userEmail: { type: String },
    userRole: { type: String },
    action: { type: String, required: true }, // e.g. 'LOGIN_SUCCESS', 'LOGOUT', 'STAFF_ACTION'
    resource: { type: String, default: 'Auth' },
    resourceId: { type: mongoose.Schema.Types.ObjectId },
    details: { type: Object },
    ipAddress: { type: String },
    userAgent: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);
