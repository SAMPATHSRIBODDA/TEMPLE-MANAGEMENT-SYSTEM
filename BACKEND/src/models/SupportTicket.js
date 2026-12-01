const mongoose = require('mongoose');

const supportTicketSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      unique: true,
      default: () => `TKT-${Math.floor(100000 + Math.random() * 900000)}`,
    },
    source: {
      type: String,
      enum: ['devotee_app', 'temple_admin', 'website_inquiry'],
      required: true,
    },
    userName: { type: String, required: true },
    userPhone: { type: String },
    userEmail: { type: String },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    templeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Temple' },
    templeName: { type: String },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket' },
    bookingNumber: { type: String },
    bookingDetails: { type: String },
    category: {
      type: String,
      default: 'General Inquiry',
    },
    subject: { type: String, required: true },
    description: { type: String, required: true },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Open', 'In Progress', 'Resolved', 'Closed'],
      default: 'Open',
    },
    resolutionNotes: { type: String },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
