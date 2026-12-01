import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme, Button, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { StandardHeader } from '../../components/StandardHeader';
import { ms, vs } from '../../utils/responsive';
import { RootStackParamList } from '../../navigation/RootNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'BookingDetails'>;

export const BookingDetailsScreen: React.FC<Props> = ({ navigation, route }) => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const { booking } = route.params;
  const isCashPending =
    booking.status === 'pending_cash' ||
    booking.paymentStatus === 'pending_cash' ||
    booking.paymentStatus === 'Cash Pending' ||
    booking.isPendingCash;

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title="Booking Details"
        subtitle={isCashPending ? 'Counter Payment Voucher' : 'Digital Pass & Gate Verification'}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {isCashPending ? (
          <View style={[styles.qrCard, { borderColor: '#E5C07B', borderWidth: 1.5 }]}>
            <MaterialCommunityIcons name="cash-clock" size={ms(44)} color="#B25E00" style={{ alignSelf: 'center', marginBottom: vs(8) }} />
            <Text variant="h3" align="center" style={{ color: '#B25E00', fontWeight: 'bold' }}>
              Cash Payment Pending at Counter
            </Text>
            <Text variant="caption" color="#49332C" align="center" style={{ marginTop: vs(4) }}>
              Please visit the temple counter to pay and activate your entry pass.
            </Text>

            <View style={{ backgroundColor: '#FFF7E6', borderWidth: 1, borderColor: '#E5C07B', borderRadius: ms(8), padding: ms(12), marginVertical: vs(12), alignItems: 'center' }}>
              <Text variant="caption" style={{ color: '#49332C', fontWeight: '600' }}>
                BOOKING REFERENCE CODE
              </Text>
              <Text variant="h2" align="center" style={{ color: '#652D27', fontWeight: 'bold', letterSpacing: 1.5, marginTop: vs(2) }}>
                {booking.id}
              </Text>
            </View>

            <Text variant="caption" color="#888888" align="center" style={{ fontStyle: 'italic' }}>
              * Digital QR entry pass unlocks automatically once counter staff confirms payment receipt.
            </Text>
          </View>
        ) : (
          <View style={styles.qrCard}>
            <Text variant="h3" align="center" style={{ marginBottom: vs(16), color: '#652D27', fontWeight: 'bold' }}>{booking.type}</Text>
            <View style={styles.qrWrapper}>
              <Image 
                source={{ uri: booking.qrImageData || `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(booking.qrCode || booking.id)}` }} 
                style={styles.qrCode}
              />
            </View>
            <Text variant="h2" align="center" style={{ marginTop: vs(16), color: '#652D27', fontWeight: 'bold' }}>{booking.id}</Text>
            <Text variant="caption" color="#49332C" align="center" style={{ marginTop: vs(4) }}>Scan at the sanctum entrance</Text>
          </View>
        )}

        <View style={styles.detailsCard}>
          <Text variant="h3" style={{ marginBottom: vs(16), color: '#652D27', fontWeight: 'bold' }}>Booking Information</Text>
          
          <View style={styles.row}>
            <Text variant="body2" color="#49332C">Payment Status</Text>
            <Text variant="body1" style={{ fontWeight: 'bold' }} color={isCashPending ? '#B25E00' : '#2E7D32'}>
              {isCashPending ? '● Cash Pending' : '● Paid'}
            </Text>
          </View>
          <Divider style={styles.divider} />

          <View style={styles.row}>
            <Text variant="body2" color="#49332C">Payment Mode</Text>
            <Text variant="body1" style={{ fontWeight: 'bold' }} color="#49332C">
              {booking.paymentMode || (isCashPending ? 'Cash at Counter' : 'Online')}
            </Text>
          </View>
          <Divider style={styles.divider} />

          <View style={styles.row}>
            <Text variant="body2" color="#49332C">Date</Text>
            <Text variant="body1" style={{ fontWeight: 'bold' }}>{booking.date}</Text>
          </View>
          <Divider style={styles.divider} />

          <View style={styles.row}>
            <Text variant="body2" color="#49332C">Time / Slot</Text>
            <Text variant="body1" style={{ fontWeight: 'bold' }}>{booking.time}</Text>
          </View>
          {booking.persons > 0 && (
            <>
              <Divider style={styles.divider} />
              <View style={styles.row}>
                <Text variant="body2" color="#49332C">Devotees</Text>
                <Text variant="body1" style={{ fontWeight: 'bold' }}>{booking.persons} Persons</Text>
              </View>
            </>
          )}
        </View>

      </ScrollView>

      {booking.status === 'Upcoming' && (
        <View style={styles.footer}>
          <Button 
            mode="outlined" 
            textColor="#F44336"
            style={{ borderColor: '#F44336', flex: 1, marginRight: ms(8) }}
            onPress={() => alert('Cancel Booking logic')}
          >
            Cancel
          </Button>
          <Button 
            mode="contained" 
            buttonColor={theme.colors.primary}
            style={{ flex: 1, marginLeft: ms(8) }}
            onPress={() => alert('Download Ticket')}
          >
            Download
          </Button>
        </View>
      )}

    </View>
  );
};

const makeStyles = (theme: any) => StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ms(16),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline,
    backgroundColor: theme.colors.surface,
  },
  backButton: { marginRight: ms(16) },
  content: { padding: ms(16) },
  qrCard: {
    backgroundColor: theme.colors.surface,
    padding: ms(24),
    borderRadius: ms(16),
    alignItems: 'center',
    marginBottom: vs(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  qrWrapper: {
    padding: ms(16),
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.outline,
    borderRadius: ms(12),
  },
  qrCode: {
    width: ms(200),
    height: ms(200),
  },
  detailsCard: {
    backgroundColor: theme.colors.surface,
    padding: ms(16),
    borderRadius: ms(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  divider: {
    marginVertical: vs(12),
    backgroundColor: theme.colors.surfaceVariant,
  },
  footer: {
    flexDirection: 'row',
    padding: ms(16),
    borderTopWidth: 1,
    borderTopColor: theme.colors.outline,
    backgroundColor: theme.colors.surface,
  }
});
