const mongoose = require('mongoose');

const bannerSchema = new mongoose.Schema(
  {
    templeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Temple', required: true },
    title: { type: String, required: true },
    note: { type: String }, // Special instructions / note down / details
    imageUrl: { type: String, required: true },
    targetScreen: { type: String, default: 'Festivals' },
    festivalName: { type: String },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    priority: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true },
    type: { type: String, enum: ['Festival', 'Event', 'Announcement', 'General'], default: 'Festival' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Banner', bannerSchema);
