const mongoose = require('mongoose');

const ticketCategorySchema = new mongoose.Schema({
  templeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Temple' },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  sectionName: { type: String, required: true }, // e.g., 'Entry Tickets', 'Laddu Types', 'Darshan', 'Special Darshan'
  description: { type: String, default: '' },
  timeSlots: { type: [String], default: [] }, // e.g. ['06:00 AM - 08:00 AM', '08:00 AM - 10:00 AM', '04:00 PM - 06:00 PM']
  availableInMobile: { type: Boolean, default: true },
  maxPersons: { type: Number, default: 6 },
  dailyQuota: { type: Number, default: 1000 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('TicketCategory', ticketCategorySchema);
