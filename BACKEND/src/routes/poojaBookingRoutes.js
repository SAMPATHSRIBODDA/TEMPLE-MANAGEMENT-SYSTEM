const express = require('express');
const router = express.Router();
const controller = require('../controllers/poojaBookingController');
const { protect, optionalProtect, authorize } = require('../middlewares/authMiddleware');

// Devotee booking endpoints
router.post('/book', optionalProtect, controller.createBooking);
router.post('/', optionalProtect, controller.createBooking);
router.get('/my-bookings', protect, controller.getMyBookings);

// Admin, Accountant & Counter management
router.get('/', protect, controller.getAllBookings);
router.post('/collect-cash', protect, authorize('Super Admin', 'Temple Admin', 'Counter Staff', 'Accountant'), controller.collectCash);
router.post('/scan-attendance', protect, authorize('Super Admin', 'Temple Admin', 'Counter Staff', 'Accountant'), controller.scanAttendance);

module.exports = router;
