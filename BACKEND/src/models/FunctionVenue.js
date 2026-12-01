const mongoose = require('mongoose');

const functionVenueSchema = new mongoose.Schema({
  templeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Temple',
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: [true, 'Venue or Hall name is required'],
    trim: true,
  },
  description: {
    type: String,
    default: '',
    trim: true,
  },
  venueType: {
    type: String,
    enum: ['Kalyana Mandapam', 'Function Hall', 'Mini Hall', 'Dining Hall', 'Open Lawn / Ground', 'Yagashala'],
    default: 'Kalyana Mandapam',
  },
  supportedEvents: [{
    type: String,
    trim: true,
  }], // e.g. ['Marriage', 'Birthday / Ayushya Homam', 'Upanayanam', 'Shastipoorthi', 'Seemantham', 'General Event']
  
  // Capacity and Specifications
  seatingCapacity: {
    type: Number,
    default: 300,
    min: 0,
  },
  floatingCapacity: {
    type: Number,
    default: 500,
    min: 0,
  },
  diningCapacity: {
    type: Number,
    default: 150,
    min: 0,
  },
  hasAirConditioning: {
    type: Boolean,
    default: true,
  },
  hasKitchenFacility: {
    type: Boolean,
    default: true,
  },
  hasDiningHall: {
    type: Boolean,
    default: true,
  },
  hasPriestRooms: {
    type: Boolean,
    default: true,
  },
  
  // What the temple provides
  inclusions: [{
    type: String,
    trim: true,
  }], // e.g. 'Stage decoration setup', '500 Chairs & 30 Dining tables', 'Archaka / Priest rituals coordination', '2 Guest change rooms', '24/7 Generator power backup', 'Cleaning and sanitization'
  
  // Place requirements and rules
  rulesAndGuidelines: [{
    type: String,
    trim: true,
  }], // e.g. 'Strictly vegetarian satvik food only', 'No alcohol, tobacco, or non-veg allowed inside temple premises', 'Sound system allowed up to 10:00 PM as per govt guidelines', 'Mandatory advance booking at least 7 days prior'
  
  // Pricing
  totalPricePerDay: {
    type: Number,
    required: [true, 'Total price per day or slot is required'],
    min: 0,
  },
  advanceAmountRequired: {
    type: Number,
    required: [true, 'Advance payment amount is required'],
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

  // Supported Slots
  allowedSlots: [{
    slotId: { type: String, required: true }, // 'full_day', 'morning', 'evening'
    label: { type: String, required: true }, // 'Full Day (24 Hrs: 06:00 AM - Next Day 06:00 AM)'
    timings: { type: String, default: '06:00 AM - 06:00 AM' },
    rateMultiplier: { type: Number, default: 1.0 }, // 1.0 for full day, 0.6 for half day
  }],

  // Images uploaded by admin (Cloudinary or secure URLs)
  images: [{
    url: { type: String, required: true },
    caption: { type: String, default: '' },
    isCover: { type: Boolean, default: false },
  }],

  isActive: {
    type: Boolean,
    default: true,
    index: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('FunctionVenue', functionVenueSchema);
