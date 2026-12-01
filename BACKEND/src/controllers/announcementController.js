const Announcement = require('../models/Announcement');
const Temple = require('../models/Temple');
const { resolveTempleFilter, resolveTargetTempleId } = require('../services/financeService');
const { emitLiveUpdate } = require('../utils/socketEmitter');

// @desc    Get announcements (Admin / Temple Admin)
// @route   GET /api/v1/announcements
// @access  Private (Super Admin, Temple Admin)
exports.getAnnouncements = async (req, res) => {
  try {
    const roleName = req.user?.role?.name;
    let query = {};
    if (roleName !== 'Super Admin' && req.user?.templeId) {
      query = {
        $or: [
          { templeId: req.user.templeId },
          { templeId: null },
          { targetAudience: 'All' },
        ],
      };
    }

    const announcements = await Announcement.find(query)
      .sort({ createdAt: -1 })
      .populate('templeId', 'name profileImage')
      .lean();
    return res.status(200).json({ success: true, data: announcements });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

// @desc    Get public published announcements for Official Website & Mobile App
// @route   GET /api/v1/announcements/public
// @access  Public
exports.getPublicAnnouncements = async (req, res) => {
  try {
    const { audience = 'All', templeId } = req.query;
    const query = { status: 'Published' };

    if (audience && audience !== 'All') {
      query.targetAudience = { $in: [audience, 'All', 'Devotees', 'Website Public'] };
    }

    if (templeId && templeId !== 'all' && templeId !== 'tirtha-default') {
      query.$or = [
        { templeId },
        { templeId: null },
        { templeId: { $exists: false } },
      ];
    }

    const announcements = await Announcement.find(query)
      .populate('templeId', 'name profileImage')
      .sort({ publishDate: -1, createdAt: -1 })
      .limit(30)
      .lean();

    return res.status(200).json({ success: true, data: announcements });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

// @desc    Create announcement (Super Admin or Temple Admin)
// @route   POST /api/v1/announcements
// @access  Private (Super Admin, Temple Admin)
exports.createAnnouncement = async (req, res) => {
  try {
    const { title, content, category, targetAudience, imageUrl, featuredOnWebsite, status } = req.body;
    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Title and content are required.' });
    }

    let targetTempleId = req.body.templeId;
    let templeName = req.body.templeName;

    // If Temple Admin, automatically bind their temple
    if (req.user?.role?.name !== 'Super Admin' && req.user?.templeId) {
      targetTempleId = req.user.templeId;
    }

    if (targetTempleId) {
      const t = await Temple.findById(targetTempleId).select('name');
      if (t) templeName = t.name;
    }

    const announcement = await Announcement.create({
      title: title.trim(),
      content: content.trim(),
      category: category || 'Festival & Utsav',
      targetAudience: targetAudience || 'All',
      templeId: targetTempleId || undefined,
      templeName: templeName || 'All Sanctuaries',
      imageUrl: imageUrl ? imageUrl.trim() : undefined,
      featuredOnWebsite: featuredOnWebsite !== false,
      status: status || 'Published',
    });

    emitLiveUpdate(req, 'announcements', { type: 'ANNOUNCEMENT_CREATED', id: announcement._id, templeId: targetTempleId });

    return res.status(201).json({ success: true, data: announcement });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update announcement
// @route   PUT /api/v1/announcements/:id
// @access  Private (Super Admin, Temple Admin)
exports.updateAnnouncement = async (req, res) => {
  try {
    const announcement = await Announcement.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!announcement) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }
    emitLiveUpdate(req, 'announcements', { type: 'ANNOUNCEMENT_UPDATED', id: announcement._id });
    return res.status(200).json({ success: true, data: announcement });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete announcement
// @route   DELETE /api/v1/announcements/:id
// @access  Private (Super Admin, Temple Admin)
exports.deleteAnnouncement = async (req, res) => {
  try {
    const announcement = await Announcement.findByIdAndDelete(req.params.id);
    if (!announcement) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }
    emitLiveUpdate(req, 'announcements', { type: 'ANNOUNCEMENT_DELETED', id: req.params.id });
    return res.status(200).json({ success: true, data: {} });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};
