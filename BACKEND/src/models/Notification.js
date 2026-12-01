const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  templeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Temple' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // In-app alert fields
  title: { type: String },
  message: { type: String },
  targetRole: { type: String, default: 'All' },
  isRead: { type: Boolean, default: false },

  // Messaging gateway fields
  channel: { type: String, enum: ['IN_APP', 'EMAIL', 'SMS', 'WHATSAPP', 'PUSH'], default: 'IN_APP' },
  type: { type: String, enum: ['Info', 'Alert', 'Warning', 'TRANSACTIONAL', 'PROMOTIONAL', 'REMINDER'], default: 'Info' },

  recipient: { type: String, default: 'all' },
  subject: { type: String },
  content: { type: String },

  status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'sent' },
  providerResponse: { type: Object },

  sentAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
