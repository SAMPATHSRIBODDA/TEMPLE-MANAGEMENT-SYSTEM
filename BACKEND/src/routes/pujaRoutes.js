const express = require('express');
const router = express.Router();
const pujaController = require('../controllers/pujaController');
const { protect, optionalProtect } = require('../middlewares/authMiddleware');

router
  .route('/')
  .get(optionalProtect, pujaController.getPujas)
  .post(protect, pujaController.createPuja);

router
  .route('/:id')
  .get(optionalProtect, pujaController.getPuja)
  .put(protect, pujaController.updatePuja)
  .delete(protect, pujaController.deletePuja);

module.exports = router;
