import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { ms, vs } from '../../utils/responsive';
import { StandardHeader } from '../../components/StandardHeader';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { apiFetch } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { payWithRazorpay, PaymentCancelledError } from '../../services/razorpayCheckout';

type Props = NativeStackScreenProps<RootStackParamList, 'BookingSummary'>;

export const BookingSummaryScreen: React.FC<Props> = ({ navigation, route }) => {
  const theme = useTheme();
  const { user, accessToken } = useAuth();

  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'Razorpay' | 'Cash'>('Razorpay');
  const [paymentFailedModalVisible, setPaymentFailedModalVisible] = useState(false);
  const [failureReason, setFailureReason] = useState('');

  const {
    title,
    date,
    slot,
    quantity,
    totalPrice,
    type,
    poojaId,
    startDate,
    categoryId,
    sectionName,
    lineItems,
    maxAllowedPersons = 4,
    requiresDevoteeGotra = true,
    requiresDevoteeNakshatra = true,
    requiresDevoteeRashi = false,
    requiresFamilyMembers = true,
  } = route.params as any;
  const isPoojaBooking = type === 'Pooja' || !!poojaId;

  // Devotee details for Sankalpam
  const defaultName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '';
  const [devoteeName, setDevoteeName] = useState(defaultName || 'Sam Devotee');
  const [devoteePhone, setDevoteePhone] = useState(user?.phone || (user as any)?.mobile || '9032858535');
  const [devoteeGotra, setDevoteeGotra] = useState('Kashyapa');
  const [devoteeNakshatra, setDevoteeNakshatra] = useState('Rohini');
  const [devoteeRashi, setDevoteeRashi] = useState('');

  // Dynamic Family Members state for Sankalpam
  const [familyMembers, setFamilyMembers] = useState<
    Array<{ name: string; relationship: string; nakshatra: string; gotram: string }>
  >([]);

  const addFamilyMember = () => {
    if (familyMembers.length >= (maxAllowedPersons || 4) - 1) {
      Alert.alert(
        'Quota Reached',
        `This pooja seva permits a maximum of ${maxAllowedPersons} persons (1 primary devotee + ${(maxAllowedPersons || 4) - 1} family members).`
      );
      return;
    }
    setFamilyMembers((prev) => [
      ...prev,
      { name: '', relationship: 'Spouse', nakshatra: '', gotram: devoteeGotra || '' },
    ]);
  };

  const updateFamilyMember = (index: number, field: string, value: string) => {
    setFamilyMembers((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const removeFamilyMember = (index: number) => {
    setFamilyMembers((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePay = async () => {
    if (type === 'Pooja') {
      if (!devoteeName.trim() || !devoteePhone.trim()) {
        Alert.alert('Details Required', 'Please enter devotee name and phone number for the pooja sankalpam.');
        return;
      }
    }

    setIsProcessing(true);
    setPaymentFailedModalVisible(false);

    try {
      if (type === 'Pooja' && poojaId) {
        // Pay online through Razorpay first; the server confirms the payment before booking.
        const checkout =
          paymentMethod === 'Razorpay'
            ? await payWithRazorpay({
                amount: totalPrice,
                purpose: 'pooja',
                accessToken,
                prefill: { name: devoteeName.trim(), phone: devoteePhone.trim(), email: user?.email },
              })
            : null;

        // Clean up family members
        const validFamily = familyMembers.filter((m) => m && m.name && m.name.trim().length > 0);
        const allSankalpamNames = [
          devoteeName.trim(),
          ...validFamily.map((m) => `${m.name.trim()} (${m.relationship || 'Family'})`),
        ];

        // Call Pooja Booking Endpoint
        const payload = {
          poojaId,
          devoteeName: devoteeName.trim(),
          devoteePhone: devoteePhone.trim(),
          devoteeGotra: devoteeGotra.trim(),
          devoteeNakshatra: devoteeNakshatra.trim(),
          devoteeRashi: devoteeRashi.trim(),
          familyMembers: validFamily,
          sankalpamNames: allSankalpamNames,
          maxAllowedPersons,
          startDate: startDate || new Date().toISOString(),
          paymentMode: paymentMethod,
          razorpayOrderId: checkout?.razorpayOrderId,
          razorpayPaymentId: checkout?.razorpayPaymentId,
          razorpaySignature: checkout?.razorpaySignature,
        };

        const result = await apiFetch('/pooja-bookings/book', {
          method: 'POST',
          body: JSON.stringify(payload),
        }, accessToken);

        setIsProcessing(false);

        if (result?.success && result.data) {
          navigation.navigate('SuccessScreen', {
            title,
            date,
            slot,
            quantity,
            bookingId: result.data.uniqueBookingCode || result.data._id,
            isCashPending: paymentMethod === 'Cash',
            amount: totalPrice,
            type: 'Pooja',
          });
        } else {
          Alert.alert('Booking Error', result?.message || 'Failed to complete pooja reservation.');
          setFailureReason(result?.message || 'Payment capture failed or was declined by bank gateway.');
          setPaymentFailedModalVisible(true);
        }
      } else {
        // Standard General Ticket Booking
        const isCash = paymentMethod === 'Cash';
        const lines: { categoryId?: string; quantity: number; price: number }[] =
          Array.isArray(lineItems) && lineItems.length > 0
            ? lineItems
            : [{ categoryId, quantity, price: totalPrice / quantity }];
        const items = lines.map((line) => ({
          type: 'Ticket',
          name: title,
          price: line.price,
          quantity: line.quantity,
          persons: line.quantity,
          date: date,
          slotTime: slot,
          description: title,
          categoryId: line.categoryId,
          sectionName,
        }));

        // Pay online through Razorpay first; the server prices the tickets and confirms the payment.
        const checkout = isCash
          ? null
          : await payWithRazorpay({
              amount: totalPrice,
              purpose: 'ticket',
              accessToken,
              prefill: { name: devoteeName.trim(), phone: devoteePhone.trim(), email: user?.email },
            });

        const result = await apiFetch(
          '/transactions',
          {
            method: 'POST',
            body: JSON.stringify({
              paymentMethod: isCash ? 'Cash' : 'Razorpay',
              totalAmount: totalPrice,
              items,
              razorpayOrderId: checkout?.razorpayOrderId,
              razorpayPaymentId: checkout?.razorpayPaymentId,
              razorpaySignature: checkout?.razorpaySignature,
            }),
          },
          accessToken
        );

        setIsProcessing(false);

        if (result?.success) {
          navigation.navigate('SuccessScreen', {
            title,
            date,
            slot,
            quantity,
            bookingId: result.data.receiptNumber,
            isCashPending: isCash,
            amount: totalPrice,
          });
        } else {
          Alert.alert('Payment Failed', result?.message || 'Checkout failed.');
          setFailureReason(result?.message || 'Online payment capture was not verified. No pass generated.');
          setPaymentFailedModalVisible(true);
        }
      }
    } catch (err: any) {
      setIsProcessing(false);
      if (err instanceof PaymentCancelledError) return;
      Alert.alert('Network Error', err?.message || 'Network error during checkout.');
      setFailureReason(err?.message || 'Network communication error during payment capture.');
      setPaymentFailedModalVisible(true);
    }
  };

  return (
    <View style={styles.container}>
      {/* Standard Sacred Header */}
      <StandardHeader
        title="Checkout & Confirmation"
        subtitle="TIRTHA Vedic Sanctuary"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Service Details Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="file-document-outline" size={ms(18)} color="#652D27" />
            <Text variant="body2" style={styles.cardHeading}>
              Reservation Details
            </Text>
          </View>

          <View style={styles.row}>
            <Text variant="caption" style={styles.label}>
              Sacred Offering / Service
            </Text>
            <Text variant="body2" style={styles.value} numberOfLines={1}>
              {title}
            </Text>
          </View>
          <Divider style={styles.divider} />

          <View style={styles.row}>
            <Text variant="caption" style={styles.label}>
              Date / Validity
            </Text>
            <Text variant="body2" style={styles.value}>
              {date}
            </Text>
          </View>
          <Divider style={styles.divider} />

          <View style={styles.row}>
            <Text variant="caption" style={styles.label}>
              Timing / Slot
            </Text>
            <Text variant="body2" style={styles.value}>
              {slot}
            </Text>
          </View>
          <Divider style={styles.divider} />

          <View style={styles.row}>
            <Text variant="caption" style={styles.label}>
              Quantity
            </Text>
            <Text variant="body2" style={styles.value}>
              {quantity}
            </Text>
          </View>
        </View>

        {/* Devotee Sankalpam Info Form (If Pooja) */}
        {type === 'Pooja' && (
          <View style={styles.card}>
            <View style={[styles.cardHeader, { justifyContent: 'space-between', flexWrap: 'wrap', gap: ms(6) }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: ms(160) }}>
                <MaterialCommunityIcons name="hands-pray" size={ms(18)} color="#C69A45" />
                <Text variant="body2" style={[styles.cardHeading, { flex: 1 }]} numberOfLines={1}>
                  Devotee & Family Sankalpam
                </Text>
              </View>
              <View style={[styles.quotaPill, { flexShrink: 0 }]}>
                <Text variant="caption" style={styles.quotaPillText}>
                  Quota: {familyMembers.length + 1}/{maxAllowedPersons || 4} Allowed
                </Text>
              </View>
            </View>

            <View style={{ marginTop: vs(8), gap: vs(10) }}>
              {/* Primary Devotee Section */}
              <View style={styles.memberSubCard}>
                <View style={styles.memberSubHeader}>
                  <Text variant="caption" style={styles.memberBadgeText}>
                    PRIMARY DEVOTEE (TICKET HOLDER)
                  </Text>
                </View>

                <View style={{ gap: vs(8), marginTop: vs(6) }}>
                  <View>
                    <Text variant="caption" style={styles.inputLabel}>
                      Full Name *
                    </Text>
                    <TextInput
                      value={devoteeName}
                      onChangeText={setDevoteeName}
                      placeholder="Enter primary devotee full name"
                      placeholderTextColor="#999"
                      style={styles.textInput}
                    />
                  </View>

                  <View>
                    <Text variant="caption" style={styles.inputLabel}>
                      WhatsApp / Mobile Number *
                    </Text>
                    <TextInput
                      value={devoteePhone}
                      onChangeText={setDevoteePhone}
                      keyboardType="phone-pad"
                      placeholder="10-digit mobile number"
                      placeholderTextColor="#999"
                      style={styles.textInput}
                    />
                  </View>

                  <View style={{ flexDirection: 'row', gap: ms(8) }}>
                    {requiresDevoteeGotra && (
                      <View style={{ flex: 1 }}>
                        <Text variant="caption" style={styles.inputLabel}>
                          Gotram
                        </Text>
                        <TextInput
                          value={devoteeGotra}
                          onChangeText={setDevoteeGotra}
                          placeholder="e.g. Kashyapa"
                          placeholderTextColor="#999"
                          style={styles.textInput}
                        />
                      </View>
                    )}
                    {requiresDevoteeNakshatra && (
                      <View style={{ flex: 1 }}>
                        <Text variant="caption" style={styles.inputLabel}>
                          Nakshatram
                        </Text>
                        <TextInput
                          value={devoteeNakshatra}
                          onChangeText={setDevoteeNakshatra}
                          placeholder="e.g. Rohini"
                          placeholderTextColor="#999"
                          style={styles.textInput}
                        />
                      </View>
                    )}
                  </View>

                  {requiresDevoteeRashi && (
                    <View>
                      <Text variant="caption" style={styles.inputLabel}>
                        Rashi / Moon Sign
                      </Text>
                      <TextInput
                        value={devoteeRashi}
                        onChangeText={setDevoteeRashi}
                        placeholder="e.g. Vrishabha / Mesha"
                        placeholderTextColor="#999"
                        style={styles.textInput}
                      />
                    </View>
                  )}
                </View>
              </View>

              {/* Additional Family Members (Sankalpam Inclusion) */}
              {requiresFamilyMembers && (
                <View style={{ marginTop: vs(4) }}>
                  <View style={styles.familyHeaderRow}>
                    <View style={{ flex: 1, paddingRight: ms(8) }}>
                      <Text variant="body2" style={{ fontWeight: 'bold', color: '#652D27' }}>
                        Family Members for Archana
                      </Text>
                      <Text variant="caption" style={{ color: '#49332C', opacity: 0.8 }} numberOfLines={2}>
                        Include spouse, children or parents in the sacred sankalpam chants.
                      </Text>
                    </View>

                    {familyMembers.length < (maxAllowedPersons || 4) - 1 && (
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={addFamilyMember}
                        style={[styles.addMemberBtn, { flexShrink: 0 }]}
                      >
                        <MaterialCommunityIcons name="account-plus" size={ms(14)} color="#FFFFFF" />
                        <Text variant="caption" style={styles.addMemberBtnText}>
                          + Add Member
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Render Added Family Members */}
                  {familyMembers.map((member, index) => (
                    <View key={index} style={styles.familyMemberBox}>
                      <View style={styles.familyMemberTopRow}>
                        <Text variant="caption" style={styles.memberNumberLabel}>
                          Member #{index + 2}
                        </Text>
                        <TouchableOpacity
                          onPress={() => removeFamilyMember(index)}
                          style={styles.removeMemberBtn}
                        >
                          <MaterialCommunityIcons name="trash-can-outline" size={ms(16)} color="#9E2A2B" />
                        </TouchableOpacity>
                      </View>

                      <View style={{ gap: vs(6) }}>
                        <TextInput
                          value={member.name}
                          onChangeText={(txt) => updateFamilyMember(index, 'name', txt)}
                          placeholder="Member Full Name"
                          placeholderTextColor="#999"
                          style={styles.textInput}
                        />

                        {/* Relationship Selection Chips */}
                        <View style={styles.relChipsRow}>
                          {['Spouse', 'Son', 'Daughter', 'Mother', 'Father'].map((rel) => {
                            const isSelected = member.relationship === rel;
                            return (
                              <TouchableOpacity
                                key={rel}
                                activeOpacity={0.7}
                                onPress={() => updateFamilyMember(index, 'relationship', rel)}
                                style={[styles.relChip, isSelected && styles.relChipActive]}
                              >
                                <Text
                                  variant="caption"
                                  style={[styles.relChipText, isSelected && styles.relChipTextActive]}
                                >
                                  {rel}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>

                        <View style={{ flexDirection: 'row', gap: ms(8) }}>
                          <TextInput
                            value={member.nakshatra}
                            onChangeText={(txt) => updateFamilyMember(index, 'nakshatra', txt)}
                            placeholder="Nakshatra"
                            placeholderTextColor="#999"
                            style={[styles.textInput, { flex: 1 }]}
                          />
                          <TextInput
                            value={member.gotram}
                            onChangeText={(txt) => updateFamilyMember(index, 'gotram', txt)}
                            placeholder="Gotram"
                            placeholderTextColor="#999"
                            style={[styles.textInput, { flex: 1 }]}
                          />
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        )}

        {/* Payment Method Selector */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="credit-card-outline" size={ms(18)} color="#652D27" />
            <Text variant="body2" style={styles.cardHeading}>
              Choose Payment Method
            </Text>
          </View>

          <View style={{ marginTop: vs(10), gap: vs(8) }}>
            {/* Online Razorpay / UPI */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setPaymentMethod('Razorpay')}
              style={[
                styles.paymentOption,
                paymentMethod === 'Razorpay' && styles.paymentOptionActive,
              ]}
            >
              <MaterialCommunityIcons
                name="shield-check"
                size={ms(22)}
                color={paymentMethod === 'Razorpay' ? '#652D27' : '#888'}
              />
              <View style={{ flex: 1, marginLeft: ms(10) }}>
                <Text
                  variant="body2"
                  style={{
                    fontWeight: 'bold',
                    color: paymentMethod === 'Razorpay' ? '#652D27' : '#49332C',
                  }}
                >
                  Razorpay Secure Online / UPI
                </Text>
                <Text variant="caption" style={{ color: '#666', marginTop: vs(2) }}>
                  Instant digital activation & immediate daily QR pass generation.
                </Text>
              </View>
              <MaterialCommunityIcons
                name={paymentMethod === 'Razorpay' ? 'radiobox-marked' : 'radiobox-blank'}
                size={ms(20)}
                color={paymentMethod === 'Razorpay' ? '#652D27' : '#888'}
              />
            </TouchableOpacity>

            {/* Pay at Counter (Cash) - AVAILABLE STRICTLY FOR POOJAS ONLY */}
            {isPoojaBooking && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setPaymentMethod('Cash')}
                style={[
                  styles.paymentOption,
                  paymentMethod === 'Cash' && styles.paymentOptionActive,
                ]}
              >
                <MaterialCommunityIcons
                  name="cash-multiple"
                  size={ms(22)}
                  color={paymentMethod === 'Cash' ? '#652D27' : '#888'}
                />
                <View style={{ flex: 1, marginLeft: ms(10) }}>
                  <Text
                    variant="body2"
                    style={{
                      fontWeight: 'bold',
                      color: paymentMethod === 'Cash' ? '#652D27' : '#49332C',
                    }}
                  >
                    Pay at Temple Counter (Cash)
                  </Text>
                  <Text variant="caption" style={{ color: '#666', marginTop: vs(2) }}>
                    Pay cash at temple counter. Pass activates once counter staff collects amount.
                  </Text>
                </View>
                <MaterialCommunityIcons
                  name={paymentMethod === 'Cash' ? 'radiobox-marked' : 'radiobox-blank'}
                  size={ms(20)}
                  color={paymentMethod === 'Cash' ? '#652D27' : '#888'}
                />
              </TouchableOpacity>
            )}

            {!isPoojaBooking && (
              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FAF7EF', padding: ms(8), borderRadius: ms(8), borderWidth: 1, borderColor: '#EDE2CF', marginTop: vs(4) }}>
                <MaterialCommunityIcons name="lock-check" size={ms(16)} color="#2E7D32" />
                <Text variant="caption" style={{ color: '#49332C', marginLeft: ms(6), flex: 1 }}>
                  Entry and darshan passes require online payment for instant verified barcode generation.
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Notice Box for Cash */}
        {isPoojaBooking && paymentMethod === 'Cash' && (
          <View style={styles.cashNoticeBox}>
            <MaterialCommunityIcons name="information-outline" size={ms(18)} color="#C69A45" />
            <Text variant="caption" color="#652D27" style={{ flex: 1, marginLeft: ms(6), fontWeight: '600' }}>
              Reference code will be provided. Pay cash at the temple billing counter to activate your pass.
            </Text>
          </View>
        )}

        {/* Total Payable Summary Card */}
        <View style={styles.totalCard}>
          <View style={styles.row}>
            <View>
              <Text variant="caption" color="#652D27" style={{ fontWeight: '600' }}>
                Total Payable Amount
              </Text>
              <Text variant="caption" color="#49332C" style={{ opacity: 0.7 }}>
                Includes all sacred ritual items
              </Text>
            </View>
            <Text variant="h2" color="#652D27" style={{ fontWeight: 'bold' }}>
              ₹{totalPrice}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Footer Booking Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.checkoutBtn, isProcessing && { opacity: 0.7 }]}
          disabled={isProcessing}
          onPress={handlePay}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color="#FAF7EF" />
          ) : (
            <>
              <MaterialCommunityIcons
                name={paymentMethod === 'Razorpay' ? 'shield-check' : 'cash-register'}
                size={ms(18)}
                color="#C69A45"
              />
              <Text variant="body2" style={styles.checkoutBtnText}>
                {paymentMethod === 'Razorpay'
                  ? `Pay ₹${totalPrice} Online`
                  : `Confirm & Pay ₹${totalPrice} at Counter`}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Rebooking & Payment Failed Recovery Modal */}
      <Modal
        visible={paymentFailedModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPaymentFailedModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.failedModalCard}>
            <View style={styles.failedIconCircle}>
              <MaterialCommunityIcons name="alert-circle-outline" size={ms(38)} color="#9E2A2B" />
            </View>

            <Text variant="h3" style={styles.failedTitle}>
              Payment Incomplete
            </Text>
            <Text variant="body2" style={styles.failedSubtitle}>
              Your online payment was not captured. No amount has been deducted from your bank and no pass has been issued.
            </Text>

            {/* Error Message Pill */}
            {failureReason ? (
              <View style={styles.errorBanner}>
                <MaterialCommunityIcons name="information-outline" size={ms(14)} color="#9E2A2B" />
                <Text variant="caption" style={styles.errorBannerText} numberOfLines={2}>
                  {failureReason}
                </Text>
              </View>
            ) : null}

            {/* Preserved Booking Summary */}
            <View style={styles.failedSummaryBox}>
              <View style={styles.summaryItemRow}>
                <Text variant="caption" style={styles.failedLabel}>Service</Text>
                <Text variant="caption" style={styles.failedValue} numberOfLines={1}>{title}</Text>
              </View>
              <View style={styles.summaryItemRow}>
                <Text variant="caption" style={styles.failedLabel}>Date & Slot</Text>
                <Text variant="caption" style={styles.failedValue}>{date} • {slot}</Text>
              </View>
              <View style={styles.summaryItemRow}>
                <Text variant="caption" style={styles.failedLabel}>Devotee</Text>
                <Text variant="caption" style={styles.failedValue}>{devoteeName} ({devoteePhone})</Text>
              </View>
              <View style={[styles.summaryItemRow, { borderBottomWidth: 0 }]}>
                <Text variant="caption" style={[styles.failedLabel, { fontWeight: 'bold' }]}>Amount</Text>
                <Text variant="body2" style={[styles.failedValue, { color: '#652D27', fontWeight: 'bold' }]}>₹{totalPrice}</Text>
              </View>
            </View>

            {/* Action Buttons: 1-Tap Rebook / Retry */}
            <TouchableOpacity
              style={styles.retryBtn}
              activeOpacity={0.85}
              onPress={() => {
                setPaymentFailedModalVisible(false);
                handlePay();
              }}
            >
              <MaterialCommunityIcons name="refresh" size={ms(18)} color="#FAF7EF" />
              <Text variant="body2" style={styles.retryBtnText}>
                Retry Payment (Rebook)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.reviewBtn}
              activeOpacity={0.85}
              onPress={() => setPaymentFailedModalVisible(false)}
            >
              <Text variant="body2" style={styles.reviewBtnText}>
                Change Payment Mode / Review
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7EF',
  },
  header: {
    backgroundColor: '#652D27',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(16),
    paddingVertical: vs(12),
    borderBottomWidth: 1,
    borderBottomColor: '#C69A45',
  },
  backButton: {
    padding: ms(6),
    marginRight: ms(8),
    borderRadius: ms(8),
    backgroundColor: '#49332C',
  },
  headerTitle: {
    color: '#FAF7EF',
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: '#C69A45',
    fontWeight: '500',
    marginTop: vs(1),
  },
  scrollContent: {
    padding: ms(14),
    paddingBottom: vs(100),
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: ms(14),
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    marginBottom: vs(12),
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: vs(10),
  },
  cardHeading: {
    color: '#49332C',
    fontWeight: 'bold',
    marginLeft: ms(6),
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: vs(4),
  },
  label: {
    color: '#49332C',
    opacity: 0.7,
  },
  value: {
    color: '#49332C',
    fontWeight: 'bold',
  },
  divider: {
    marginVertical: vs(8),
    backgroundColor: '#EDE2CF',
  },
  inputLabel: {
    color: '#49332C',
    fontWeight: 'bold',
    marginBottom: vs(3),
  },
  textInput: {
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    borderRadius: ms(8),
    paddingHorizontal: ms(10),
    paddingVertical: vs(8),
    fontSize: ms(12),
    color: '#49332C',
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ms(12),
    borderRadius: ms(12),
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
    backgroundColor: '#FAF7EF',
  },
  paymentOptionActive: {
    borderColor: '#652D27',
    backgroundColor: '#FFF8F6',
  },
  cashNoticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF7E6',
    borderWidth: 1,
    borderColor: '#E5C07B',
    padding: ms(12),
    borderRadius: ms(12),
    marginBottom: vs(12),
  },
  totalCard: {
    backgroundColor: '#FAF7EF',
    borderWidth: 1.5,
    borderColor: '#C69A45',
    padding: ms(14),
    borderRadius: ms(14),
    marginBottom: vs(12),
  },
  footer: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EDE2CF',
    padding: ms(14),
  },
  checkoutBtn: {
    backgroundColor: '#652D27',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: vs(13),
    borderRadius: ms(12),
    gap: ms(6),
  },
  checkoutBtnText: {
    color: '#FAF7EF',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(43, 24, 21, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(20),
  },
  failedModalCard: {
    backgroundColor: '#FAF7EF',
    borderRadius: ms(20),
    padding: ms(20),
    width: '100%',
    maxWidth: ms(360),
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
  },
  failedIconCircle: {
    width: ms(60),
    height: ms(60),
    borderRadius: ms(30),
    backgroundColor: '#FBEBEB',
    borderWidth: 1.5,
    borderColor: '#9E2A2B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(12),
  },
  failedTitle: {
    color: '#652D27',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: ms(18),
  },
  failedSubtitle: {
    color: '#49332C',
    textAlign: 'center',
    marginTop: vs(6),
    lineHeight: ms(18),
    opacity: 0.85,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#F5C2C7',
    paddingHorizontal: ms(10),
    paddingVertical: vs(6),
    borderRadius: ms(8),
    marginTop: vs(10),
    width: '100%',
    gap: ms(6),
  },
  errorBannerText: {
    color: '#9E2A2B',
    flex: 1,
    fontSize: ms(11),
  },
  failedSummaryBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    borderRadius: ms(12),
    padding: ms(12),
    width: '100%',
    marginTop: vs(12),
  },
  summaryItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: vs(5),
    borderBottomWidth: 1,
    borderBottomColor: '#F4ECE1',
  },
  failedLabel: {
    color: '#7A6258',
  },
  failedValue: {
    color: '#49332C',
    fontWeight: '600',
    maxWidth: '65%',
  },
  retryBtn: {
    backgroundColor: '#652D27',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: vs(12),
    borderRadius: ms(10),
    width: '100%',
    marginTop: vs(16),
    gap: ms(6),
  },
  retryBtnText: {
    color: '#FAF7EF',
    fontWeight: 'bold',
  },
  reviewBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
    paddingVertical: vs(10),
    borderRadius: ms(10),
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: vs(8),
  },
  reviewBtnText: {
    color: '#49332C',
    fontWeight: '600',
  },
  quotaPill: {
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#C69A45',
    paddingHorizontal: ms(8),
    paddingVertical: vs(2),
    borderRadius: ms(8),
  },
  quotaPillText: {
    color: '#652D27',
    fontWeight: '700',
    fontSize: ms(11),
  },
  memberSubCard: {
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    borderRadius: ms(12),
    padding: ms(10),
  },
  memberSubHeader: {
    borderBottomWidth: 1,
    borderBottomColor: '#EDE2CF',
    paddingBottom: vs(4),
  },
  memberBadgeText: {
    color: '#C69A45',
    fontWeight: 'bold',
    fontSize: ms(10),
    letterSpacing: 0.5,
  },
  familyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(8),
    marginTop: vs(4),
  },
  addMemberBtn: {
    backgroundColor: '#652D27',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(10),
    paddingVertical: vs(5),
    borderRadius: ms(8),
    gap: ms(4),
  },
  addMemberBtnText: {
    color: '#FAF7EF',
    fontWeight: 'bold',
    fontSize: ms(11),
  },
  familyMemberBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    borderRadius: ms(12),
    padding: ms(10),
    marginBottom: vs(8),
  },
  familyMemberTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(6),
  },
  memberNumberLabel: {
    color: '#652D27',
    fontWeight: 'bold',
    fontSize: ms(11),
  },
  removeMemberBtn: {
    padding: ms(4),
  },
  relChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(6),
    marginVertical: vs(2),
  },
  relChip: {
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    paddingHorizontal: ms(8),
    paddingVertical: vs(3),
    borderRadius: ms(6),
  },
  relChipActive: {
    backgroundColor: '#652D27',
    borderColor: '#652D27',
  },
  relChipText: {
    color: '#49332C',
    fontSize: ms(11),
    fontWeight: '600',
  },
  relChipTextActive: {
    color: '#FAF7EF',
    fontWeight: 'bold',
  },
});
