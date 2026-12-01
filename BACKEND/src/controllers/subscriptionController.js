const Subscription = require('../models/Subscription');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const { emitLiveUpdate } = require('../utils/socketEmitter');

exports.getPlans = async (req, res) => {
  try {
    const plans = await SubscriptionPlan.find().sort({ monthlyPrice: 1 });
    return res.status(200).json({ success: true, data: plans });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.createPlan = async (req, res) => {
  try {
    const plan = await SubscriptionPlan.create(req.body);
    emitLiveUpdate(req, 'subscriptions', { type: 'PLAN_CREATED' });
    return res.status(201).json({ success: true, data: plan });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.updatePlan = async (req, res) => {
  try {
    const plan = await SubscriptionPlan.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
    emitLiveUpdate(req, 'subscriptions', { type: 'PLAN_UPDATED' });
    return res.status(200).json({ success: true, data: plan });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.deletePlan = async (req, res) => {
  try {
    const plan = await SubscriptionPlan.findByIdAndDelete(req.params.id);
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
    emitLiveUpdate(req, 'subscriptions', { type: 'PLAN_DELETED' });
    return res.status(200).json({ success: true, data: {} });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getSubscriptions = async (req, res) => {
  try {
    const subscriptions = await Subscription.find()
      .populate('templeId', 'name _id status')
      .populate('planId', 'name monthlyPrice yearlyPrice maxLicenses')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: subscriptions });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.createSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.create(req.body);
    emitLiveUpdate(req, 'subscriptions', { type: 'SUBSCRIPTION_CREATED' });
    return res.status(201).json({ success: true, data: subscription });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate('templeId', 'name _id')
      .populate('planId', 'name monthlyPrice yearlyPrice');
    if (!subscription) return res.status(404).json({ success: false, message: 'Subscription not found' });
    emitLiveUpdate(req, 'subscriptions', { type: 'SUBSCRIPTION_UPDATED' });
    return res.status(200).json({ success: true, data: subscription });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};
