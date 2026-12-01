const mongoose = require('mongoose');

const dailyAttendanceSchema = new mongoose.Schema({
  dayNumber: { type: Number, required: true },
  date: { type: String, required: true }, // 'YYYY-MM-DD'
  ritualName: { type: String, default: 'Daily Pooja' },
  status: { 
    type: String, 
    enum: ['pending', 'attended', 'missed', 'expired'], 
    default: 'pending' 
  },
  attendedAt: { type: Date },
  scannedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  dailyQrCode: { type: String, required: true }
}, { _id: false });

const poojaBookingSchema = new mongoose.Schema({
  templeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Temple', required: true },
  devoteeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  devoteeName: { type: String, required: true, trim: true },
  devoteePhone: { type: String, required: true, trim: true },
  devoteeGotra: { type: String, trim: true, default: '' },
  devoteeNakshatra: { type: String, trim: true, default: '' },
  devoteeRashi: { type: String, trim: true, default: '' },
  maxAllowedPersons: { type: Number, default: 4 },
  sankalpamNames: [{ type: String }],
  familyMembers: [{
    name: { type: String, trim: true },
    relationship: { type: String, trim: true },
    nakshatra: { type: String, trim: true, default: '' },
    gotram: { type: String, trim: true, default: '' },
    age: { type: Number }
  }],
  
  poojaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pooja', required: true },
  poojaName: { type: String, required: true, trim: true },
  deityName: { type: String, trim: true },
  duration: { type: String, default: 'Single Day' },
  totalDays: { type: Number, default: 1 },
  
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  timing: { type: String, default: '06:00 AM - 07:30 AM' },
  
  amount: { type: Number, required: true, min: 0 },
  paymentMode: { 
    type: String, 
    enum: ['Razorpay', 'Online', 'Cash', 'UPI'], 
    default: 'Cash' 
  },
  paymentStatus: { 
    type: String, 
    enum: ['completed', 'pending_counter_payment', 'failed'], 
    default: 'pending_counter_payment' 
  },
  bookingStatus: { 
    type: String, 
    enum: ['confirmed', 'pending_cash', 'completed', 'cancelled'], 
    default: 'pending_cash' 
  },
  
  uniqueBookingCode: { type: String, required: true, unique: true, index: true },
  
  dailyAttendance: [dailyAttendanceSchema],
  
  // Counter Collection Info
  cashCollectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  cashCollectedAt: { type: Date },
  
  receiptNumber: { type: String },
  receiptId: { type: mongoose.Schema.Types.ObjectId, ref: 'Receipt' },
  paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  
  prasadamIncluded: { type: Boolean, default: false },
  prasadamItems: [{ type: String }],
  prasadamStatus: { 
    type: String, 
    enum: ['not_eligible', 'pending', 'dispatched', 'delivered'], 
    default: 'pending' 
  }
}, { timestamps: true });

poojaBookingSchema.index({ templeId: 1, bookingStatus: 1, createdAt: -1 });
poojaBookingSchema.index({ devoteePhone: 1, createdAt: -1 });
poojaBookingSchema.index({ 'dailyAttendance.dailyQrCode': 1 });

module.exports = mongoose.model('PoojaBooking', poojaBookingSchema);
