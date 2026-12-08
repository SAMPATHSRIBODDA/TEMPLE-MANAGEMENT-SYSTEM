const express = require('express');
const router = express.Router();
const controller = require('../controllers/functionBookingController');
const { protect, optionalProtect, authorize } = require('../middlewares/authMiddleware');

// Venues
router.get('/venues', optionalProtect, controller.getVenues);
router.get('/venues/:id', optionalProtect, controller.getVenueById);
router.post('/venues', protect, controller.createVenue);
router.put('/venues/:id', protect, controller.updateVenue);
router.delete('/venues/:id', protect, controller.deleteVenue);

// Slot Availability Check (Public / Devotees / Staff)
router.get('/check-availability', optionalProtect, controller.checkAvailability);

// Bookings
router.get('/', optionalProtect, controller.getBookings);
router.post('/', optionalProtect, controller.createBooking);
router.post('/:id/settle-balance', protect, authorize('Super Admin', 'Temple Admin', 'Counter Staff', 'Accountant'), controller.recordBalancePayment);
router.post('/:id/cancel', protect, controller.cancelBooking);

module.exports = router;
