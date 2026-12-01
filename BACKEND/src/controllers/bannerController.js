const Banner = require('../models/Banner');
const { resolveTempleFilter, resolveTargetTempleId } = require('../services/financeService');
const { emitLiveUpdate } = require('../utils/socketEmitter');

// @desc    Get banners for temple management
// @route   GET /api/v1/banners
// @access  Private (Temple Admin, Super Admin)
exports.getBanners = async (req, res) => {
  try {
    const filter = resolveTempleFilter(req, req.query.templeId);
    const banners = await Banner.find(filter)
      .populate('templeId', 'name profileImage')
      .sort({ priority: 1, createdAt: -1 });
    return res.status(200).json({ success: true, data: banners });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get public active banners for Mobile App Home Screen
// @route   GET /api/v1/banners/public
// @access  Public
exports.getPublicBanners = async (req, res) => {
  try {
    const { templeId } = req.query;
    const query = { isActive: true };

    if (templeId && templeId !== 'all' && templeId !== 'tirtha-default') {
      query.templeId = templeId;
    }

    const banners = await Banner.find(query)
      .populate('templeId', 'name')
      .sort({ priority: 1, createdAt: -1 })
      .limit(10)
      .lean();

    return res.status(200).json({ success: true, data: banners });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new festival banner
// @route   POST /api/v1/banners
// @access  Private (Temple Admin, Super Admin)
exports.createBanner = async (req, res) => {
  try {
    const templeId = await resolveTargetTempleId(req, req.body?.templeId);
    if (!templeId) {
      return res.status(400).json({ success: false, message: 'No temple associated with this account' });
    }

    const { title, note, imageUrl, targetScreen, festivalName, startDate, endDate, priority, type, isActive } = req.body;
    if (!title || !imageUrl) {
      return res.status(400).json({ success: false, message: 'Title and image URL are required for the banner.' });
    }

    let optimizedImageUrl = imageUrl.trim();
    if (optimizedImageUrl.includes('res.cloudinary.com') && optimizedImageUrl.includes('/upload/') && !optimizedImageUrl.includes('/f_auto')) {
      optimizedImageUrl = optimizedImageUrl.replace('/upload/', '/upload/f_auto,q_auto/');
    }

    const banner = await Banner.create({
      templeId,
      title: title.trim(),
      note: note ? note.trim() : '',
      imageUrl: optimizedImageUrl,
      targetScreen: targetScreen || 'Festivals',
      festivalName: festivalName ? festivalName.trim() : '',
      startDate: startDate || new Date(),
      endDate: endDate || undefined,
      priority: Number(priority) || 1,
      type: type || 'Festival',
      isActive: isActive !== false,
    });

    emitLiveUpdate(req, 'banners', { type: 'BANNER_CREATED', templeId });
    return res.status(201).json({ success: true, data: banner });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update banner
// @route   PUT /api/v1/banners/:id
// @access  Private (Temple Admin, Super Admin)
exports.updateBanner = async (req, res) => {
  try {
    const filter = { _id: req.params.id, ...resolveTempleFilter(req) };
    const banner = await Banner.findOneAndUpdate(filter, req.body, { new: true, runValidators: true });
    if (!banner) {
      return res.status(404).json({ success: false, message: 'Banner not found' });
    }
    emitLiveUpdate(req, 'banners', { type: 'BANNER_UPDATED' });
    return res.status(200).json({ success: true, data: banner });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete banner
// @route   DELETE /api/v1/banners/:id
// @access  Private (Temple Admin, Super Admin)
exports.deleteBanner = async (req, res) => {
  try {
    const filter = { _id: req.params.id, ...resolveTempleFilter(req) };
    const banner = await Banner.findOneAndDelete(filter);
    if (!banner) {
      return res.status(404).json({ success: false, message: 'Banner not found' });
    }
    emitLiveUpdate(req, 'banners', { type: 'BANNER_DELETED' });
    return res.status(200).json({ success: true, data: {} });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
