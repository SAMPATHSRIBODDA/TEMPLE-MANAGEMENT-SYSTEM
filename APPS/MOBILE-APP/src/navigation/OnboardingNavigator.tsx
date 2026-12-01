import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SplashScreen } from '../screens/onboarding/SplashScreen';
import { SelectTempleScreen } from '../screens/onboarding/SelectTempleScreen';

export type OnboardingStackParamList = {
  Splash: undefined;
  SelectTemple: undefined;
};

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export const OnboardingNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Splash">
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="SelectTemple" component={SelectTempleScreen} />
    </Stack.Navigator>
  );
};
