import React, { useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { ms, vs } from '../../utils/responsive';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { notificationService } from '../../services/notificationService';

type Props = NativeStackScreenProps<RootStackParamList, 'SuccessScreen'>;

export const SuccessScreen: React.FC<Props> = ({ navigation, route }) => {
  const { title, bookingId, isCashPending, amount, type } = route.params as any;

  useEffect(() => {
    // Dispatch native Android system notification outside the app
    if (!isCashPending) {
      notificationService.notifyTicketConfirmed({
        ticketNumber: bookingId || `TKT-${Date.now().toString().slice(-6)}`,
        serviceName: title || 'Temple Darshan / Pooja',
        amount: amount || 'Confirmed',
      });
    } else {
      notificationService.triggerHardNotification({
        title: '⚠️ Cash Confirmation Pending',
        body: `Booking #${bookingId} reserved. Please submit ₹${amount || 0} cash at the temple counter to activate your QR pass.`,
        channelId: 'tirtha_alerts_channel',
      });
    }
  }, [bookingId]);

  const handleGoHome = () => {
    navigation.navigate('MainTabs');
  };

  const handleViewBookings = () => {
    navigation.navigate('MainTabs');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status Icon */}
        <View style={styles.iconContainer}>
          {isCashPending ? (
            <View style={styles.amberCircle}>
              <MaterialCommunityIcons name="clock-alert-outline" size={ms(52)} color="#B25E00" />
            </View>
          ) : (
            <View style={styles.greenCircle}>
              <MaterialCommunityIcons name="check-decagram" size={ms(56)} color="#2E7D32" />
            </View>
          )}
        </View>

        {/* Title & Subtitle */}
        <Text variant="h2" align="center" style={styles.title}>
          {isCashPending ? 'Pooja Reserved — Action Required' : 'Reservation Confirmed!'}
        </Text>

        <Text variant="body2" align="center" style={styles.subtitle}>
          {isCashPending
            ? 'Your booking has been registered. Please complete payment at the temple counter.'
            : `Your sacred seva for ${title} has been successfully confirmed.`}
        </Text>

        {/* Booking Card */}
        <View style={styles.ticketCard}>
          <Text variant="caption" align="center" style={styles.bookingIdLabel}>
            {isCashPending ? 'COUNTER PAYMENT REFERENCE CODE' : 'BOOKING REFERENCE CODE'}
          </Text>
          <Text variant="h2" align="center" style={styles.bookingIdText}>
            {bookingId}
          </Text>

          {isCashPending ? (
            /* Cash Instructions Block */
            <View style={styles.cashStepsBox}>
              <Text variant="body2" style={styles.cashStepsHeading}>
                How to activate your pass:
              </Text>
              <View style={styles.stepItem}>
                <Text variant="caption" style={styles.stepNum}>1</Text>
                <Text variant="caption" style={styles.stepText}>
                  Visit any official TIRTHA billing counter inside the temple.
                </Text>
              </View>
              <View style={styles.stepItem}>
                <Text variant="caption" style={styles.stepNum}>2</Text>
                <Text variant="caption" style={styles.stepText}>
                  Provide this reference code: <Text variant="caption" style={{ fontWeight: 'bold' }}>{bookingId}</Text>
                </Text>
              </View>
              <View style={styles.stepItem}>
                <Text variant="caption" style={styles.stepNum}>3</Text>
                <Text variant="caption" style={styles.stepText}>
                  Submit cash amount of <Text variant="caption" style={{ fontWeight: 'bold' }}>₹{amount || 0}</Text> to the counter cashier.
                </Text>
              </View>
              <View style={styles.stepItem}>
                <Text variant="caption" style={styles.stepNum}>4</Text>
                <Text variant="caption" style={styles.stepText}>
                  Your daily attendance QR pass will activate automatically on your phone.
                </Text>
              </View>
            </View>
          ) : (
            /* Digital QR Pass Block */
            <View style={styles.qrBlock}>
              <View style={styles.qrWrapper}>
                <Image
                  source={{ uri: `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(bookingId)}` }}
                  style={styles.qrCode}
                />
              </View>
              <Text variant="caption" align="center" style={styles.qrHelperText}>
                Present this pass or your registered mobile number at the sanctum entrance.
              </Text>
            </View>
          )}

          {/* Service Details Mini Strip */}
          <View style={styles.miniDetails}>
            <View style={styles.detailRow}>
              <Text variant="caption" style={{ color: '#49332C', opacity: 0.7 }}>Offering:</Text>
              <Text variant="caption" style={{ color: '#49332C', fontWeight: 'bold' }}>{title}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text variant="caption" style={{ color: '#49332C', opacity: 0.7 }}>Amount:</Text>
              <Text variant="caption" style={{ color: '#652D27', fontWeight: 'bold' }}>₹{amount || 0}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Footer Buttons */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.homeBtn} onPress={handleGoHome}>
          <Text variant="body2" style={styles.homeBtnText}>
            Return to Sanctuary Home
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7EF',
  },
  content: {
    padding: ms(20),
    alignItems: 'center',
    paddingBottom: vs(50),
  },
  iconContainer: {
    marginTop: vs(20),
    marginBottom: vs(14),
  },
  greenCircle: {
    width: ms(88),
    height: ms(88),
    borderRadius: ms(44),
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#2E7D32',
  },
  amberCircle: {
    width: ms(88),
    height: ms(88),
    borderRadius: ms(44),
    backgroundColor: '#FFF7E6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E5C07B',
  },
  title: {
    color: '#652D27',
    fontWeight: 'bold',
    marginBottom: vs(6),
  },
  subtitle: {
    color: '#49332C',
    opacity: 0.8,
    marginBottom: vs(20),
    paddingHorizontal: ms(16),
  },
  ticketCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
    padding: ms(18),
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  bookingIdLabel: {
    color: '#652D27',
    fontWeight: '700',
    letterSpacing: 0.8,
    fontSize: ms(10),
  },
  bookingIdText: {
    color: '#652D27',
    fontWeight: 'bold',
    marginVertical: vs(6),
    letterSpacing: 1.5,
  },
  cashStepsBox: {
    width: '100%',
    backgroundColor: '#FFF7E6',
    borderWidth: 1,
    borderColor: '#E5C07B',
    borderRadius: ms(12),
    padding: ms(12),
    marginVertical: vs(12),
  },
  cashStepsHeading: {
    color: '#B25E00',
    fontWeight: 'bold',
    marginBottom: vs(6),
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: vs(5),
  },
  stepNum: {
    width: ms(18),
    height: ms(18),
    borderRadius: ms(9),
    backgroundColor: '#B25E00',
    color: '#FFF',
    textAlign: 'center',
    fontWeight: 'bold',
    marginRight: ms(6),
    lineHeight: vs(16),
  },
  stepText: {
    color: '#652D27',
    flex: 1,
    lineHeight: vs(16),
  },
  qrBlock: {
    alignItems: 'center',
    marginVertical: vs(12),
  },
  qrWrapper: {
    padding: ms(10),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  qrCode: {
    width: ms(150),
    height: ms(150),
  },
  qrHelperText: {
    color: '#666',
    marginTop: vs(10),
    maxWidth: ms(220),
  },
  miniDetails: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#EDE2CF',
    paddingTop: vs(10),
    marginTop: vs(8),
    gap: vs(4),
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footer: {
    padding: ms(16),
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EDE2CF',
  },
  homeBtn: {
    backgroundColor: '#652D27',
    paddingVertical: vs(12),
    borderRadius: ms(12),
    alignItems: 'center',
  },
  homeBtnText: {
    color: '#FAF7EF',
    fontWeight: 'bold',
  },
});
