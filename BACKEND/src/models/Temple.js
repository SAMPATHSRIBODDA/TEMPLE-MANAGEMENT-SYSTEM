const mongoose = require('mongoose');

const templeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String },
  profileImage: { type: String }, // Temple Logo URL
  bannerImage: { type: String }, // Temple Hero Banner URL
  banners: [{
    id: String,
    title: String,
    note: String,
    imageUrl: String,
    targetScreen: { type: String, default: 'Festivals' },
    isActive: { type: Boolean, default: true },
    priority: { type: Number, default: 1 },
  }],
  phone: { type: String },
  emergencyPhone: { type: String },
  helpDeskEmail: { type: String },
  helpDeskPhone: { type: String },
  helpDeskHours: { type: String, default: '06:00 AM - 09:00 PM' },
  email: { type: String },
  taxId: { type: String },
  domain: { type: String, trim: true },
  adminContact: {
    name: { type: String },
    email: { type: String },
    phone: { type: String }
  },
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    zipCode: String,
    landmark: String,
    mapsUrl: String
  },
  weekdayDarshan: { type: String, default: '06:00 AM - 12:30 PM, 04:00 PM - 09:00 PM' },
  weekendDarshan: { type: String, default: '05:30 AM - 01:00 PM, 03:30 PM - 09:30 PM' },
  breakTimings: { type: String, default: '12:30 PM - 04:00 PM (Sanctum Closed for Alankaram & Naivedyam)' },
  aartiTimings: { type: String, default: 'Morning: 07:00 AM | Evening: 07:30 PM' },
  timings: [{
    id: String,
    name: String,
    startTime: String,
    endTime: String,
    dayType: { type: String, enum: ['all', 'weekday', 'weekend', 'festival'], default: 'all' },
    type: { type: String, default: 'Darshan' },
    breakDetails: String,
    isActive: { type: Boolean, default: true }
  }],
  festivals: [{
    id: String,
    name: { type: String, required: true },
    date: String,
    startDate: String,
    endDate: String,
    duration: String,
    type: { type: String, default: 'Annual Brahmotsavam' },
    location: String,
    expectedCrowd: String,
    description: String,
    notes: String,
    bannerUrl: String,
    imageUrl: String,
    youtubeUrl: String,
    previousYearGallery: [{
      title: String,
      mediaType: { type: String, enum: ['image', 'video', 'youtube'], default: 'image' },
      url: String,
      thumbnailUrl: String,
      year: String,
      caption: String,
    }],
    isActive: { type: Boolean, default: true }
  }],
  settings: {
    receiptPrefix: { type: String, default: 'RCT' },
    ticketPrefix: { type: String, default: 'TKT' },
    currency: { type: String, default: 'INR' },
    taxRate: { type: Number, default: 0 },
    financialYearStart: { type: String, default: '1st April (Indian FY)' },
    autoEmailReports: { type: Boolean, default: true },
    reportFooter: { type: String, default: '* This is a system-generated financial report.' },
    banks: [{
      name: String,
      account: String,
      ifsc: String,
      active: { type: Boolean, default: false }
    }],
    paymentMethods: {
      cash: { type: Boolean, default: true },
      upi: { type: Boolean, default: true },
      card: { type: Boolean, default: true },
      cheque: { type: Boolean, default: false }
    }
  },
  donationSchemes: [{
    id: String,
    name: { type: String, required: true },
    category: { type: String, default: 'General' },
    minAmount: { type: Number, default: 100 },
    taxExempt: { type: Boolean, default: true },
    description: String,
    isActive: { type: Boolean, default: true }
  }],
  status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active' }
}, { timestamps: true });

module.exports = mongoose.model('Temple', templeSchema);
