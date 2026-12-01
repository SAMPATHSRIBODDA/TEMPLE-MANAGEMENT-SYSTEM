const mongoose = require('mongoose');

const subscriptionPlanSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: { type: String },
  planType: { 
    type: String, 
    enum: ['Software Only', 'Software + Mobile App'], 
    default: 'Software Only' 
  },
  monthlyPrice: { type: Number, required: true },
  yearlyPrice: { type: Number },
  maxCounters: { type: Number, default: 2 }, // e.g. 2, 5, 999 for unlimited
  hasMobileApp: { type: Boolean, default: false },
  features: [{ type: String }],
  maxLicenses: { type: String, default: '2 Counters' },
  isPopular: { type: Boolean, default: false },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' }
}, { timestamps: true });

module.exports = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);
