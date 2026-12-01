const express = require('express');
const router = express.Router();
const ticketCategoryController = require('../controllers/ticketCategoryController');
const { protect, optionalProtect, authorize } = require('../middlewares/authMiddleware');

router.get('/', optionalProtect, ticketCategoryController.getCategories);
router.post('/bulk', protect, authorize('Super Admin', 'Temple Admin'), ticketCategoryController.updateCategories);

module.exports = router;
