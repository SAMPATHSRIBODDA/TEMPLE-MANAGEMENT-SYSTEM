const Notification = require('../models/Notification');
const { emitLiveUpdate } = require('../utils/socketEmitter');

/**
 * Firebase Notification Broadcast Service
 * Dispatches push notifications to Devotee Mobile App & Temple Admin Software.
 * Integrates with Firebase Cloud Messaging (FCM) topics:
 * - 'devotees': All registered devotee mobile app users
 * - 'temple_admins': Temple admin counter staff & sanctuary operators
 * - 'all': Platform-wide broadcast
 */
class FirebaseNotificationService {
  constructor() {
    this.isInitialized = false;
    this.initFirebase();
  }

  initFirebase() {
    try {
      // If FIREBASE_SERVICE_ACCOUNT or credentials provided in env
      if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        const admin = require('firebase-admin');
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        if (!admin.apps.length) {
          admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
          });
        }
        this.firebaseAdmin = admin;
        this.isInitialized = true;
        console.log('[FirebaseNotificationService] Firebase Admin SDK initialized successfully.');
      } else {
        console.log('[FirebaseNotificationService] Ready in local broadcast mode (FCM topic simulation + live WebSocket push).');
      }
    } catch (err) {
      console.warn('[FirebaseNotificationService] Firebase init fallback mode:', err.message);
    }
  }

  /**
   * Broadcast push notification to target audience
   * @param {Object} params
   * @param {string} params.title
   * @param {string} params.message
   * @param {string} params.audience 'devotees' | 'temple_admins' | 'all'
   * @param {string} params.priority 'high' | 'normal'
   * @param {string} params.category 'announcement' | 'darshan_alert' | 'general'
   * @param {Object} [params.req] Optional Express request for socket emission
   */
  async broadcastNotification({ title, message, audience = 'all', priority = 'high', category = 'general', req = null }) {
    const fcmTopic = audience === 'devotees' ? 'devotees' : audience === 'temple_admins' ? 'temple_admins' : 'all';
    const messageId = `fcm_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    let fcmResult = {
      messageId,
      topic: fcmTopic,
      audience,
      status: 'SENT',
      dispatchedAt: new Date(),
    };

    // If live Firebase Admin initialized, send via FCM
    if (this.isInitialized && this.firebaseAdmin) {
      try {
        const payload = {
          topic: fcmTopic,
          notification: {
            title,
            body: message,
          },
          data: {
            category: String(category),
            audience: String(audience),
            priority: String(priority),
            click_action: 'FLUTTER_NOTIFICATION_CLICK',
            timestamp: new Date().toISOString(),
          },
          android: {
            priority: priority === 'high' ? 'high' : 'normal',
            notification: {
              sound: 'default',
              channelId: 'tirtha_broadcast_channel',
            },
          },
        };
        const response = await this.firebaseAdmin.messaging().send(payload);
        fcmResult.fcmResponse = response;
        console.log(`[Firebase] Successfully dispatched push to topic "${fcmTopic}":`, response);
      } catch (fcmErr) {
        console.error('[Firebase] FCM broadcast error:', fcmErr.message);
        fcmResult.status = 'FAILED';
        fcmResult.error = fcmErr.message;
      }
    }

    // Always persist to MongoDB Notification collection
    const notificationDoc = await Notification.create({
      title,
      message,
      content: message,
      subject: title,
      channel: 'PUSH',
      type: priority === 'high' ? 'Alert' : 'Info',
      targetRole: audience === 'devotees' ? 'Devotee' : audience === 'temple_admins' ? 'TempleAdmin' : 'All',
      recipient: audience,
      status: fcmResult.status === 'SENT' ? 'sent' : 'failed',
      providerResponse: fcmResult,
      sentAt: new Date(),
    });

    // Broadcast in real-time via Socket.IO to live connected apps
    if (req) {
      emitLiveUpdate(req, 'notification', {
        type: 'PUSH_NOTIFICATION_BROADCAST',
        audience,
        fcmTopic,
        notification: notificationDoc,
      });
    }

    return {
      success: true,
      data: notificationDoc,
      fcm: fcmResult,
    };
  }
}

module.exports = new FirebaseNotificationService();
