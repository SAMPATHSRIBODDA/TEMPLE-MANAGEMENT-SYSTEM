const express = require('express');
const router = express.Router();
const announcementController = require('../controllers/announcementController');
const { protect, authorize } = require('../middlewares/authMiddleware');

// Public route for Official Website and Mobile App
router.get('/public', announcementController.getPublicAnnouncements);

// Protected management routes for Temple Admin & Super Admin
router.use(protect);
router.route('/')
  .get(announcementController.getAnnouncements)
  .post(authorize('Super Admin', 'Temple Admin'), announcementController.createAnnouncement);

router.route('/:id')
  .put(authorize('Super Admin', 'Temple Admin'), announcementController.updateAnnouncement)
  .delete(authorize('Super Admin', 'Temple Admin'), announcementController.deleteAnnouncement);

module.exports = router;
