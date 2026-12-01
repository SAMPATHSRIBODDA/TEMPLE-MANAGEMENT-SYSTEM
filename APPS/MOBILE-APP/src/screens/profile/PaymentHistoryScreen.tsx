import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { EmptyState } from '../../components/EmptyState';
import { ms, vs } from '../../utils/responsive';
import { StandardHeader } from '../../components/StandardHeader';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { apiFetch } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { useBranding } from '../../branding/brandingContext';

type Props = NativeStackScreenProps<RootStackParamList, 'PaymentHistory'>;

export const PaymentHistoryScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const { accessToken } = useAuth();
  const { branding } = useBranding();

  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  const loadPayments = useCallback(async () => {
    setNetworkError(false);
    try {
      const json = await apiFetch('/transactions', {}, accessToken);
      if (json?.success && Array.isArray(json.data)) {
        setPayments(json.data);
      } else {
        setPayments([]);
      }
    } catch {
      setNetworkError(true);
      setPayments([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const onRefresh = () => {
    setRefreshing(true);
    loadPayments();
  };

  const handleShareReceipt = async (payment: any) => {
    try {
      await Share.share({
        message: `TIRTHA Sanctuary Payment Receipt: Receipt #${payment.receiptNumber || payment._id}, Amount: ₹${payment.totalAmount}, Status: ${payment.status}. Temple: ${branding?.name || 'TIRTHA'}`,
        title: 'Payment Receipt',
      });
    } catch (e) {
      console.warn('Share receipt error:', e);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title="Payment History & Receipts"
        subtitle="Official donation & seva receipts"
        onBack={() => navigation.goBack()}
        rightIcon="cash-refund"
        onRightPress={() => navigation.navigate('Refunds')}
      />

      {/* Network Error Banner */}
      {networkError && (
        <View style={styles.networkErrorCard}>
          <MaterialCommunityIcons name="wifi-off" size={ms(22)} color="#9E2A2B" />
          <View style={{ flex: 1, marginHorizontal: ms(10) }}>
            <Text variant="body2" color="#9E2A2B" style={{ fontWeight: 'bold' }}>
              Connection Error
            </Text>
            <Text variant="caption" color="#49332C">
              Unable to reach financial audit ledger.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => {
              setLoading(true);
              loadPayments();
            }}
          >
            <Text variant="caption" color="#FFFFFF" style={{ fontWeight: 'bold' }}>
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#652D27" />
          <Text variant="body2" color="#652D27" style={{ marginTop: vs(12) }}>
            Loading sanctuary financial receipts...
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#652D27" />
          }
        >
          {payments.length === 0 ? (
            <EmptyState
              icon="credit-card-off-outline"
              title="No Payment Records"
              subtitle="No transaction history found."
            />
          ) : (
            payments.map((payment) => {
              const itemName =
                payment.items?.[0]?.description ||
                payment.items?.[0]?.itemType ||
                payment.category ||
                'Sanctuary Offering';
              const isCash = payment.paymentMethod?.toLowerCase().includes('cash');
              const isPaid = (payment.status === 'completed' || payment.status === 'paid' || payment.status === 'captured') && payment.status !== 'pending_cash';
              const isCashPending = isCash && !isPaid;
              const isRefunded = payment.status === 'refunded';

              return (
                <View key={payment._id} style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View style={{ flex: 1, marginRight: ms(10) }}>
                      <Text variant="h3" color="#652D27" style={{ fontWeight: 'bold' }}>
                        {itemName}
                      </Text>
                      <Text variant="caption" color="#49332C">
                        Receipt: {payment.receiptNumber || payment._id?.slice(-8)?.toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.amountBox}>
                      <Text variant="h3" color="#652D27" style={{ fontWeight: 'bold' }}>
                        ₹{Number(payment.totalAmount || payment.amount || 0).toLocaleString('en-IN')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.cardBody}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <MaterialCommunityIcons
                        name={
                          isCash
                            ? 'cash'
                            : payment.paymentMethod?.toLowerCase().includes('card')
                            ? 'credit-card'
                            : 'cellphone'
                        }
                        size={ms(16)}
                        color="#C69A45"
                      />
                      <Text variant="caption" color="#49332C" style={{ marginLeft: ms(4), fontWeight: '600' }}>
                        {isCash ? 'CASH AT COUNTER' : (payment.paymentMethod?.toUpperCase() || 'ONLINE UPI')} •{' '}
                        {new Date(payment.createdAt).toLocaleDateString()}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusPill,
                        isRefunded
                          ? styles.statusRefunded
                          : isPaid
                          ? styles.statusPaid
                          : styles.statusPending,
                      ]}
                    >
                      <Text
                        variant="caption"
                        style={{ fontWeight: 'bold' }}
                        color={isRefunded ? '#9E2A2B' : isPaid ? '#2E7D32' : '#B25E00'}
                      >
                        {isRefunded ? 'REFUNDED' : isPaid ? '● PAID' : '● CASH PENDING'}
                      </Text>
                    </View>
                  </View>

                  {/* Share / Receipt actions */}
                  <View style={styles.cardFooter}>
                    <TouchableOpacity
                      style={styles.shareReceiptBtn}
                      onPress={() => handleShareReceipt(payment)}
                    >
                      <MaterialCommunityIcons name="share-variant-outline" size={ms(16)} color="#652D27" />
                      <Text variant="caption" color="#652D27" style={{ fontWeight: '600', marginLeft: ms(4) }}>
                        Share Receipt
                      </Text>
                    </TouchableOpacity>

                    {isPaid && (
                      <TouchableOpacity
                        onPress={() => navigation.navigate('Refunds')}
                        style={styles.refundHelpBtn}
                      >
                        <Text variant="caption" color="#9E2A2B" style={{ fontWeight: '600' }}>
                          Need Refund?
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
};

const makeStyles = (_theme: any) =>
  StyleSheet.create({
    container: { flex: 1 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: ms(16),
      paddingVertical: vs(12),
      backgroundColor: '#FFFFFF',
      borderBottomWidth: 1,
      borderBottomColor: '#EDE2CF',
    },
    backButton: {
      marginRight: ms(12),
      padding: ms(4),
    },
    refundsActionBtn: {
      backgroundColor: '#FAF0DB',
      paddingHorizontal: ms(10),
      paddingVertical: vs(5),
      borderRadius: ms(8),
      borderWidth: 1,
      borderColor: '#C69A45',
    },
    networkErrorCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FDECEA',
      padding: ms(12),
      marginHorizontal: ms(16),
      marginTop: vs(10),
      borderRadius: ms(10),
      borderWidth: 1,
      borderColor: '#F5C6CB',
    },
    retryBtn: {
      backgroundColor: '#9E2A2B',
      paddingHorizontal: ms(12),
      paddingVertical: vs(6),
      borderRadius: ms(6),
    },
    centerBox: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: ms(24),
    },
    content: {
      padding: ms(16),
      flexGrow: 1,
      paddingBottom: vs(40),
    },
    card: {
      backgroundColor: '#FFFFFF',
      padding: ms(14),
      borderRadius: ms(14),
      marginBottom: vs(12),
      borderWidth: 1.5,
      borderColor: '#EDE2CF',
      elevation: 2,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
    },
    amountBox: {
      backgroundColor: '#FAF0DB',
      paddingHorizontal: ms(10),
      paddingVertical: vs(4),
      borderRadius: ms(8),
      borderWidth: 1,
      borderColor: '#C69A45',
    },
    divider: {
      height: 1,
      backgroundColor: '#EDE2CF',
      marginVertical: vs(10),
    },
    cardBody: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    statusPill: {
      paddingHorizontal: ms(8),
      paddingVertical: vs(3),
      borderRadius: ms(6),
      borderWidth: 1,
    },
    statusPaid: {
      backgroundColor: '#E8F5E9',
      borderColor: '#A5D6A7',
    },
    statusRefunded: {
      backgroundColor: '#FFEBEE',
      borderColor: '#FFCDD2',
    },
    statusPending: {
      backgroundColor: '#FFF8E1',
      borderColor: '#FFE082',
    },
    cardFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: vs(10),
      paddingTop: vs(8),
      borderTopWidth: 1,
      borderTopColor: '#FAF0DB',
    },
    shareReceiptBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: ms(4),
    },
    refundHelpBtn: {
      padding: ms(4),
    },
  });
