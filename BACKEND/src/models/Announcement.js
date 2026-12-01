const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    content: { type: String, required: true },
    category: {
      type: String,
      enum: ['Festival & Utsav', 'Darshan Timing', 'Sanctuary Notice', 'Platform Update'],
      default: 'Festival & Utsav',
    },
    targetAudience: {
      type: String,
      enum: ['Devotees', 'Temples', 'Website Public', 'All'],
      default: 'All',
    },
    templeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Temple' },
    templeName: { type: String, default: 'All Sanctuaries' },
    imageUrl: { type: String },
    featuredOnWebsite: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['Published', 'Draft', 'Archived'],
      default: 'Published',
    },
    publishDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Announcement', announcementSchema);
