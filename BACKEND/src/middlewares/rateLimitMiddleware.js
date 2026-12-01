const rateLimit = require('express-rate-limit');

const isLocal = (req) => {
  const ip = req.ip || req.connection?.remoteAddress || req.socket?.remoteAddress || '';
  const host = req.headers?.host || '';
  return (
    process.env.NODE_ENV !== 'production' ||
    host.includes('localhost') ||
    host.includes('127.0.0.1') ||
    ip === '127.0.0.1' ||
    ip === '::1' ||
    ip === '::ffff:127.0.0.1' ||
    ip.startsWith('10.') ||
    ip.startsWith('192.168.') ||
    ip.startsWith('172.')
  );
};

// General rate limiter for all API routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isLocal,
  message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes' }
});

// Stricter rate limiter for authentication routes (login, forgot password)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isLocal,
  message: { success: false, message: 'Too many login attempts from this IP, please try again after 15 minutes' }
});

module.exports = {
  apiLimiter,
  authLimiter
};
