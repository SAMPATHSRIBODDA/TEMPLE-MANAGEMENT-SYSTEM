const mongoose = require('mongoose');

const scheduleItemSchema = new mongoose.Schema({
  dayNumber: { type: Number, default: 1 },
  date: { type: String, default: '' }, // e.g. '2026-12-01' or 'Day 1'
  ritualName: { type: String, required: true, trim: true },
  startTime: { type: String, default: '06:00 AM' },
  endTime: { type: String, default: '07:30 AM' },
  description: { type: String, default: '' }
}, { _id: false });

const prasadamSubscriptionSchema = new mongoose.Schema({
  included: { type: Boolean, default: false },
  frequency: { type: String, enum: ['None', 'Daily', 'Weekly', 'Monthly', 'On Completion'], default: 'None' },
  items: [{ type: String }],
  distributionTime: { type: String, default: 'Post Harathi (11:30 AM - 01:00 PM)' },
  homeDeliveryAvailable: { type: Boolean, default: false }
}, { _id: false });

const poojaSchema = new mongoose.Schema({
  templeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Temple', required: true },
  name: { type: String, required: true, trim: true },
  deityName: { type: String, trim: true, default: 'Sri Venkateswara Swamy Moolavirat Sannidhi' },
  category: { 
    type: String, 
    enum: ['Daily', 'Weekly', 'Festival', 'Monthly', 'Personal', 'Subscription', 'Special'], 
    default: 'Daily' 
  },
  duration: { 
    type: String, 
    enum: ['Single Day', 'Weekly (7 Days)', 'Monthly (30 Days)', 'Custom Days', 'Saswatha (Annual)'], 
    default: 'Single Day' 
  },
  durationDays: { type: Number, default: 1 },
  
  description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 },
  
  // Timing details
  timing: { type: String, default: '06:00 AM - 07:30 AM' },
  startTime: { type: String, default: '06:00 AM' },
  endTime: { type: String, default: '07:30 AM' },
  
  // Calendar scheduling
  startDate: { type: Date },
  endDate: { type: Date },
  
  // Day-by-day ritual schedule breakdown
  scheduleBreakdown: [scheduleItemSchema],
  
  // Prasadam Subscription
  prasadamSubscription: {
    type: prasadamSubscriptionSchema,
    default: () => ({ included: false, frequency: 'None', items: [] })
  },
  
  // Cloudinary visual media
  images: [{ type: String }],
  
  // Backwards compatibility & booking rules
  isMonthly: { type: Boolean, default: false },
  maxBookingsPerDay: { type: Number, default: 50 },
  maxAllowedPersons: { type: Number, default: 4, min: 1, max: 20 },
  requiresDevoteeGotra: { type: Boolean, default: true },
  requiresDevoteeNakshatra: { type: Boolean, default: true },
  requiresDevoteeRashi: { type: Boolean, default: false },
  requiresFamilyMembers: { type: Boolean, default: true },
  isOnlineBookingAllowed: { type: Boolean, default: true },
  isCounterCashAllowed: { type: Boolean, default: true },
  
  priestAssigned: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['active', 'inactive', 'archived', 'completed'], default: 'active' }
}, { timestamps: true });

// Auto-sync isMonthly flag with duration
poojaSchema.pre('save', function (next) {
  if (this.duration === 'Monthly (30 Days)' || this.duration === 'Weekly (7 Days)' || this.duration === 'Custom Days') {
    this.isMonthly = true;
  }
  next();
});

module.exports = mongoose.model('Pooja', poojaSchema);
