const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('../models/Role');

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = await User.findById(decoded.id).select('-password').populate('role');

    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
    }

    if (req.user.status && req.user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'User account is inactive or locked' });
    }

    return next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    const roleName = req.user?.role?.name;
    if (!req.user || !roleName || !roles.includes(roleName)) {
      return res.status(403).json({
        success: false,
        message: `User role ${roleName || 'Unknown'} is not authorized to access this route`,
      });
    }
    return next();
  };
};

const optionalProtect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    const user = await User.findById(decoded.id).select('-password').populate('role');
    if (user && (!user.status || user.status === 'active')) {
      req.user = user;
    }
  } catch (error) {
    // Ignore invalid optional token and continue as public request
  }
  return next();
};

module.exports = { protect, optionalProtect, authorize };
