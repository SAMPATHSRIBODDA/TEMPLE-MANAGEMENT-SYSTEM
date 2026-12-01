const mongoose = require('mongoose');

const receiptSchema = new mongoose.Schema({
  templeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Temple', required: true },
  receiptNumber: { type: String, required: true, unique: true }, // Auto-incremented e.g. RCT-0001
  
  issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Staff ID or Admin
  counterName: { type: String, default: 'Counter 1 - Main Entry' },
  channel: { type: String, enum: ['Counter POS', 'Mobile App', 'Accountant Desk', 'Online Portal'], default: 'Counter POS' },
  issuedToName: { type: String }, // Devotee Name (optional for quick counter sales)
  issuedToPhone: { type: String },
  
  totalAmount: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['Cash', 'UPI', 'Card', 'Online', 'Razorpay', 'Bank Transfer', 'Cheque'], default: 'Cash' },
  
  // A receipt can have multiple items (e.g. 1 Ticket, 2 Laddus)
  items: [{
    itemType: { type: String, enum: ['Ticket', 'LadduOrder', 'Pooja', 'MonthlyPooja', 'Donation', 'FunctionBooking'], required: true },
    referenceId: { type: mongoose.Schema.Types.ObjectId, required: true }, // Link to the specific record
    description: String,
    categoryName: String, // Dynamic section name (e.g., Laddu, Pooja, or dynamic ticket section)
    quantity: { type: Number, default: 1 },
    price: Number
  }],
  
  isReprinted: { type: Boolean, default: false },
  status: { type: String, enum: ['valid', 'cancelled'], default: 'valid' }
}, { timestamps: true });

receiptSchema.index({ templeId: 1, createdAt: -1 });
receiptSchema.index({ templeId: 1, paymentMethod: 1, createdAt: -1 });

module.exports = mongoose.model('Receipt', receiptSchema);
