const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  discountType: { type: String, enum: ['Percentage', 'Flat Amount', 'Fixed', 'Setup Fee Waiver'], default: 'Percentage' },
  discountValue: { type: Number, required: true, min: 0 },
  description: { type: String, default: '' },
  usageCount: { type: Number, default: 0, min: 0 },
  usageLimit: { type: Number, default: 100, min: 1 },
  validUntil: { type: Date },
  status: { type: String, enum: ['Active', 'Inactive', 'Expired'], default: 'Active' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Coupon', couponSchema);
