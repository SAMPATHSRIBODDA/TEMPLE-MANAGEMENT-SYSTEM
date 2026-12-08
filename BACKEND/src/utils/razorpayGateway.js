/**
 * Razorpay gateway helpers.
 *
 * Every online payment made by a devotee must go through a real Razorpay order
 * created here, and is only accepted after the server confirms with Razorpay's
 * API that the order was paid for the expected amount. Client-supplied payment
 * IDs or signatures are never trusted on their own.
 */
const crypto = require('crypto');
const Razorpay = require('razorpay');
const Payment = require('../models/Payment');

const STAFF_ROLES = ['Super Admin', 'Temple Admin', 'Counter Staff', 'Accountant'];

let client = null;

const isConfigured = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const getClient = () => {
  if (!isConfigured()) return null;
  if (!client) {
    client = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return client;
};

/** True when the request comes from temple staff recording a counter payment. */
const isStaffRequest = (req) => {
  const roleName = req.user?.role?.name || (typeof req.user?.role === 'string' ? req.user.role : '');
  return STAFF_ROLES.includes(roleName);
};

const toPaise = (rupees) => Math.round(Number(rupees) * 100);

class PaymentError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/** Create a real Razorpay order. Amount is in rupees. */
const createOrder = async ({ amount, receipt, notes = {} }) => {
  const rzp = getClient();
  if (!rzp) throw new PaymentError('Online payments are not configured on this server.', 503);

  const paise = toPaise(amount);
  if (!Number.isFinite(paise) || paise < 100) throw new PaymentError('Amount must be at least ₹1');

  return rzp.orders.create({
    amount: paise,
    currency: 'INR',
    receipt: String(receipt || `rcpt_${Date.now()}`).slice(0, 40),
    payment_capture: 1,
    notes,
  });
};

/** Constant-time check of the checkout signature: HMAC_SHA256(order_id|payment_id). */
const isValidSignature = (orderId, paymentId, signature) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !orderId || !paymentId || typeof signature !== 'string') return false;
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

/**
 * Confirm with Razorpay that `orderId` has been paid for exactly `expectedAmount`
 * rupees and has not already been used for another booking.
 * Returns { orderId, paymentId, amount, method }.
 */
const confirmOrderPayment = async ({ orderId, expectedAmount, signature, paymentId, allowReuse = false }) => {
  const rzp = getClient();
  if (!rzp) throw new PaymentError('Online payments are not configured on this server.', 503);
  if (!orderId || typeof orderId !== 'string' || !orderId.startsWith('order_')) {
    throw new PaymentError('A valid Razorpay order is required for online payment.');
  }

  if (signature && paymentId && !isValidSignature(orderId, paymentId, signature)) {
    throw new PaymentError('Invalid payment signature.');
  }

  let order;
  try {
    order = await rzp.orders.fetch(orderId);
  } catch (err) {
    throw new PaymentError('Payment order not found.');
  }

  const expectedPaise = toPaise(expectedAmount);
  if (Number(order.amount) !== expectedPaise) {
    throw new PaymentError('Paid amount does not match the booking amount.');
  }

  const { items = [] } = await rzp.orders.fetchPayments(orderId);
  let paid = items.find((p) => p.status === 'captured');

  if (!paid) {
    const authorized = items.find((p) => p.status === 'authorized');
    if (authorized) {
      paid = await rzp.payments.capture(authorized.id, order.amount, 'INR');
    }
  }

  if (!paid || paid.status !== 'captured' || Number(paid.amount) !== expectedPaise) {
    throw new PaymentError('Payment has not been completed for this order.', 402);
  }

  if (!allowReuse) {
    const alreadyUsed = await Payment.exists({
      $or: [{ razorpayOrderId: orderId }, { razorpayPaymentId: paid.id }],
    });
    if (alreadyUsed) throw new PaymentError('This payment has already been used for another booking.', 409);
  }

  return { orderId, paymentId: paid.id, amount: paid.amount / 100, method: paid.method };
};

/** Send a PaymentError (or unexpected error) as JSON. */
const sendPaymentError = (res, err) => {
  if (err instanceof PaymentError) {
    return res.status(err.status).json({ success: false, message: err.message });
  }
  console.error('Razorpay gateway error:', err);
  return res.status(502).json({ success: false, message: 'Could not confirm the payment with Razorpay. Please try again.' });
};

module.exports = {
  STAFF_ROLES,
  PaymentError,
  isConfigured,
  getClient,
  isStaffRequest,
  createOrder,
  isValidSignature,
  confirmOrderPayment,
  sendPaymentError,
};
