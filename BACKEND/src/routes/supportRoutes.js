const express = require('express');
const router = express.Router();
const supportController = require('../controllers/supportController');
const { protect, optionalProtect, authorize } = require('../middlewares/authMiddleware');

// Public route to submit tickets (Web inquiries or devotee support)
router.post('/tickets', optionalProtect, supportController.createTicket);

// Devotee viewing their own tickets
router.get('/my-tickets', optionalProtect, supportController.getMyTickets);

// Super Admin support desk endpoints
router.get('/tickets', protect, supportController.getTickets);
router.put('/tickets/:id', protect, supportController.updateTicket);

module.exports = router;
