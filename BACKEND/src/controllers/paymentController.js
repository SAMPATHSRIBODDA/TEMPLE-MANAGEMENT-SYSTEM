const crypto = require('crypto');
const Temple = require('../models/Temple');
const { createOrder, getClient, isConfigured, sendPaymentError } = require('../utils/razorpayGateway');

const PURPOSES = ['pooja', 'function', 'ticket', 'donation'];
// The hosted checkout page may only send the devotee back into the TIRTHA app.
const ALLOWED_RETURN_PREFIXES = ['tirtha://', 'exp://', 'exp+tirtha://'];

// @desc    Create a Razorpay order for an online booking
// @route   POST /api/v1/payments/order
// @access  Public / Devotee Authenticated
exports.createPaymentOrder = async (req, res) => {
  try {
    const { amount, purpose } = req.body;
    if (!PURPOSES.includes(purpose)) {
      return res.status(400).json({ success: false, message: 'Unknown payment purpose.' });
    }

    const order = await createOrder({
      amount,
      receipt: `${purpose}_${Date.now()}`,
      notes: { purpose, userId: req.user?._id ? String(req.user._id) : 'guest' },
    });

    return res.status(201).json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    return sendPaymentError(res, err);
  }
};

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// JSON safe to embed inside an inline <script>.
const LINE_SEPARATORS = new RegExp('[' + String.fromCharCode(0x2028, 0x2029) + ']', 'g');
const scriptJson = (value) =>
  JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(LINE_SEPARATORS, (c) => '\\u' + c.charCodeAt(0).toString(16));

// @desc    Hosted Razorpay checkout page opened by the mobile app in the system browser
// @route   GET /api/v1/payments/checkout?orderId=...&returnUrl=tirtha://payment
// @access  Public (the order itself is the capability; amount comes from Razorpay)
exports.renderCheckout = async (req, res) => {
  const { orderId, returnUrl = 'tirtha://payment', name = '', phone = '', email = '' } = req.query;

  if (!isConfigured()) {
    return res.status(503).send('Online payments are not configured.');
  }
  if (typeof orderId !== 'string' || !/^order_[A-Za-z0-9]+$/.test(orderId)) {
    return res.status(400).send('Invalid order.');
  }
  if (typeof returnUrl !== 'string' || !ALLOWED_RETURN_PREFIXES.some((p) => returnUrl.startsWith(p))) {
    return res.status(400).send('Invalid return URL.');
  }

  let order;
  try {
    order = await getClient().orders.fetch(orderId);
  } catch (err) {
    return res.status(404).send('Payment order not found.');
  }
  if (order.status === 'paid') {
    return res.redirect(`${returnUrl}?status=success&order_id=${encodeURIComponent(orderId)}`);
  }

  const temple = await Temple.findOne().select('name profileImage').lean().catch(() => null);
  const nonce = crypto.randomBytes(16).toString('base64');

  const options = {
    key: process.env.RAZORPAY_KEY_ID,
    order_id: order.id,
    amount: order.amount,
    currency: order.currency,
    name: temple?.name || 'TIRTHA',
    description: order.notes?.purpose ? `Temple ${order.notes.purpose} payment` : 'Temple payment',
    prefill: { name: String(name).slice(0, 80), contact: String(phone).slice(0, 20), email: String(email).slice(0, 120) },
    theme: { color: '#652D27' },
  };

  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self' https://*.razorpay.com",
      `script-src 'nonce-${nonce}' https://checkout.razorpay.com`,
      'frame-src https://*.razorpay.com',
      'connect-src https://*.razorpay.com',
      "img-src * data:",
      "style-src 'unsafe-inline' https://*.razorpay.com",
    ].join('; ')
  );
  res.setHeader('Cache-Control', 'no-store');

  const amountText = (order.amount / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });

  res.type('html').send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Secure payment · ${escapeHtml(options.name)}</title>
<style>
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#FAF7EF;color:#49332C;margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center}
  .card{background:#fff;border:1px solid #EDE2CF;border-radius:16px;padding:28px;max-width:360px;width:90%;text-align:center}
  h1{font-size:20px;margin:0 0 6px}.amt{font-size:28px;font-weight:700;color:#652D27;margin:12px 0 20px}
  button,a.btn{display:block;width:100%;box-sizing:border-box;padding:14px;border-radius:10px;border:0;font-size:16px;font-weight:600;margin-top:10px;text-decoration:none}
  button{background:#652D27;color:#fff}a.btn{background:#F3EBDD;color:#652D27}
  p.note{font-size:13px;color:#7a6a60}
</style>
</head>
<body>
<div class="card">
  <h1>${escapeHtml(options.name)}</h1>
  <p class="note">${escapeHtml(options.description)}</p>
  <div class="amt">${escapeHtml(amountText)}</div>
  <button id="pay">Pay securely with Razorpay</button>
  <a class="btn" id="back" href="${escapeHtml(returnUrl)}?status=cancelled&amp;order_id=${escapeHtml(encodeURIComponent(orderId))}">Return to app</a>
  <p class="note" id="msg"></p>
</div>
<script nonce="${nonce}" src="https://checkout.razorpay.com/v1/checkout.js"></script>
<script nonce="${nonce}">
  (function () {
    var options = ${scriptJson(options)};
    var returnUrl = ${scriptJson(returnUrl)};
    var back = document.getElementById('back');
    var msg = document.getElementById('msg');
    function finish(query) {
      var url = returnUrl + '?' + query;
      back.href = url;
      window.location.href = url;
    }
    options.handler = function (r) {
      msg.textContent = 'Payment received. Returning to the app…';
      back.textContent = 'Continue in app';
      finish('status=success&order_id=' + encodeURIComponent(r.razorpay_order_id) +
        '&payment_id=' + encodeURIComponent(r.razorpay_payment_id) +
        '&signature=' + encodeURIComponent(r.razorpay_signature));
    };
    options.modal = { ondismiss: function () { msg.textContent = 'Payment was not completed.'; } };
    var rzp = new Razorpay(options);
    rzp.on('payment.failed', function (r) {
      msg.textContent = (r && r.error && r.error.description) || 'Payment failed. You can try again.';
    });
    document.getElementById('pay').addEventListener('click', function () { rzp.open(); });
    rzp.open();
  })();
</script>
</body>
</html>`);
};
