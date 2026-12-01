import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme, Button, TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text } from '../../components/Text';
import { EmptyState } from '../../components/EmptyState';
import { ms, vs } from '../../utils/responsive';
import { StandardHeader } from '../../components/StandardHeader';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { useBranding } from '../../branding/brandingContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Refunds'>;

interface RefundRequest {
  id: string;
  ticketId: string;
  reason: string;
  amount: number;
  status: 'Under Review' | 'Approved' | 'Credited';
  createdAt: string;
}

const STORAGE_KEY = 'tirtha_devotee_refund_requests';

export const RefundsScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const { branding } = useBranding();

  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [ticketId, setTicketId] = useState('');
  const [reason, setReason] = useState('Change of Travel Plans');
  const [amount, setAmount] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const loadRefunds = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          setRefunds(JSON.parse(stored));
        } else {
          // Default initial record
          setRefunds([
            {
              id: 'RF-108291',
              ticketId: 'TKT-94821',
              reason: 'Darshan schedule rescheduled due to train delay',
              amount: 500,
              status: 'Approved',
              createdAt: new Date().toLocaleDateString(),
            },
          ]);
        }
      } catch (e) {
        console.warn('Failed to load refund requests:', e);
      }
    };
    loadRefunds();
  }, []);

  const saveRefunds = async (data: RefundRequest[]) => {
    setRefunds(data);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('Failed to save refunds:', e);
    }
  };

  const handleRequestRefund = async () => {
    setErrorMsg('');
    if (!ticketId.trim()) {
      setErrorMsg('Please enter your Ticket / Booking Reference Number.');
      return;
    }

    const newReq: RefundRequest = {
      id: `RF-${Math.floor(100000 + Math.random() * 900000)}`,
      ticketId: ticketId.trim().toUpperCase(),
      reason: reason.trim() || 'Cancellation request by devotee',
      amount: Number(amount) || 300,
      status: 'Under Review',
      createdAt: new Date().toLocaleDateString(),
    };

    const updated = [newReq, ...refunds];
    await saveRefunds(updated);

    setTicketId('');
    setAmount('');
    setModalVisible(false);
    Alert.alert('Refund Submitted', `Request #${newReq.id} has been logged. Temple counters will review and credit to your source account within 3-5 days.`);
  };

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  };

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title="Refunds & Claims"
        subtitle="Track refunds & submit claims"
        onBack={() => navigation.goBack()}
        rightIcon="plus"
        onRightPress={() => setModalVisible(true)}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#652D27" />}
      >
        {/* Sanctuary Refund Policy Card */}
        <View style={styles.policyCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: vs(6) }}>
            <MaterialCommunityIcons name="shield-check" size={ms(20)} color="#C69A45" />
            <Text variant="body1" color="#652D27" style={{ fontWeight: 'bold', marginLeft: ms(6) }}>
              Temple Cancellation Policy
            </Text>
          </View>
          <Text variant="caption" color="#49332C">
            Cancellations 24h prior to slot are eligible for full refund to original payment method.
          </Text>
        </View>

        {/* List of Claims */}
        <Text variant="h3" color="#652D27" style={styles.sectionHeading}>
          Your Refund Requests ({refunds.length})
        </Text>

        {refunds.length === 0 ? (
          <EmptyState
            icon="cash-refund"
            title="No Refund Claims"
            subtitle="No pending or processed claims found."
          />
        ) : (
          refunds.map((ref) => (
            <View key={ref.id} style={styles.claimCard}>
              <View style={styles.claimHeader}>
                <View>
                  <Text variant="h3" color="#652D27" style={{ fontWeight: 'bold' }}>
                    Claim #{ref.id}
                  </Text>
                  <Text variant="caption" color="#49332C">
                    Ticket Ref: {ref.ticketId} • {ref.createdAt}
                  </Text>
                </View>
                <View style={styles.claimAmount}>
                  <Text variant="body1" color="#652D27" style={{ fontWeight: 'bold' }}>
                    ₹{ref.amount}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <Text variant="body2" color="#49332C" numberOfLines={2}>
                Reason: {ref.reason}
              </Text>

              <View style={styles.claimFooter}>
                <View
                  style={[
                    styles.statusTag,
                    ref.status === 'Approved'
                      ? styles.statusApproved
                      : ref.status === 'Credited'
                      ? styles.statusCredited
                      : styles.statusReview,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={
                      ref.status === 'Credited'
                        ? 'check-circle'
                        : ref.status === 'Approved'
                        ? 'check'
                        : 'clock-outline'
                    }
                    size={ms(14)}
                    color={
                      ref.status === 'Credited'
                        ? '#2E7D32'
                        : ref.status === 'Approved'
                        ? '#1565C0'
                        : '#C69A45'
                    }
                  />
                  <Text
                    variant="caption"
                    style={{ fontWeight: 'bold', marginLeft: ms(4) }}
                    color={
                      ref.status === 'Credited'
                        ? '#2E7D32'
                        : ref.status === 'Approved'
                        ? '#1565C0'
                        : '#C69A45'
                    }
                  >
                    {ref.status.toUpperCase()}
                  </Text>
                </View>

                <Text variant="caption" color="#49332C">
                  {ref.status === 'Credited'
                    ? 'Transferred to UPI'
                    : 'Estimated: 3-5 days'}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Submit Claim Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text variant="h3" color="#652D27" style={{ fontWeight: 'bold' }}>
                Request Seva Cancellation
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={ms(22)} color="#49332C" />
              </TouchableOpacity>
            </View>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Text variant="caption" color="#9E2A2B">{errorMsg}</Text>
              </View>
            ) : null}

            <TextInput
              label="Ticket / Booking Ref Number *"
              mode="outlined"
              value={ticketId}
              onChangeText={setTicketId}
              placeholder="e.g. TKT-98201 or Darshan Ref"
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <TextInput
              label="Approx Booking Amount (₹)"
              mode="outlined"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              placeholder="e.g. 500"
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <TextInput
              label="Reason for Cancellation *"
              mode="outlined"
              value={reason}
              onChangeText={setReason}
              multiline
              numberOfLines={3}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <Button
              mode="contained"
              buttonColor="#652D27"
              textColor="#FAF7EF"
              onPress={handleRequestRefund}
              style={{ borderRadius: ms(10), marginTop: vs(12) }}
              contentStyle={{ height: vs(46) }}
            >
              Submit Refund Claim
            </Button>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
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
  newClaimBtn: {
    backgroundColor: '#652D27',
    paddingHorizontal: ms(12),
    paddingVertical: vs(6),
    borderRadius: ms(8),
  },
  content: {
    padding: ms(16),
    paddingBottom: vs(40),
  },
  policyCard: {
    backgroundColor: '#FAF0DB',
    padding: ms(14),
    borderRadius: ms(14),
    borderWidth: 1.5,
    borderColor: '#C69A45',
    marginBottom: vs(18),
  },
  sectionHeading: {
    fontWeight: 'bold',
    marginBottom: vs(12),
  },
  claimCard: {
    backgroundColor: '#FFFFFF',
    padding: ms(14),
    borderRadius: ms(14),
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
    marginBottom: vs(12),
    elevation: 2,
    shadowColor: '#652D27',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  claimHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  claimAmount: {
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
  claimFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: vs(10),
    paddingTop: vs(8),
    borderTopWidth: 1,
    borderTopColor: '#FAF0DB',
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(8),
    paddingVertical: vs(3),
    borderRadius: ms(6),
    borderWidth: 1,
  },
  statusReview: {
    backgroundColor: '#FFF8E1',
    borderColor: '#FFE082',
  },
  statusApproved: {
    backgroundColor: '#E3F2FD',
    borderColor: '#90CAF9',
  },
  statusCredited: {
    backgroundColor: '#E8F5E9',
    borderColor: '#A5D6A7',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(73, 51, 44, 0.65)',
    justifyContent: 'center',
    paddingHorizontal: ms(20),
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(20),
    borderWidth: 1.5,
    borderColor: '#C69A45',
    elevation: 6,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(14),
  },
  errorBox: {
    backgroundColor: '#FDECEA',
    padding: ms(8),
    borderRadius: ms(6),
    marginBottom: vs(10),
  },
  input: {
    backgroundColor: '#FFFFFF',
    marginBottom: vs(10),
  },
});
