import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/api';

// 1. Configure foreground notification presentation handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  } as any),
});

export interface TicketNotificationPayload {
  ticketNumber: string;
  serviceName: string;
  date?: string;
  time?: string;
  devoteeName?: string;
  amount?: number | string;
}

class NotificationService {
  private isInitialized = false;

  /**
   * Initialize notification channels & register FCM push token
   */
  async init(): Promise<string | null> {
    if (this.isInitialized) return await this.getStoredToken();

    try {
      if (Platform.OS === 'android') {
        // Create high-priority system notification channels with sound & vibration
        await Notifications.setNotificationChannelAsync('tirtha_tickets_channel', {
          name: 'TIRTHA Ticket Confirmations & Passes',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#C69A45',
          enableLights: true,
          enableVibrate: true,
          sound: 'default',
          showBadge: true,
        });

        await Notifications.setNotificationChannelAsync('tirtha_alerts_channel', {
          name: 'TIRTHA Important Temple Alerts & Expiry',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 200, 200, 200],
          lightColor: '#652D27',
          enableLights: true,
          enableVibrate: true,
          sound: 'default',
          showBadge: true,
        });

        await Notifications.setNotificationChannelAsync('tirtha_broadcast_channel', {
          name: 'TIRTHA Live Darshan & Announcements',
          importance: Notifications.AndroidImportance.HIGH,
          sound: 'default',
          showBadge: true,
        });
      }

      // Request notification permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('[NotificationService] Notification permissions not granted');
        return null;
      }

      // Obtain Device Push Token (Native FCM on Android)
      let token = '';
      try {
        const deviceTokenRes = await Notifications.getDevicePushTokenAsync();
        token = deviceTokenRes.data;
        console.log('[NotificationService] Native Device FCM Token:', token);
      } catch (deviceTokenErr) {
        // Fallback to Expo push token if getDevicePushTokenAsync is unsupported
        const expoTokenRes = await Notifications.getExpoPushTokenAsync();
        token = expoTokenRes.data;
        console.log('[NotificationService] Expo Push Token fallback:', token);
      }

      if (token) {
        await AsyncStorage.setItem('tirtha_fcm_token', token);
        await this.syncTokenWithBackend(token);
      }

      this.isInitialized = true;
      return token;
    } catch (err: any) {
      console.warn('[NotificationService] Initialization error:', err?.message || err);
      return null;
    }
  }

  async getStoredToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('tirtha_fcm_token');
    } catch {
      return null;
    }
  }

  async syncTokenWithBackend(token: string) {
    try {
      const userStr = await AsyncStorage.getItem('tirtha_user');
      const user = userStr ? JSON.parse(userStr) : null;

      await fetch(`${API_BASE_URL}/auth/fcm-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fcmToken: token,
          userId: user?.id || user?._id,
          email: user?.email,
          devicePlatform: Platform.OS,
        }),
      });
    } catch (err) {
      console.warn('[NotificationService] Failed to sync FCM token with backend:', err);
    }
  }

  /**
   * Triggers a HARD SYSTEM NOTIFICATION in the Android OS notification drawer outside the app.
   */
  async triggerHardNotification({
    title,
    body,
    channelId = 'tirtha_tickets_channel',
    data = {},
  }: {
    title: string;
    body: string;
    channelId?: string;
    data?: any;
  }) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.MAX,
          channelId,
          data,
        } as any,
        trigger: null, // null trigger immediately fires the notification
      });
    } catch (err) {
      console.error('[NotificationService] triggerHardNotification error:', err);
    }
  }

  /**
   * Instant Hard Confirmation Notification after buying Ticket / Pooja / Darshan
   */
  async notifyTicketConfirmed(payload: TicketNotificationPayload) {
    const { ticketNumber, serviceName, date, time, devoteeName, amount } = payload;
    const amountStr = amount ? `₹${amount}` : '';
    const dateStr = date ? ` for ${date}` : '';
    const timeStr = time ? ` (${time})` : '';

    await this.triggerHardNotification({
      title: `🕉️ Booking Confirmed: ${serviceName}`,
      body: `Ticket #${ticketNumber} confirmed for ${devoteeName || 'Devotee'}${dateStr}${timeStr}. ${amountStr} paid. Entry QR code is ready in your Wallet!`,
      channelId: 'tirtha_tickets_channel',
      data: {
        type: 'TICKET_CONFIRMATION',
        ticketNumber,
        serviceName,
        screen: 'EPassWallet',
      },
    });

    // Schedule 24h Expiry Reminder notification
    await this.scheduleExpiryAlert(ticketNumber, serviceName, 24);
  }

  /**
   * Schedule or trigger Ticket Expiry Notification outside the app
   */
  async scheduleExpiryAlert(ticketNumber: string, serviceName: string, hoursRemaining = 24) {
    try {
      // Trigger a heads-up alert for active pass
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `⏳ Ticket Pass #${ticketNumber} Active`,
          body: `Your pass for ${serviceName} is valid for 24 hours. Present your digital QR at the temple scanner counter.`,
          sound: 'default',
          channelId: 'tirtha_alerts_channel',
          data: {
            type: 'TICKET_EXPIRY_REMINDER',
            ticketNumber,
            serviceName,
            screen: 'EPassWallet',
          },
        } as any,
        // Trigger after 10 seconds for initial reminder, and can be scheduled for future hours
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 15,
        },
      });
    } catch (e) {
      console.warn('scheduleExpiryAlert error:', e);
    }
  }

  /**
   * Notify Devotee when an Announcement is published by Temple Admin
   */
  async notifyAnnouncement(title: string, message: string) {
    await this.triggerHardNotification({
      title: `📢 Temple Announcement: ${title}`,
      body: message,
      channelId: 'tirtha_broadcast_channel',
      data: {
        type: 'TEMPLE_ANNOUNCEMENT',
        screen: 'Notifications',
      },
    });
  }
}

export const notificationService = new NotificationService();
export default notificationService;