const express = require('express');
const router = express.Router();
const systemController = require('../controllers/systemController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);
router.use(authorize('Super Admin', 'Temple Admin'));

router.get('/health', systemController.getSystemHealth);
router.get('/audit-logs', systemController.getAuditLogs);
router.get('/notifications', systemController.getNotifications);
router.post('/notifications', systemController.createNotification);
router.post('/notifications/broadcast', systemController.broadcastPushNotification);
router.put('/notifications/:id/read', systemController.markNotificationRead);
router.delete('/notifications/:id', systemController.deleteNotification);

router.get('/settings', authorize('Super Admin'), systemController.getSettings);
router.put('/settings/:type', authorize('Super Admin'), systemController.updateSetting);

router.get('/backups', authorize('Super Admin'), systemController.getBackups);
router.post('/backups', authorize('Super Admin'), systemController.createBackup);

router.get('/coupons', authorize('Super Admin'), systemController.getCoupons);
router.post('/coupons', authorize('Super Admin'), systemController.createCoupon);
router.delete('/coupons/:id', authorize('Super Admin'), systemController.deleteCoupon);

module.exports = router;
