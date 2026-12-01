const mongoose = require('mongoose');
const InventoryProduct = require('../models/InventoryProduct');
const InventoryPurchase = require('../models/InventoryPurchase');
const InventoryUsage = require('../models/InventoryUsage');
const InventoryVendor = require('../models/InventoryVendor');
const Temple = require('../models/Temple');
const { emitLiveUpdate } = require('../utils/socketEmitter');
const { resolveTempleFilter } = require('../services/financeService');

const resolveTempleId = async (req) => {
  if (req.body?.templeId) return req.body.templeId;
  if (req.user?.templeId) return req.user.templeId;
  const first = await Temple.findOne().select('_id');
  return first?._id;
};

// --- Products / Current Stock ---
exports.getProducts = async (req, res) => {
  try {
    const { page = 1, limit = 25, search = '' } = req.query;
    const query = { ...resolveTempleFilter(req, req.query.templeId) };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
      ];
    }

    const parsedLimit = Math.min(200, Math.max(1, Number(limit) || 25));
    const parsedPage = Math.max(1, Number(page) || 1);

    const [products, count] = await Promise.all([
      InventoryProduct.find(query)
        .sort({ createdAt: -1 })
        .limit(parsedLimit)
        .skip((parsedPage - 1) * parsedLimit),
      InventoryProduct.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: products,
      pagination: { total: count, page: parsedPage, pages: Math.ceil(count / parsedLimit), limit: parsedLimit },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createProduct = async (req, res) => {
  try {
    const templeId = await resolveTempleId(req);
    const product = await InventoryProduct.create({ ...req.body, templeId });
    emitLiveUpdate(req, 'inventory', { type: 'PRODUCT_CREATED' });
    return res.status(201).json({ success: true, data: product });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.getProduct = async (req, res) => {
  try {
    const filter = { _id: req.params.id, ...resolveTempleFilter(req) };
    const product = await InventoryProduct.findOne(filter);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    return res.status(200).json({ success: true, data: product });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const filter = { _id: req.params.id, ...resolveTempleFilter(req) };
    const product = await InventoryProduct.findOneAndUpdate(filter, req.body, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    emitLiveUpdate(req, 'inventory', { type: 'PRODUCT_UPDATED' });
    return res.status(200).json({ success: true, data: product });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const filter = { _id: req.params.id, ...resolveTempleFilter(req) };
    const product = await InventoryProduct.findOneAndDelete(filter);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    emitLiveUpdate(req, 'inventory', { type: 'PRODUCT_DELETED' });
    return res.status(200).json({ success: true, data: {} });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// --- Stock Purchases (Inward) ---
exports.getPurchases = async (req, res) => {
  try {
    const filter = resolveTempleFilter(req, req.query.templeId);
    const purchases = await InventoryPurchase.find(filter)
      .populate('vendorId', 'name')
      .populate('productId', 'name unit')
      .populate('purchasedBy', 'firstName lastName')
      .sort({ purchaseDate: -1 })
      .limit(200);
    return res.status(200).json({ success: true, data: purchases });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createPurchase = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const templeId = await resolveTempleId(req);
    const { vendorId, productId, quantity, unitPrice, invoiceNumber, purchaseDate } = req.body;
    const qty = Number(quantity);
    const price = Number(unitPrice);
    if (!productId || !vendorId || !Number.isFinite(qty) || qty <= 0) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: 'Vendor, product, and positive quantity are required' });
    }

    const totalPrice = (Number.isFinite(price) ? price : 0) * qty;
    const [purchase] = await InventoryPurchase.create(
      [{
        templeId,
        vendorId,
        productId,
        quantity: qty,
        unitPrice: price || 0,
        totalPrice,
        invoiceNumber: invoiceNumber || `INV-${Date.now()}`,
        purchaseDate: purchaseDate || new Date(),
        purchasedBy: req.user._id,
      }],
      { session }
    );

    await InventoryProduct.findByIdAndUpdate(productId, { $inc: { currentStock: qty } }, { session });

    await session.commitTransaction();
    session.endSession();
    emitLiveUpdate(req, 'inventory', { type: 'PURCHASE_CREATED' });
    return res.status(201).json({ success: true, data: purchase });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    return res.status(400).json({ success: false, message: error.message });
  }
};

// --- Stock Usage (Outward) ---
exports.getUsages = async (req, res) => {
  try {
    const filter = resolveTempleFilter(req, req.query.templeId);
    const usages = await InventoryUsage.find(filter)
      .populate('productId', 'name unit')
      .populate('usedBy', 'firstName lastName')
      .sort({ usageDate: -1 })
      .limit(200);
    return res.status(200).json({ success: true, data: usages });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createUsage = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const templeId = await resolveTempleId(req);
    const { productId, quantityUsed, purpose, usageDate } = req.body;
    const qty = Number(quantityUsed);
    if (!productId || !purpose || !Number.isFinite(qty) || qty <= 0) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: 'Product, purpose, and positive quantityUsed are required' });
    }

    const product = await InventoryProduct.findById(productId).session(session);
    if (!product) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    const avail = Number(product.currentStock) || 0;
    if (avail < qty) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: `Insufficient stock (${avail} available)` });
    }

    product.currentStock = avail - qty;
    await product.save({ session });

    const [usage] = await InventoryUsage.create(
      [{
        templeId,
        productId,
        quantityUsed: qty,
        purpose,
        usageDate: usageDate || new Date(),
        usedBy: req.user._id,
      }],
      { session }
    );

    await session.commitTransaction();
    session.endSession();
    emitLiveUpdate(req, 'inventory', { type: 'USAGE_CREATED' });
    return res.status(201).json({ success: true, data: usage });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    return res.status(400).json({ success: false, message: error.message });
  }
};

// --- Vendors ---
exports.getVendors = async (req, res) => {
  try {
    const filter = resolveTempleFilter(req, req.query.templeId);
    const vendors = await InventoryVendor.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: vendors });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createVendor = async (req, res) => {
  try {
    const templeId = await resolveTempleId(req);
    const vendor = await InventoryVendor.create({ ...req.body, templeId });
    emitLiveUpdate(req, 'inventory', { type: 'VENDOR_CREATED' });
    return res.status(201).json({ success: true, data: vendor });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};
