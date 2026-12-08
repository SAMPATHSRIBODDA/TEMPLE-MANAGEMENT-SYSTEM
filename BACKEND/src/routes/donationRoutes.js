const express = require('express');
const router = express.Router();
const donationController = require('../controllers/donationController');
const { protect, optionalProtect, authorize } = require('../middlewares/authMiddleware');

// Public / Devotee endpoints
router.get('/categories', optionalProtect, donationController.getDonationCategories);
router.get('/my-history', optionalProtect, donationController.getMyDonations);
router.post('/razorpay-order', optionalProtect, donationController.createRazorpayDonationOrder);
router.post('/verify-payment', optionalProtect, donationController.verifyRazorpayDonation);
router.get('/optimized-sort', protect, donationController.getDonationsSortedByCPP);

// Staff / Admin endpoints
router
  .route('/schemes/admin')
  .post(protect, authorize('Super Admin', 'Temple Admin'), donationController.addOrUpdateDonationScheme);
router
  .route('/schemes/admin/:id')
  .delete(protect, authorize('Super Admin', 'Temple Admin'), donationController.deleteDonationScheme);

router
  .route('/')
  .get(protect, donationController.getDonations)
  .post(protect, authorize('Super Admin', 'Temple Admin', 'Counter Staff', 'Accountant'), donationController.createDonation);

// Single receipt lookup
router.get('/:id', optionalProtect, donationController.getDonationById);
router.delete('/:id', protect, authorize('Super Admin', 'Temple Admin'), donationController.deleteDonation);

module.exports = router;
