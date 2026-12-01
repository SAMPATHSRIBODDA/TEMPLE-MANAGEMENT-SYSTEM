const express = require('express');
const router = express.Router();
const bannerController = require('../controllers/bannerController');
const { protect, authorize } = require('../middlewares/authMiddleware');

// Public route for Mobile App Home Screen
router.get('/public', bannerController.getPublicBanners);

// Protected management routes for Temple Admin & Super Admin
router.use(protect);
router.route('/')
  .get(bannerController.getBanners)
  .post(authorize('Super Admin', 'Temple Admin'), bannerController.createBanner);

router.route('/:id')
  .put(authorize('Super Admin', 'Temple Admin'), bannerController.updateBanner)
  .delete(authorize('Super Admin', 'Temple Admin'), bannerController.deleteBanner);

module.exports = router;
