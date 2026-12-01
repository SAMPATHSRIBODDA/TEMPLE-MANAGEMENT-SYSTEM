const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscriptionController');
const { protect, authorize } = require('../middlewares/authMiddleware');

// Public endpoint so the official website & public pricing page can fetch dynamic subscription tiers
router.get('/plans', subscriptionController.getPlans);

router.use(protect);
router.use(authorize('Super Admin'));

router.route('/plans')
  .post(subscriptionController.createPlan);

router.route('/plans/:id')
  .put(subscriptionController.updatePlan)
  .delete(subscriptionController.deletePlan);

router.route('/')
  .get(subscriptionController.getSubscriptions)
  .post(subscriptionController.createSubscription);

router.route('/:id')
  .put(subscriptionController.updateSubscription);

module.exports = router;
