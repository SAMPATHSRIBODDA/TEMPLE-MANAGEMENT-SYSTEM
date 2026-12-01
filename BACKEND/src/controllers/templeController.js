const Temple = require('../models/Temple');
const Subscription = require('../models/Subscription');
const { resolveTargetTempleId } = require('../services/financeService');
const { emitLiveUpdate } = require('../utils/socketEmitter');
const { uploadToCloudinaryOptimized } = require('../utils/cloudinary');

// @desc    Get core temple data
// @route   GET /api/v1/temple/core-data
// @access  Public / Optional Protect
exports.getCoreData = async (req, res) => {
  try {
    const targetId = req.query?.templeId || req.user?.templeId;
    let temple = targetId
      ? await Temple.findById(targetId)
      : await Temple.findOne();
    if (!temple) {
      temple = await Temple.create({ name: 'Sri Venkateswara Swamy Temple' });
    }
    return res.status(200).json({ success: true, data: temple });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

// @desc    Get all active temples for public directory & mobile app temple selection
// @route   GET /api/v1/temple/public
// @access  Public
exports.getPublicTemples = async (req, res) => {
  try {
    const activeMobileSubs = await Subscription.find({
      status: { $in: ['Active', 'Trial'] },
    }).populate('planId');

    const allowedTempleIds = activeMobileSubs
      .filter((sub) => sub.planId && sub.planId.hasMobileApp === true)
      .map((sub) => sub.templeId);

    const query = allowedTempleIds.length > 0
      ? { status: 'active', _id: { $in: allowedTempleIds } }
      : { status: 'active' };

    const temples = await Temple.find(query)
      .select('name domain phone emergencyPhone helpDeskEmail helpDeskPhone helpDeskHours email address timings weekdayDarshan weekendDarshan breakTimings aartiTimings profileImage bannerImage taxId description festivals')
      .sort({ name: 1 })
      .lean();
    return res.status(200).json({ success: true, data: temples });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

// @desc    Update core temple data with optional image upload
// @route   POST /api/v1/temple/core-data
// @access  Private / Optional Protect
exports.updateCoreData = async (req, res) => {
  try {
    const {
      templeId,
      name,
      description,
      address,
      street,
      city,
      state,
      country,
      zipCode,
      landmark,
      mapsUrl,
      phone,
      emergencyPhone,
      helpDeskEmail,
      helpDeskPhone,
      helpDeskHours,
      email,
      taxId,
      weekdayDarshan,
      weekendDarshan,
      breakTimings,
      aartiTimings,
      timings,
      festivals,
    } = req.body;

    const targetTempleId = templeId || (req.user && req.user.templeId);
    let temple = targetTempleId ? await Temple.findById(targetTempleId) : await Temple.findOne();

    if (!temple) {
      temple = new Temple({ name: name || 'Sri Venkateswara Swamy Temple' });
    }

    if (name !== undefined) temple.name = name;
    if (description !== undefined) temple.description = description;
    if (phone !== undefined) temple.phone = phone;
    if (emergencyPhone !== undefined) temple.emergencyPhone = emergencyPhone;
    if (helpDeskEmail !== undefined) temple.helpDeskEmail = helpDeskEmail;
    if (helpDeskPhone !== undefined) temple.helpDeskPhone = helpDeskPhone;
    if (helpDeskHours !== undefined) temple.helpDeskHours = helpDeskHours;
    if (email !== undefined) temple.email = email;
    if (taxId !== undefined) temple.taxId = taxId;

    if (weekdayDarshan !== undefined) temple.weekdayDarshan = weekdayDarshan;
    if (weekendDarshan !== undefined) temple.weekendDarshan = weekendDarshan;
    if (breakTimings !== undefined) temple.breakTimings = breakTimings;
    if (aartiTimings !== undefined) temple.aartiTimings = aartiTimings;

    // Handle address
    let newAddress = temple.address || {};
    if (typeof address === 'string') {
      try {
        const parsed = JSON.parse(address);
        newAddress = { ...newAddress, ...parsed };
      } catch {
        newAddress.street = address;
      }
    } else if (address && typeof address === 'object') {
      newAddress = { ...newAddress, ...address };
    }
    if (street !== undefined) newAddress.street = street;
    if (city !== undefined) newAddress.city = city;
    if (state !== undefined) newAddress.state = state;
    if (country !== undefined) newAddress.country = country;
    if (zipCode !== undefined) newAddress.zipCode = zipCode;
    if (landmark !== undefined) newAddress.landmark = landmark;
    if (mapsUrl !== undefined) newAddress.mapsUrl = mapsUrl;
    temple.address = newAddress;

    // Handle timings
    if (timings) {
      try {
        temple.timings = typeof timings === 'string' ? JSON.parse(timings) : timings;
      } catch (e) {
        console.error('Error parsing timings', e);
      }
    }

    if (festivals) {
      try {
        temple.festivals = typeof festivals === 'string' ? JSON.parse(festivals) : festivals;
      } catch (e) {
        console.error('Error parsing festivals', e);
      }
    }

    // Handle uploaded files (profileImage and bannerImage) with auto-optimization
    if (req.files) {
      if (req.files.profileImage && req.files.profileImage[0]) {
        temple.profileImage = await uploadToCloudinaryOptimized(
          req.files.profileImage[0].path,
          'temple-logos'
        );
      }
      if (req.files.bannerImage && req.files.bannerImage[0]) {
        temple.bannerImage = await uploadToCloudinaryOptimized(
          req.files.bannerImage[0].path,
          'temple-banners'
        );
      }
    }
    if (req.file && req.file.path) {
      temple.profileImage = await uploadToCloudinaryOptimized(req.file.path, 'temple-logos');
    }
    if (req.body.profileImage && typeof req.body.profileImage === 'string') {
      temple.profileImage = await uploadToCloudinaryOptimized(req.body.profileImage, 'temple-logos');
    }
    if (req.body.bannerImage && typeof req.body.bannerImage === 'string') {
      temple.bannerImage = await uploadToCloudinaryOptimized(req.body.bannerImage, 'temple-banners');
    }

    await temple.save();
    emitLiveUpdate(req, 'temple', { type: 'TEMPLE_UPDATED', templeId: temple._id });
    return res.status(200).json({ success: true, data: temple });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

// ==========================================
// FESTIVALS
// ==========================================

// @desc    Get festivals for a temple
// @route   GET /api/v1/temple/festivals
// @access  Public or Private
exports.getFestivals = async (req, res) => {
  try {
    const templeId = req.query.templeId || req.user?.templeId;
    const temple = templeId
      ? await Temple.findById(templeId).select('name festivals profileImage bannerImage')
      : await Temple.findOne().select('name festivals profileImage bannerImage');
    if (!temple) return res.status(200).json({ success: true, data: [] });
    return res.status(200).json({ success: true, data: temple.festivals || [], templeName: temple.name });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add or update a festival in temple
// @route   POST /api/v1/temple/festivals
// @access  Private (Temple Admin, Super Admin)
exports.addOrUpdateFestival = async (req, res) => {
  try {
    const templeId = await resolveTargetTempleId(req, req.body?.templeId);
    if (!templeId) return res.status(400).json({ success: false, message: 'Temple ID required' });

    const festivalData = {
      id: req.body.id || `fest_${Date.now()}`,
      name: req.body.name,
      date: req.body.date,
      startDate: req.body.startDate || req.body.date,
      endDate: req.body.endDate,
      duration: req.body.duration,
      type: req.body.type || 'Annual Brahmotsavam',
      location: req.body.location,
      expectedCrowd: req.body.expectedCrowd,
      description: req.body.description,
      notes: req.body.notes,
      bannerUrl: req.body.bannerUrl,
      imageUrl: req.body.imageUrl,
      youtubeUrl: req.body.youtubeUrl,
      isActive: req.body.isActive !== false,
    };

    const temple = await Temple.findById(templeId);
    if (!temple) return res.status(404).json({ success: false, message: 'Temple not found' });

    if (!temple.festivals) temple.festivals = [];

    const existingIdx = temple.festivals.findIndex((f) => f.id === festivalData.id);
    if (existingIdx >= 0) {
      temple.festivals[existingIdx] = festivalData;
    } else {
      temple.festivals.push(festivalData);
    }

    await temple.save();
    emitLiveUpdate(req, 'temple', { type: 'FESTIVAL_UPDATED', templeId });
    return res.status(200).json({ success: true, data: temple.festivals });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete festival from temple
// @route   DELETE /api/v1/temple/festivals/:id
// @access  Private (Temple Admin, Super Admin)
exports.deleteFestival = async (req, res) => {
  try {
    const templeId = await resolveTargetTempleId(req, req.query?.templeId);
    if (!templeId) return res.status(400).json({ success: false, message: 'Temple ID required' });

    const temple = await Temple.findById(templeId);
    if (!temple) return res.status(404).json({ success: false, message: 'Temple not found' });

    temple.festivals = (temple.festivals || []).filter((f) => f.id !== req.params.id);
    await temple.save();
    emitLiveUpdate(req, 'temple', { type: 'FESTIVAL_DELETED', templeId });
    return res.status(200).json({ success: true, data: temple.festivals });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// ==========================================
// LIVE STREAMS & DARSHAN BROADCASTS
// ==========================================

// @desc    Get live streams for a temple
// @route   GET /api/v1/temple/live-streams
// @access  Public or Private
// ==========================================
// CRUD FOR MULTI-TEMPLE SYSTEM (Super Admin / Admin)
// ==========================================

// @desc    Get all temples
// @route   GET /api/v1/temple
// @access  Private (Super Admin)
exports.getTemples = async (req, res) => {
  try {
    const temples = await Temple.find().sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: temples });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new temple
// @route   POST /api/v1/temple
// @access  Private (Super Admin)
exports.createTemple = async (req, res) => {
  try {
    const temple = await Temple.create(req.body);
    emitLiveUpdate(req, 'temple', { type: 'TEMPLE_CREATED', templeId: temple._id });
    return res.status(201).json({ success: true, data: temple });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Get single temple by ID
// @route   GET /api/v1/temple/:id
// @access  Private
exports.getTempleById = async (req, res) => {
  try {
    const temple = await Temple.findById(req.params.id);
    if (!temple) return res.status(404).json({ success: false, message: 'Temple not found' });
    return res.status(200).json({ success: true, data: temple });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update temple by ID
// @route   PUT /api/v1/temple/:id
// @access  Private (Super Admin, Temple Admin)
exports.updateTemple = async (req, res) => {
  try {
    const temple = await Temple.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!temple) return res.status(404).json({ success: false, message: 'Temple not found' });
    emitLiveUpdate(req, 'temple', { type: 'TEMPLE_UPDATED', templeId: temple._id });
    return res.status(200).json({ success: true, data: temple });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete temple
// @route   DELETE /api/v1/temple/:id
// @access  Private (Super Admin)
exports.deleteTemple = async (req, res) => {
  try {
    const temple = await Temple.findByIdAndDelete(req.params.id);
    if (!temple) return res.status(404).json({ success: false, message: 'Temple not found' });
    emitLiveUpdate(req, 'temple', { type: 'TEMPLE_DELETED', templeId: req.params.id });
    return res.status(200).json({ success: true, data: {} });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
