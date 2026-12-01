const mongoose = require('mongoose');

const functionBookingSchema = new mongoose.Schema({
  bookingNumber: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    index: true,
  },
  templeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Temple',
    required: true,
    index: true,
  },
  venueId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FunctionVenue',
    required: true,
    index: true,
  },
  venueName: {
    type: String,
    required: true,
  },

  // Devotee Information
  devoteeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  devoteeName: {
    type: String,
    required: [true, 'Devotee / Host name is required'],
    trim: true,
  },
  devoteePhone: {
    type: String,
    required: [true, 'Contact phone number is required'],
    trim: true,
  },
  devoteeEmail: {
    type: String,
    trim: true,
    default: '',
  },
  devoteeAddress: {
    type: String,
    trim: true,
    default: '',
  },

  // Event Details
  eventType: {
    type: String,
    required: [true, 'Event type is required (e.g. Marriage, Birthday)'],
    trim: true,
  },
  eventTitle: {
    type: String,
    trim: true,
    default: '',
  },
  primaryPersons: {
    type: String, // e.g. "Ramesh & Sunitha" or "Master Aarav"
    trim: true,
    default: '',
  },
  guestCount: {
    type: Number,
    default: 100,
    min: 1,
  },

  // Dates and Timings
  startDate: {
    type: Date,
    required: true,
    index: true,
  },
  endDate: {
    type: Date,
    required: true,
    index: true,
  },
  slot: {
    type: String,
    enum: ['full_day', 'morning', 'evening', 'multi_day'],
    default: 'full_day',
  },
  slotTimings: {
    type: String,
    default: '06:00 AM - Next Day 06:00 AM',
  },
  totalDays: {
    type: Number,
    default: 1,
    min: 1,
  },

  // Financial Breakdown
  totalAmount: {
    type: Number,
    required: true,
    min: 0,
  },
  advancePaid: {
    type: Number,
    required: true,
    min: 0,
  },
  cautionDeposit: {
    type: Number,
    default: 0,
    min: 0,
  },
  cleaningFee: {
    type: Number,
    default: 0,
    min: 0,
  },
  balanceDue: {
    type: Number,
    required: true,
    default: 0,
    min: 0,
  },

  // Payment Status
  paymentStatus: {
    type: String,
    enum: ['advance_paid', 'fully_paid', 'pending', 'pending_cash', 'refunded'],
    default: 'advance_paid',
    index: true,
  },
  paymentMode: {
    type: String,
    enum: ['Razorpay', 'Online', 'Cash', 'UPI'],
    default: 'Razorpay',
  },

  // Advance Payment Record
  advancePayment: {
    amount: { type: Number, default: 0 },
    mode: { type: String, default: 'Online' },
    transactionId: { type: String, default: '' },
    paidAt: { type: Date, default: Date.now },
    collectedByName: { type: String, default: 'Devotee Online Gateway' },
    collectedById: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },

  // Balance Payment Record (when collected later at office/counter)
  balancePayment: {
    amount: { type: Number, default: 0 },
    mode: { type: String, default: 'Cash' },
    transactionId: { type: String, default: '' },
    paidAt: { type: Date },
    collectedByName: { type: String },
    collectedById: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: { type: String, default: '' },
  },

  // Overall Booking Status
  bookingStatus: {
    type: String,
    enum: ['confirmed', 'completed', 'cancelled', 'pending', 'pending_cash'],
    default: 'confirmed',
    index: true,
  },

  qrCodeData: {
    type: String,
    default: '',
  },
  bookingChannel: {
    type: String,
    enum: ['Mobile App', 'Counter POS', 'Accountant Desk', 'Admin Portal'],
    default: 'Mobile App',
  },
  bookedByUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  specialRequests: {
    type: String,
    default: '',
    trim: true,
  },
  cancellationReason: {
    type: String,
    default: '',
  },
  cancelledAt: {
    type: Date,
  },
}, {
  timestamps: true,
});

// Compound index for slot collision checking
functionBookingSchema.index({ venueId: 1, startDate: 1, endDate: 1, bookingStatus: 1 });

module.exports = mongoose.model('FunctionBooking', functionBookingSchema);
