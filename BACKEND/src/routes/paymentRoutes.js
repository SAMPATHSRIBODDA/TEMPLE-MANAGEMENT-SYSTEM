const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { optionalProtect } = require('../middlewares/authMiddleware');

router.post('/order', optionalProtect, paymentController.createPaymentOrder);
router.get('/checkout', paymentController.renderCheckout);

module.exports = router;
