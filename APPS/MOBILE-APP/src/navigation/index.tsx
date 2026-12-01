import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { RootNavigator } from './RootNavigator';
import { AuthNavigator } from './AuthNavigator';
import { SelectTempleScreen } from '../screens/onboarding/SelectTempleScreen';
import { SplashScreen } from '../screens/onboarding/SplashScreen';
import { useBranding } from '../branding/brandingContext';
import { useAuth } from '../contexts/AuthContext';

export const AppNavigator = () => {
  const [showSplash, setShowSplash] = useState(true);
  const { branding } = useBranding();
  const { isAuthenticated, isInitializing } = useAuth();

  if (showSplash || isInitializing) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  const renderContent = () => {
    // 1. Devotee must log in (via Google or Email)
    if (!isAuthenticated) {
      return <AuthNavigator />;
    }
    // 2. Devotee selects which temple to visit/book
    if (!branding) {
      return <SelectTempleScreen />;
    }
    // 3. Devotee lands directly on that temple's dedicated Dashboard
    return <RootNavigator />;
  };

  return <NavigationContainer>{renderContent()}</NavigationContainer>;
};
