const TicketCategory = require('../models/TicketCategory');
const Temple = require('../models/Temple');
const { emitLiveUpdate } = require('../utils/socketEmitter');
const { resolveTempleFilter, resolveTargetTempleId } = require('../services/financeService');

exports.getCategories = async (req, res) => {
  try {
    let filter = {};
    if (req.user) {
      filter = resolveTempleFilter(req, req.query.templeId);
    } else if (req.query.templeId && req.query.templeId !== 'all') {
      filter = { templeId: req.query.templeId };
    } else {
      const defaultTemple = await Temple.findOne({ status: 'active' }).select('_id').lean()
        || await Temple.findOne().select('_id').lean();
      if (defaultTemple?._id) {
        filter = { templeId: defaultTemple._id };
      }
    }

    const categories = await TicketCategory.find(filter).sort({ sectionName: 1, price: 1 });
    return res.json({ success: true, data: categories });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

exports.updateCategories = async (req, res) => {
  try {
    const { items, sectionName, templeId: explicitTempleId } = req.body;
    const templeId = await resolveTargetTempleId(req, explicitTempleId);
    if (!templeId) {
      return res.status(400).json({ success: false, message: 'No temple associated with account' });
    }

    if (!Array.isArray(items)) {
      return res.status(400).json({ success: false, message: 'items array is required' });
    }

    const sanitizedItems = items
      .filter((item) => item && String(item.name || '').trim().length > 0)
      .map((item) => ({
        templeId,
        name: String(item.name).trim(),
        price: Math.max(0, Number(item.price) || 0),
        sectionName: String(sectionName || item.sectionName || 'General').trim(),
        description: String(item.description || '').trim(),
        timeSlots: Array.isArray(item.timeSlots)
          ? item.timeSlots.filter(Boolean)
          : typeof item.timeSlots === 'string'
          ? item.timeSlots.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        availableInMobile: item.availableInMobile !== undefined ? Boolean(item.availableInMobile) : true,
        maxPersons: Math.max(1, Number(item.maxPersons) || 6),
        dailyQuota: Number(item.dailyQuota) || 1000,
        isActive: item.isActive !== undefined ? Boolean(item.isActive) : true,
      }));

    if (sectionName) {
      await TicketCategory.deleteMany({ templeId, sectionName: String(sectionName).trim() });
      if (sanitizedItems.length > 0) {
        await TicketCategory.insertMany(sanitizedItems);
      }
    } else {
      await TicketCategory.deleteMany({ templeId });
      if (sanitizedItems.length > 0) {
        await TicketCategory.insertMany(sanitizedItems);
      }
    }

    emitLiveUpdate(req, 'pricing', { type: 'CATEGORIES_UPDATED', templeId, sectionName });
    return res.json({ success: true, data: sanitizedItems });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};
