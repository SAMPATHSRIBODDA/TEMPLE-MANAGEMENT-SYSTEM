const express = require('express');
const router = express.Router();
const templeController = require('../controllers/templeController');
const { upload } = require('../utils/cloudinary');
const { protect, optionalProtect, authorize } = require('../middlewares/authMiddleware');

router.get('/core-data', optionalProtect, templeController.getCoreData);
router.get('/public', templeController.getPublicTemples);
router.post(
  '/core-data',
  optionalProtect,
  upload.fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'bannerImage', maxCount: 1 },
  ]),
  templeController.updateCoreData
);

// Temple Festivals
router.get('/festivals', templeController.getFestivals);
router.post('/festivals', protect, authorize('Super Admin', 'Temple Admin'), templeController.addOrUpdateFestival);
router.delete('/festivals/:id', protect, authorize('Super Admin', 'Temple Admin'), templeController.deleteFestival);

router
  .route('/')
  .get(protect, templeController.getTemples)
  .post(protect, authorize('Super Admin'), templeController.createTemple);

router
  .route('/:id')
  .get(protect, templeController.getTempleById)
  .put(protect, authorize('Super Admin', 'Temple Admin'), templeController.updateTemple)
  .delete(protect, authorize('Super Admin'), templeController.deleteTemple);

module.exports = router;
