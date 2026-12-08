import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TabNavigator } from './TabNavigator';
import { DarshanBookingScreen } from '../screens/booking/DarshanBookingScreen';
import { EntryTicketScreen } from '../screens/booking/EntryTicketScreen';
import { LadduOrderScreen } from '../screens/booking/LadduOrderScreen';
import { PoojaBookingScreen } from '../screens/booking/PoojaBookingScreen';
import { DonationScreen } from '../screens/booking/DonationScreen';
import { BookingSummaryScreen } from '../screens/booking/BookingSummaryScreen';
import { SuccessScreen } from '../screens/booking/SuccessScreen';
import { BookingDetailsScreen } from '../screens/booking/BookingDetailsScreen';
import { GenericSectionBookingScreen } from '../screens/booking/GenericSectionBookingScreen';
import { FamilyMembersScreen } from '../screens/profile/FamilyMembersScreen';
import { SavedAddressesScreen } from '../screens/profile/SavedAddressesScreen';
import { PaymentHistoryScreen } from '../screens/profile/PaymentHistoryScreen';
import { NotificationsScreen } from '../screens/profile/NotificationsScreen';
import { SettingsScreen } from '../screens/profile/SettingsScreen';
import { TempleInfoScreen } from '../screens/TempleInfoScreen';
import { LanguageScreen } from '../screens/profile/LanguageScreen';
import { EPassWalletScreen } from '../screens/tickets/EPassWalletScreen';
import { TicketDetailsScreen } from '../screens/tickets/TicketDetailsScreen';
import { ScannerScreen } from '../screens/tickets/ScannerScreen';
import { SelectTempleScreen } from '../screens/onboarding/SelectTempleScreen';
import { RefundsScreen } from '../screens/profile/RefundsScreen';
import { DevoteeSupportScreen } from '../screens/profile/DevoteeSupportScreen';
import { FestivalsScreen } from '../screens/FestivalsScreen';
import { AnnouncementsScreen } from '../screens/AnnouncementsScreen';
import { FunctionBookingScreen } from '../screens/booking/FunctionBookingScreen';

export type RootStackParamList = {
  MainTabs: undefined;
  SelectTemple: undefined;
  Refunds: undefined;
  DevoteeSupport: undefined;
  Festivals: undefined;
  Announcements: undefined;
  FunctionBooking: undefined;
  DarshanBooking: undefined;
  EntryTickets: undefined;
  LadduOrder: undefined;
  PoojaBooking: undefined;
  Donations: undefined;
  BookingSummary: {
    title: string;
    date: string;
    slot: string;
    quantity: number;
    totalPrice: number;
    type?: string;
    poojaId?: string;
    isMonthly?: boolean;
    startDate?: string;
    endDate?: string;
    categoryId?: string;
    sectionName?: string;
    /** Ticket categories and quantities; the server prices online payments from these. */
    lineItems?: { categoryId: string; quantity: number; price: number }[];
    maxAllowedPersons?: number;
    requiresDevoteeGotra?: boolean;
    requiresDevoteeNakshatra?: boolean;
    requiresDevoteeRashi?: boolean;
    requiresFamilyMembers?: boolean;
  };
  SuccessScreen: {
    title: string;
    date?: string;
    slot?: string;
    quantity?: number;
    bookingId: string;
    isCashPending?: boolean;
    amount?: number;
    type?: string;
  };
  BookingDetails: { booking: any };
  FamilyMembers: undefined;
  SavedAddresses: undefined;
  PaymentHistory: undefined;
  Notifications: undefined;
  Settings: undefined;
  TempleInfo: undefined;
  ScanQR: undefined;
  Language: undefined;
  EPassWallet: undefined;
  TicketDetails: { ticket: any };
  Scanner: undefined;
  GenericSectionBooking: { sectionName: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={TabNavigator} />
      <Stack.Screen name="DarshanBooking" component={DarshanBookingScreen} />
      <Stack.Screen name="EntryTickets" component={EntryTicketScreen} />
      <Stack.Screen name="LadduOrder" component={LadduOrderScreen} />
      <Stack.Screen name="PoojaBooking" component={PoojaBookingScreen} />
      <Stack.Screen name="Donations" component={DonationScreen} />
      <Stack.Screen name="GenericSectionBooking" component={GenericSectionBookingScreen} />
      <Stack.Screen name="BookingSummary" component={BookingSummaryScreen} />
      <Stack.Screen name="SuccessScreen" component={SuccessScreen} />
      <Stack.Screen name="BookingDetails" component={BookingDetailsScreen} />
      <Stack.Screen name="FamilyMembers" component={FamilyMembersScreen} />
      <Stack.Screen name="SavedAddresses" component={SavedAddressesScreen} />
      <Stack.Screen name="PaymentHistory" component={PaymentHistoryScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="TempleInfo" component={TempleInfoScreen} />
      <Stack.Screen name="Language" component={LanguageScreen} />
      <Stack.Screen name="EPassWallet" component={EPassWalletScreen} />
      <Stack.Screen name="TicketDetails" component={TicketDetailsScreen} />
      <Stack.Screen name="SelectTemple" component={SelectTempleScreen} />
      <Stack.Screen name="Scanner" component={ScannerScreen} options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="ScanQR" component={ScannerScreen} options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="Refunds" component={RefundsScreen} />
      <Stack.Screen name="DevoteeSupport" component={DevoteeSupportScreen} />
      <Stack.Screen name="Festivals" component={FestivalsScreen} />
      <Stack.Screen name="Announcements" component={AnnouncementsScreen} />
      <Stack.Screen name="FunctionBooking" component={FunctionBookingScreen} />
    </Stack.Navigator>
  );
};
