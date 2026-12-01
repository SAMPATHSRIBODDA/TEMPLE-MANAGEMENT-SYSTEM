const Pooja = require('../models/Pooja');
const { emitLiveUpdate } = require('../utils/socketEmitter');
const { resolveTempleFilter, resolveTargetTempleId } = require('../services/financeService');

// @desc    Get all pujas
// @route   GET /api/v1/pujas or /api/v1/poojas
// @access  Public / Optional Auth
exports.getPujas = async (req, res) => {
  try {
    const { page = 1, limit = 50, search = '', templeId, category, duration, status } = req.query;
    const query = { ...resolveTempleFilter(req, templeId) };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { deityName: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (duration && duration !== 'All') {
      query.duration = duration;
    }

    // Default to active if requested by devotee or unauthenticated unless explicitly requested
    if (status) {
      if (status !== 'all') {
        query.status = status;
      }
    } else if (!req.user || req.user?.role?.name === 'Devotee') {
      query.status = 'active';
    }

    const pujas = await Pooja.find(query)
      .populate('templeId', 'name location city')
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))
      .exec();

    const count = await Pooja.countDocuments(query);

    res.status(200).json({
      success: true,
      data: pujas,
      pagination: {
        total: count,
        page: Number(page),
        pages: Math.ceil(count / Number(limit)),
        limit: Number(limit)
      }
    });
  } catch (error) {
    console.error('getPujas error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Create new puja
// @route   POST /api/v1/pujas or /api/v1/poojas
// @access  Private
exports.createPuja = async (req, res) => {
  try {
    const targetTempleId = await resolveTargetTempleId(req, req.body.templeId);
    if (!targetTempleId) {
      return res.status(400).json({ success: false, message: 'No active temple available' });
    }
    req.body.templeId = targetTempleId;

    // Handle parsed schedule and prasadam objects if passed as JSON strings
    if (typeof req.body.scheduleBreakdown === 'string') {
      try {
        req.body.scheduleBreakdown = JSON.parse(req.body.scheduleBreakdown);
      } catch (e) {
        req.body.scheduleBreakdown = [];
      }
    }
    if (typeof req.body.prasadamSubscription === 'string') {
      try {
        req.body.prasadamSubscription = JSON.parse(req.body.prasadamSubscription);
      } catch (e) {
        req.body.prasadamSubscription = { included: false, frequency: 'None', items: [] };
      }
    }
    if (typeof req.body.images === 'string') {
      try {
        req.body.images = JSON.parse(req.body.images);
      } catch (e) {
        req.body.images = [req.body.images];
      }
    }

    const puja = await Pooja.create(req.body);
    emitLiveUpdate(req, 'pujas', { type: 'PUJA_CREATED', data: puja });
    res.status(201).json({ success: true, data: puja });
  } catch (error) {
    console.error('createPuja error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Get single puja
// @route   GET /api/v1/pujas/:id
// @access  Public / Optional Auth
exports.getPuja = async (req, res) => {
  try {
    const query = { _id: req.params.id };
    if (req.user && req.user?.role?.name !== 'Devotee') {
      Object.assign(query, resolveTempleFilter(req));
    }
    const puja = await Pooja.findOne(query).populate('templeId', 'name location city logo');
    if (!puja) return res.status(404).json({ success: false, message: 'Puja not found' });
    res.status(200).json({ success: true, data: puja });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Update puja
// @route   PUT /api/v1/pujas/:id
// @access  Private
exports.updatePuja = async (req, res) => {
  try {
    if (typeof req.body.scheduleBreakdown === 'string') {
      try {
        req.body.scheduleBreakdown = JSON.parse(req.body.scheduleBreakdown);
      } catch (e) {
        req.body.scheduleBreakdown = [];
      }
    }
    if (typeof req.body.prasadamSubscription === 'string') {
      try {
        req.body.prasadamSubscription = JSON.parse(req.body.prasadamSubscription);
      } catch (e) {
        req.body.prasadamSubscription = { included: false, frequency: 'None', items: [] };
      }
    }
    if (typeof req.body.images === 'string') {
      try {
        req.body.images = JSON.parse(req.body.images);
      } catch (e) {
        req.body.images = [req.body.images];
      }
    }

    const puja = await Pooja.findOneAndUpdate(
      { _id: req.params.id, ...resolveTempleFilter(req) },
      req.body,
      { new: true, runValidators: true }
    );
    if (!puja) return res.status(404).json({ success: false, message: 'Puja not found' });
    emitLiveUpdate(req, 'pujas', { type: 'PUJA_UPDATED', data: puja });
    res.status(200).json({ success: true, data: puja });
  } catch (error) {
    console.error('updatePuja error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Delete puja
// @route   DELETE /api/v1/pujas/:id
// @access  Private
exports.deletePuja = async (req, res) => {
  try {
    const puja = await Pooja.findOneAndDelete({ _id: req.params.id, ...resolveTempleFilter(req) });
    if (!puja) return res.status(404).json({ success: false, message: 'Puja not found' });
    emitLiveUpdate(req, 'pujas', { type: 'PUJA_DELETED' });
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
