const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema({
  templeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Temple', required: true },
  
  // Donor details
  donorName: { type: String, required: true, trim: true },
  donorPhone: { type: String, trim: true },
  donorEmail: { type: String, trim: true },
  gotra: { type: String, trim: true },
  nakshatra: { type: String, trim: true },
  panNumber: { type: String, trim: true }, // For 80G tax exemption receipt
  address: { type: String, trim: true },
  sankalpam: { type: String, trim: true }, // Prayer / intention
  
  // Financial & Category
  amount: { type: Number, required: true, min: 1 },
  donationCategory: { 
    type: String, 
    required: true,
    trim: true,
    default: 'General Hundi'
  },
  
  // Payment specifics
  paymentMethod: { 
    type: String, 
    enum: ['Cash', 'Card', 'UPI', 'Bank Transfer', 'Online', 'Razorpay', 'Cheque'],
    default: 'Cash'
  },
  transactionId: { type: String }, // Razorpay Payment ID or Bank UTR
  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String },
  razorpaySignature: { type: String },
  
  // Receipt details
  receiptNumber: { type: String, unique: true, sparse: true },
  receiptIssued: { type: Boolean, default: false },
  taxExempt: { type: Boolean, default: true },
  
  // Channel & Personnel Tracking
  source: { 
    type: String, 
    enum: ['Mobile App', 'Counter Staff', 'Accountant Desk'],
    default: 'Counter Staff'
  },
  collectedBy: {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, default: 'Counter Staff' },
    role: { type: String, default: 'Counter' }
  },
  submittedTo: { 
    type: String, 
    default: 'Main Temple Treasury Vault',
    trim: true
  },
  
  // WhatsApp Cloud API receipt status
  whatsAppReceiptStatus: {
    sent: { type: Boolean, default: false },
    sentAt: { type: Date },
    messageId: { type: String },
    recipientPhone: { type: String }
  },
  
  status: { 
    type: String, 
    enum: ['completed', 'pending', 'failed'], 
    default: 'completed' 
  }
}, { timestamps: true });

donationSchema.index({ templeId: 1, createdAt: -1 });
donationSchema.index({ donorPhone: 1 });
donationSchema.index({ source: 1, paymentMethod: 1 });

module.exports = mongoose.model('Donation', donationSchema);
