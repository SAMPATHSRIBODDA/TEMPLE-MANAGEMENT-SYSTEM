const User = require('../models/User');
const Role = require('../models/Role');
const Session = require('../models/Session');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Helper to generate tokens
const generateTokens = (userId) => {
  const accessToken = jwt.sign({ id: userId }, process.env.JWT_ACCESS_SECRET || 'secret', {
    expiresIn: '30d' // 30-day mobile session token to prevent repeated logouts
  });
  
  const refreshToken = jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET || 'refresh_secret', {
    expiresIn: '90d' // 90-day refresh token
  });

  return { accessToken, refreshToken };
};

// @desc    Register FCM Push Token for Devotee
// @route   POST /api/v1/auth/fcm-token
// @access  Public / Authenticated
exports.saveFcmToken = async (req, res) => {
  try {
    const { fcmToken, userId, email, devicePlatform } = req.body;
    if (!fcmToken) {
      return res.status(400).json({ success: false, message: 'fcmToken is required' });
    }

    let user = null;
    if (req.user) {
      user = await User.findById(req.user._id);
    } else if (userId) {
      user = await User.findById(userId);
    } else if (email) {
      user = await User.findOne({ email: String(email).toLowerCase().trim() });
    }

    if (user) {
      user.fcmToken = fcmToken;
      await user.save({ validateBeforeSave: false });
    }

    console.log(`[FCM] Registered token for user ${user?.email || 'Guest'}: ${fcmToken.slice(0, 20)}... (${devicePlatform || 'android'})`);

    return res.status(200).json({
      success: true,
      message: 'FCM Token registered successfully',
      data: { fcmToken, registered: true }
    });
  } catch (error) {
    console.error('Error saving FCM token:', error);
    return res.status(500).json({ success: false, message: 'Failed to save FCM token' });
  }
};

// @desc    Register devotee account (public self-registration)
// @route   POST /api/v1/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { firstName, lastName, email, phone, password, templeId } = req.body;
    if (!firstName || !lastName || !email || !phone || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { phone }] });
    if (existing) {
      return res.status(409).json({ success: false, message: 'User with this email or phone already exists' });
    }

    let devoteeRole = await Role.findOne({ name: 'Devotee' });
    if (!devoteeRole) {
      devoteeRole = await Role.create({ name: 'Devotee', description: 'Devotee account' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      firstName,
      lastName,
      email: email.toLowerCase(),
      phone,
      password: hashedPassword,
      role: devoteeRole._id,
      ...(templeId ? { templeId } : {}),
    });

    const populated = await User.findById(user._id).populate('role').populate('templeId', 'name');
    const tokens = generateTokens(user._id);

    await Session.create({
      userId: user._id,
      refreshToken: tokens.refreshToken,
      deviceInfo: { ip: req.ip, userAgent: req.headers['user-agent'] },
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    res.status(201).json({
      success: true,
      data: { user: populated, ...tokens },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() })
      .select('+password')
      .populate('role')
      .populate('templeId');

    if (!user) {
      return res.status(401).json({
        success: false,
        code: 'USER_NOT_FOUND',
        message: 'Account not found. If your temple is not registered, please contact Platform Admin or subscribe to a plan on our official website.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. Please check your password.' });
    }

    // 1. Check if user account is suspended
    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account has been suspended by Platform Administration. Please contact Super Admin.',
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Your account is inactive or locked.' });
    }

    // 2. Check if the sanctuary/temple is suspended (for temple-bound roles)
    if (user.role?.name !== 'Super Admin' && user.templeId) {
      if (user.templeId.status === 'suspended') {
        return res.status(403).json({
          success: false,
          code: 'TEMPLE_SUSPENDED',
          message: `Access for sanctuary "${user.templeId.name}" has been suspended by Platform Administration. Please contact Super Admin.`,
        });
      }
    }

    // 3. Check if temple admin/staff has no assigned temple
    if (['Temple Admin', 'Accountant', 'Counter Staff'].includes(user.role?.name) && !user.templeId) {
      return res.status(403).json({
        success: false,
        code: 'TEMPLE_NOT_REGISTERED',
        message: 'Your temple is not registered on the platform. Please contact Platform Admin or subscribe to a plan on our official website.',
      });
    }

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user._id);

    // Save session
    await Session.create({
      userId: user._id,
      refreshToken,
      deviceInfo: {
        ip: req.ip,
        userAgent: req.headers['user-agent']
      },
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    user.lastLogin = new Date();
    user.failedLoginAttempts = 0;
    await user.save({ validateBeforeSave: false });

    // Clean user object before sending
    const userResponse = user.toObject();
    delete userResponse.password;

    const { logAudit } = require('../middlewares/auditMiddleware');
    await logAudit(
      { user: userResponse, ip: req.ip, get: req.get.bind(req), connection: req.connection }, 
      'LOGIN_SUCCESS', 
      'User', 
      userResponse._id, 
      { email: userResponse.email }
    );

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: {
        user: userResponse,
        accessToken,
        refreshToken
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Google OAuth Sign In / Sign Up
// @route   POST /api/v1/auth/google
// @access  Public
exports.googleLogin = async (req, res) => {
  try {
    const { email, firstName, lastName, phone, photoUrl, googleId } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Google email is required' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail })
      .populate('role')
      .populate('templeId', 'name');

    let isNewUser = false;
    if (!user) {
      isNewUser = true;
      let devoteeRole = await Role.findOne({ name: 'Devotee' });
      if (!devoteeRole) {
        devoteeRole = await Role.create({ name: 'Devotee', description: 'Devotee account' });
      }

      const randomPassword = Math.random().toString(36).slice(-10) + 'A1!';
      const hashedPassword = await bcrypt.hash(randomPassword, 10);

      user = await User.create({
        firstName: firstName || 'Devotee',
        lastName: lastName || '',
        email: normalizedEmail,
        phone: phone ? phone.trim() : undefined,
        password: hashedPassword,
        role: devoteeRole._id,
        isEmailVerified: true,
        status: 'active',
        profileImage: photoUrl || undefined,
        googleId: googleId || undefined,
      });

      user = await User.findById(user._id).populate('role').populate('templeId', 'name');
    } else {
      // If user exists and provides phone number that wasn't saved, update it
      let needsSave = false;
      if (phone && !user.phone) {
        user.phone = phone.trim();
        needsSave = true;
      }
      if (firstName && (!user.firstName || user.firstName === 'Devotee')) {
        user.firstName = firstName.trim();
        needsSave = true;
      }
      if (lastName && !user.lastName) {
        user.lastName = lastName.trim();
        needsSave = true;
      }
      if (needsSave) {
        await user.save();
      }
    }

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Your account is inactive or locked' });
    }

    const tokens = generateTokens(user._id);

    await Session.create({
      userId: user._id,
      refreshToken: tokens.refreshToken,
      deviceInfo: { ip: req.ip, userAgent: req.headers['user-agent'] },
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(200).json({
      success: true,
      message: 'Signed in with Google successfully',
      data: {
        user: userResponse,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        isNewUser,
      },
    });
  } catch (error) {
    console.error('Google login error:', error);
    res.status(500).json({ success: false, message: 'Google Authentication failed' });
  }
};

// @desc    Refresh token
// @route   POST /api/v1/auth/refresh
// @access  Public
exports.refresh = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({ success: false, message: 'Refresh token is required' });
    }

    const session = await Session.findOne({ refreshToken, isValid: true });
    if (!session) {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
    }

    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'refresh_secret');
      
      // Generate new tokens
      const tokens = generateTokens(decoded.id);

      // Invalidate old session and create a new one (rotation)
      session.isValid = false;
      await session.save();

      await Session.create({
        userId: decoded.id,
        refreshToken: tokens.refreshToken,
        deviceInfo: {
          ip: req.ip,
          userAgent: req.headers['user-agent']
        },
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      });

      res.status(200).json({
        success: true,
        data: tokens
      });
    } catch (err) {
      session.isValid = false;
      await session.save();
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
    }
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Logout user
// @route   POST /api/v1/auth/logout
// @access  Private
exports.logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (refreshToken) {
      await Session.findOneAndUpdate(
        { refreshToken },
        { isValid: false }
      );
    }
    
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Get current logged in user
// @route   GET /api/v1/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('role').populate('templeId', 'name');
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
