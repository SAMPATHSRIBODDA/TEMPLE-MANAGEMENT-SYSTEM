import React, { useEffect } from 'react';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation';
import { BrandingProvider, useBranding } from './src/branding/brandingContext';
import { AuthProvider } from './src/contexts/AuthContext';
import { AppThemeProvider } from './src/contexts/ThemeContext';
import { NetworkProvider, useNetwork } from './src/contexts/NetworkContext';
import { OfflineBanner } from './src/components/OfflineBanner';
import { AudioProvider } from './src/contexts/AudioContext';
import { MiniPlayer } from './src/components/player/MiniPlayer';
import { FullScreenPlayer } from './src/components/player/FullScreenPlayer';
import { View, ActivityIndicator } from 'react-native';
import * as Notifications from 'expo-notifications';
import { notificationService } from './src/services/notificationService';

import './src/i18n'; // Initialize i18n

const AppContent = () => {
  const { isLoading } = useBranding();

  useEffect(() => {
    // 1. Initialize FCM Push Token & Native Notification Channels
    notificationService.init();

    // 2. Listen for push notification received while app is running
    const notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('[Push] Notification received in app:', notification.request.content.title);
    });

    // 3. Listen for user tapping on the system notification outside the app
    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      console.log('[Push] Notification response clicked:', data);
    });

    return () => {
      notificationListener.remove();
      responseListener.remove();
    };
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#431282" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppNavigator />
    </SafeAreaProvider>
  );
};

const AppRoot = () => {
  const { isOffline } = useNetwork();
  return (
    <>
      <OfflineBanner isOffline={isOffline} />
      <AppContent />
      <MiniPlayer />
      <FullScreenPlayer />
    </>
  );
};

// Trigger reload
export default function App() {
  return (
    <NetworkProvider>
      <AuthProvider>
        <BrandingProvider>
          <AppThemeProvider>
            <AudioProvider>
              <AppRoot />
            </AudioProvider>
          </AppThemeProvider>
        </BrandingProvider>
      </AuthProvider>
    </NetworkProvider>
  );
}
