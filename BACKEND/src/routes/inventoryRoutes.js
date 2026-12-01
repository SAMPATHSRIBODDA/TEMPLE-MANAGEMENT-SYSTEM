const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

router.route('/purchases')
  .get(inventoryController.getPurchases)
  .post(inventoryController.createPurchase);

router.route('/usage')
  .get(inventoryController.getUsages)
  .post(inventoryController.createUsage);

router.route('/vendors')
  .get(inventoryController.getVendors)
  .post(inventoryController.createVendor);

router
  .route('/')
  .get(inventoryController.getProducts)
  .post(inventoryController.createProduct);

router
  .route('/:id')
  .get(inventoryController.getProduct)
  .put(inventoryController.updateProduct)
  .delete(inventoryController.deleteProduct);

module.exports = router;
