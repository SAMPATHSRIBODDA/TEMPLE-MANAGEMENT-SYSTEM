import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Share,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme, TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { EmptyState } from '../../components/EmptyState';
import { ms, vs } from '../../utils/responsive';
import { useBranding } from '../../branding/brandingContext';
import { StandardHeader } from '../../components/StandardHeader';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { API_BASE_URL } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../services/notificationService';
import { payWithRazorpay, PaymentCancelledError } from '../../services/razorpayCheckout';

type Props = NativeStackScreenProps<RootStackParamList, 'Donations'>;

const PRESET_AMOUNTS = [501, 1116, 2500, 5001, 11116, 25001];

interface CategoryItem {
  id: string;
  name: string;
  category?: string;
  minAmount?: number;
  taxExempt?: boolean;
  description?: string;
}

interface DonationRecord {
  _id: string;
  receiptNumber: string;
  donorName: string;
  donorPhone: string;
  amount: number;
  donationCategory: string;
  paymentMethod: string;
  transactionId?: string;
  createdAt: string;
  gotra?: string;
  panNumber?: string;
  sankalpam?: string;
}

export const DonationScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const { branding } = useBranding();
  const { user, accessToken } = useAuth();

  const [activeTab, setActiveTab] = useState<'donate' | 'history'>('donate');
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedScheme, setSelectedScheme] = useState<CategoryItem | null>(null);
  const [amount, setAmount] = useState('1116');

  // Devotee details
  const defaultDonorName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '';
  const [donorName, setDonorName] = useState(defaultDonorName);
  const [donorPhone, setDonorPhone] = useState(user?.phone || '');
  const [donorEmail, setDonorEmail] = useState(user?.email || '');
  const [gotra, setGotra] = useState('');
  const [nakshatra, setNakshatra] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [sankalpam, setSankalpam] = useState('');

  // Payment state
  const [isProcessing, setIsProcessing] = useState(false);
  const [receiptModalVisible, setReceiptModalVisible] = useState(false);
  const [currentReceipt, setCurrentReceipt] = useState<any | null>(null);

  // History state
  const [historyList, setHistoryList] = useState<DonationRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Fetch Admin-Configured Donation Plans / Categories
  const fetchCategories = useCallback(async () => {
    setLoadingCategories(true);
    try {
      const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';
      const res = await fetch(
        `${API_BASE_URL}/donations/categories${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`
      );
      const data = await res.json();
      if (data?.success && Array.isArray(data.data)) {
        setCategories(data.data);
        if (data.data.length > 0) {
          setSelectedCategory(data.data[0].name);
          setSelectedScheme(data.data[0]);
          if (data.data[0].minAmount && data.data[0].minAmount > 1116) {
            setAmount(String(data.data[0].minAmount));
          }
        }
      }
    } catch (err) {
      console.warn('Error fetching temple donation schemes:', err);
    } finally {
      setLoadingCategories(false);
    }
  }, [branding?.id]);

  // Fetch Devotee Donation History
  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const headers: Record<string, string> = accessToken
        ? { Authorization: `Bearer ${accessToken}` }
        : {};
      const phoneParam = donorPhone || user?.phone || '';
      const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';

      const url = `${API_BASE_URL}/donations/my-history?phone=${encodeURIComponent(phoneParam)}${
        tId ? `&templeId=${encodeURIComponent(tId)}` : ''
      }`;
      const res = await fetch(url, { headers });
      const data = await res.json();
      if (data?.success && Array.isArray(data.data)) {
        setHistoryList(data.data);
      }
    } catch (err) {
      console.warn('Error fetching personal donation history:', err);
    } finally {
      setLoadingHistory(false);
    }
  }, [accessToken, donorPhone, user?.phone, branding?.id]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab, fetchHistory]);

  const handleSelectScheme = (scheme: CategoryItem) => {
    setSelectedCategory(scheme.name);
    setSelectedScheme(scheme);
    if (scheme.minAmount && parseInt(amount, 10) < scheme.minAmount) {
      setAmount(String(scheme.minAmount));
    }
  };

  // Online Razorpay Payment Flow (Online Gateway Only)
  const handleRazorpayPayment = async () => {
    const numAmount = parseInt(amount, 10);
    if (!numAmount || numAmount < 1) {
      Alert.alert('Invalid Amount', 'Please enter a valid donation offering amount (at least ₹1).');
      return;
    }
    if (selectedScheme?.minAmount && numAmount < selectedScheme.minAmount) {
      Alert.alert(
        'Minimum Offering',
        `The minimum offering for "${selectedScheme.name}" is ₹${selectedScheme.minAmount.toLocaleString('en-IN')}.`
      );
      return;
    }
    if (!donorName.trim()) {
      Alert.alert('Missing Detail', 'Please enter devotee full name for the sacred receipt.');
      return;
    }
    if (!donorPhone.trim()) {
      Alert.alert('Missing Detail', 'Please enter WhatsApp mobile number to receive the digital receipt.');
      return;
    }

    setIsProcessing(true);
    try {
      const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';

      // 1. Create Razorpay Order on Backend
      const orderRes = await fetch(`${API_BASE_URL}/donations/razorpay-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          templeId: tId,
          amount: numAmount,
          donorName: donorName.trim(),
          donorPhone: donorPhone.trim(),
          donorEmail: donorEmail.trim(),
          gotra: gotra.trim(),
          nakshatra: nakshatra.trim(),
          panNumber: panNumber.trim().toUpperCase(),
          sankalpam: sankalpam.trim(),
          donationCategory: selectedCategory,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderData?.success) {
        throw new Error(orderData?.message || 'Could not initiate online payment order');
      }

      // 2. Razorpay checkout in the secure browser
      const checkout = await payWithRazorpay({
        orderId: orderData.orderId,
        purpose: 'donation',
        accessToken,
        prefill: { name: donorName.trim(), phone: donorPhone.trim(), email: donorEmail.trim() },
      });

      // 3. Verify Payment & Generate Official Receipt ONLY after verified payment
      const verifyRes = await fetch(`${API_BASE_URL}/donations/verify-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          donationId: orderData.donationId,
          razorpayOrderId: checkout.razorpayOrderId,
          razorpayPaymentId: checkout.razorpayPaymentId,
          razorpaySignature: checkout.razorpaySignature,
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyData?.success) {
        throw new Error(verifyData?.message || 'Payment verification failed');
      }

      // 4. Show Official Digital Receipt
      setCurrentReceipt(verifyData.data);
      setReceiptModalVisible(true);

      // Trigger hard system notification
      notificationService.triggerHardNotification({
        title: '🙏 Sacred Donation Confirmed!',
        body: `Receipt #${verifyData.data.receiptNumber}: ₹${Number(verifyData.data.amount).toLocaleString(
          'en-IN'
        )} received for ${verifyData.data.donationCategory}. Official 80G tax receipt ready.`,
        channelId: 'tirtha_tickets_channel',
      });

      // Refresh history in background
      fetchHistory();
    } catch (err: any) {
      if (err instanceof PaymentCancelledError) return;
      Alert.alert('Payment Error', err.message || 'Payment could not be processed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const shareReceipt = async () => {
    if (!currentReceipt) return;
    try {
      await Share.share({
        message: `🙏 Official Sacred Donation Receipt\nTemple: ${
          currentReceipt.templeName || branding?.name || 'Sri Venkateswara Swamy Temple'
        }\nReceipt No: ${currentReceipt.receiptNumber}\nDonor: ${currentReceipt.donorName}\nCause: ${
          currentReceipt.donationCategory
        }\nAmount: ₹${Number(currentReceipt.amount).toLocaleString(
          'en-IN'
        )}\nPayment: Online Gateway (Verified)\nDate: ${new Date(
          currentReceipt.date
        ).toLocaleString('en-IN')}\n\nSection 80G Tax Exemption Certified.`,
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <View style={styles.container}>
      <StandardHeader
        title="Donations & Hundi"
        subtitle={branding?.name || 'TIRTHA Sacred Sanctuary'}
        onBack={() => navigation.goBack()}
        rightIcon="history"
        onRightPress={() => setActiveTab(activeTab === 'donate' ? 'history' : 'donate')}
      />

      {/* Primary Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          onPress={() => setActiveTab('donate')}
          style={[styles.tabButton, activeTab === 'donate' && styles.tabButtonActive]}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons
            name="heart-outline"
            size={ms(16)}
            color={activeTab === 'donate' ? '#FAF7EF' : '#49332C'}
          />
          <Text
            variant="caption"
            style={[styles.tabButtonText, activeTab === 'donate' && styles.tabButtonTextActive]}
          >
            Sacred Offering
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('history')}
          style={[styles.tabButton, activeTab === 'history' && styles.tabButtonActive]}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons
            name="receipt-text-outline"
            size={ms(16)}
            color={activeTab === 'history' ? '#FAF7EF' : '#49332C'}
          />
          <Text
            variant="caption"
            style={[styles.tabButtonText, activeTab === 'history' && styles.tabButtonTextActive]}
          >
            My Receipts ({historyList.length})
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'donate' ? (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Sacred Temple Header Direct */}
          <View style={styles.heroBoxDirect}>
            <View style={styles.templeEmblemCircle}>
              <MaterialCommunityIcons name="temple-hindu" size={ms(32)} color="#C69A45" />
            </View>
            <Text variant="h2" style={styles.templeTitleDirect}>
              {branding?.name || 'Sri Venkateswara Swamy Temple'}
            </Text>
            <Text variant="caption" style={styles.templeSubDirect}>
              Devotional E-Hundi & Seva Plans • 100% Tax Deductible (Sec 80G)
            </Text>
          </View>

          {/* SECTION 1: ADMIN-CONFIGURED DONATION PLANS */}
          <View style={styles.sectionHeaderRow}>
            <MaterialCommunityIcons name="crown-outline" size={ms(18)} color="#652D27" />
            <Text variant="h3" style={styles.sectionTitle}>
              1. Choose Sacred Purpose / Plan
            </Text>
          </View>
          <Text variant="caption" style={styles.sectionSubtitle}>
            Showing official schemes established by temple administration
          </Text>

          {loadingCategories ? (
            <ActivityIndicator size="small" color="#652D27" style={{ marginVertical: vs(16) }} />
          ) : categories.length === 0 ? (
            <View style={styles.emptyCategoriesBox}>
              <Text variant="caption" style={{ color: '#49332C' }}>
                No custom plans currently active. You may offer a direct devotion below.
              </Text>
            </View>
          ) : (
            <View style={styles.categoryGrid}>
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.name;
                return (
                  <TouchableOpacity
                    key={cat.id || cat.name}
                    onPress={() => handleSelectScheme(cat)}
                    style={[styles.categoryCard, isSelected && styles.categoryCardActive]}
                    activeOpacity={0.85}
                  >
                    <View style={styles.categoryHeaderRow}>
                      <View style={{ flex: 1, marginRight: ms(8) }}>
                        <Text
                          variant="body2"
                          style={[
                            styles.categoryName,
                            isSelected && { color: '#652D27', fontWeight: 'bold' },
                          ]}
                        >
                          {cat.name}
                        </Text>
                        {cat.category && (
                          <Text variant="caption" style={styles.categoryCategory}>
                            Category: {cat.category}
                          </Text>
                        )}
                      </View>
                      <MaterialCommunityIcons
                        name={isSelected ? 'radiobox-marked' : 'radiobox-blank'}
                        size={ms(20)}
                        color={isSelected ? '#652D27' : '#C69A45'}
                      />
                    </View>

                    <View style={styles.categoryFooterRow}>
                      <View style={styles.taxExemptChip}>
                        <MaterialCommunityIcons name="shield-check" size={ms(12)} color="#2E7D32" />
                        <Text variant="caption" style={styles.taxExemptText}>
                          {cat.taxExempt !== false ? '80G Tax Exemption' : 'General Offering'}
                        </Text>
                      </View>
                      {cat.minAmount ? (
                        <Text variant="caption" style={styles.minAmountText}>
                          Min: ₹{cat.minAmount.toLocaleString('en-IN')}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* SECTION 2: CONTRIBUTION AMOUNT */}
          <View style={[styles.sectionHeaderRow, { marginTop: vs(16) }]}>
            <MaterialCommunityIcons name="currency-inr" size={ms(18)} color="#652D27" />
            <Text variant="h3" style={styles.sectionTitle}>
              2. Offering Amount
            </Text>
          </View>
          <Text variant="caption" style={styles.sectionSubtitle}>
            Select a sacred denomination or enter an extra custom amount
          </Text>

          {/* Quick Denominations */}
          <View style={styles.presetGrid}>
            {PRESET_AMOUNTS.map((amt) => {
              const isSelected = amount === amt.toString();
              return (
                <TouchableOpacity
                  key={amt}
                  onPress={() => setAmount(amt.toString())}
                  style={[styles.presetItem, isSelected && styles.presetItemActive]}
                  activeOpacity={0.8}
                >
                  <Text
                    variant="body2"
                    style={[styles.presetText, isSelected && styles.presetTextActive]}
                  >
                    ₹{amt.toLocaleString('en-IN')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Custom Extra Offering Input Box */}
          <View style={styles.customAmountBox}>
            <Text variant="caption" style={styles.customAmountLabel}>
              Custom Offering Amount (₹)
            </Text>
            <TextInput
              mode="outlined"
              value={amount}
              onChangeText={(text) => setAmount(text.replace(/[^0-9]/g, ''))}
              keyboardType="numeric"
              style={styles.customInput}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              left={<TextInput.Affix text="₹ " textStyle={{ color: '#652D27', fontWeight: 'bold' }} />}
              placeholder="e.g. 5000"
            />
          </View>

          {/* SECTION 3: DEVOTEE DETAILS FOR RECEIPT */}
          <View style={[styles.sectionHeaderRow, { marginTop: vs(16) }]}>
            <MaterialCommunityIcons name="account-details-outline" size={ms(18)} color="#652D27" />
            <Text variant="h3" style={styles.sectionTitle}>
              3. Devotee Details for Sacred Receipt
            </Text>
          </View>
          <Text variant="caption" style={styles.sectionSubtitle}>
            Receipt with 80G tax exemption details will be issued in this name
          </Text>

          <View style={styles.formCard}>
            <TextInput
              label="Devotee Full Name *"
              mode="outlined"
              value={donorName}
              onChangeText={setDonorName}
              style={styles.formInput}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              placeholder="e.g. Srinivasa Rao"
            />

            <TextInput
              label="WhatsApp Mobile Number (for Instant Receipt) *"
              mode="outlined"
              value={donorPhone}
              onChangeText={setDonorPhone}
              keyboardType="phone-pad"
              style={styles.formInput}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              placeholder="e.g. 9876543210"
              right={<TextInput.Icon icon="whatsapp" color="#10B981" />}
            />

            <View style={{ flexDirection: 'row', gap: ms(10) }}>
              <TextInput
                label="Sacred Gotra"
                mode="outlined"
                value={gotra}
                onChangeText={setGotra}
                style={[styles.formInput, { flex: 1 }]}
                outlineColor="#EDE2CF"
                activeOutlineColor="#652D27"
                placeholder="e.g. Kashyapa"
              />
              <TextInput
                label="Nakshatra"
                mode="outlined"
                value={nakshatra}
                onChangeText={setNakshatra}
                style={[styles.formInput, { flex: 1 }]}
                outlineColor="#EDE2CF"
                activeOutlineColor="#652D27"
                placeholder="e.g. Rohini"
              />
            </View>

            <TextInput
              label="PAN Card (For 80G Income Tax Benefit)"
              mode="outlined"
              value={panNumber}
              onChangeText={(val) => setPanNumber(val.toUpperCase())}
              autoCapitalize="characters"
              maxLength={10}
              style={styles.formInput}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              placeholder="e.g. ABCDE1234F"
            />

            <TextInput
              label="Sankalpam / Dedicated Prayer Intention"
              mode="outlined"
              value={sankalpam}
              onChangeText={setSankalpam}
              style={styles.formInput}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              placeholder="e.g. Family Wellbeing, Birthday, Smaranartham"
            />
          </View>

          {/* ONLINE PAYMENT REASSURANCE BANNER (Online Only Policy) */}
          <View style={styles.onlineOnlyBanner}>
            <MaterialCommunityIcons name="shield-check" size={ms(20)} color="#2E7D32" />
            <View style={{ flex: 1, marginLeft: ms(8) }}>
              <Text variant="caption" style={{ color: '#2E7D32', fontWeight: 'bold' }}>
                Secure Online Gateway (UPI, Cards, NetBanking)
              </Text>
              <Text variant="caption" style={{ color: '#49332C', fontSize: ms(10), marginTop: vs(2) }}>
                All donations are processed strictly online with instant verified 80G tax receipt dispatch.
              </Text>
            </View>
          </View>

          {/* Pay via Online Gateway Button */}
          <TouchableOpacity
            style={styles.payButton}
            activeOpacity={0.9}
            disabled={isProcessing}
            onPress={handleRazorpayPayment}
          >
            {isProcessing ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <ActivityIndicator color="#FAF7EF" size="small" style={{ marginRight: ms(8) }} />
                <Text variant="body1" style={styles.payButtonText}>
                  Processing Sacred Payment...
                </Text>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <MaterialCommunityIcons
                  name="shield-check"
                  size={ms(20)}
                  color="#C69A45"
                  style={{ marginRight: ms(8) }}
                />
                <Text variant="body1" style={styles.payButtonText}>
                  Offer ₹{parseInt(amount, 10) ? parseInt(amount, 10).toLocaleString('en-IN') : '0'} Online
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </ScrollView>
      ) : (
        /* DEVOTEE DONATION HISTORY TAB */
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {loadingHistory ? (
            <ActivityIndicator size="large" color="#652D27" style={{ marginTop: vs(40) }} />
          ) : historyList.length === 0 ? (
            <View style={styles.emptyWrap}>
              <EmptyState
                icon="receipt"
                title="No Donation Receipts"
                subtitle="No past contributions recorded under this phone number."
                actionLabel="Offer a Donation"
                onAction={() => setActiveTab('donate')}
              />
            </View>
          ) : (
            <View style={{ gap: vs(12) }}>
              {historyList.map((item) => (
                <TouchableOpacity
                  key={item._id}
                  style={styles.historyCard}
                  activeOpacity={0.88}
                  onPress={() => {
                    setCurrentReceipt({
                      ...item,
                      date: item.createdAt,
                      templeName: branding?.name || 'Sri Venkateswara Swamy Temple',
                    });
                    setReceiptModalVisible(true);
                  }}
                >
                  <View style={styles.historyHeader}>
                    <View style={{ flex: 1, marginRight: ms(8) }}>
                      <Text variant="caption" style={styles.historyReceiptNo}>
                        {item.receiptNumber || 'OFFICIAL RECEIPT'}
                      </Text>
                      <Text variant="body1" style={styles.historyCategory} numberOfLines={1}>
                        {item.donationCategory}
                      </Text>
                      <Text variant="caption" style={styles.historyDonor}>
                        Donor: {item.donorName}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text variant="h3" style={styles.historyAmount}>
                        ₹{item.amount.toLocaleString('en-IN')}
                      </Text>
                      <View style={styles.verifiedPaidBadge}>
                        <Text variant="caption" style={styles.verifiedPaidText}>
                          ● VERIFIED PAID
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.historyFooter}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <MaterialCommunityIcons name="calendar-check" size={ms(14)} color="#C69A45" />
                      <Text variant="caption" style={{ color: '#49332C', marginLeft: ms(4) }}>
                        {new Date(item.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })} • {item.paymentMethod || 'Online'}
                      </Text>
                    </View>
                    <View style={styles.viewReceiptBadge}>
                      <Text variant="caption" style={styles.viewReceiptText}>
                        View Receipt →
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* OFFICIAL DIGITAL RECEIPT MODAL */}
      <Modal
        visible={receiptModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setReceiptModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Direct Sacred Header without Box Background */}
            <View style={styles.receiptHeaderDirect}>
              <Text variant="caption" style={styles.shlokaText}>
                ॥ SRI RAMA JAYAM ॥
              </Text>
              <Text variant="h2" style={styles.receiptTempleTitle}>
                {currentReceipt?.templeName || branding?.name || 'Sri Venkateswara Swamy Temple'}
              </Text>
              <Text variant="caption" style={styles.receiptSubTitle}>
                Official Digital Donation & Hundi Receipt
              </Text>
              <View style={styles.receiptNoTag}>
                <Text variant="caption" style={styles.receiptNoText}>
                  {currentReceipt?.receiptNumber}
                </Text>
              </View>
            </View>

            {/* Receipt Body */}
            <ScrollView style={{ maxHeight: vs(320) }} showsVerticalScrollIndicator={false}>
              <View style={styles.receiptRow}>
                <Text variant="caption" style={styles.receiptLabel}>Donor Full Name:</Text>
                <Text variant="body2" style={styles.receiptValueBold}>{currentReceipt?.donorName}</Text>
              </View>

              {currentReceipt?.donorPhone && (
                <View style={styles.receiptRow}>
                  <Text variant="caption" style={styles.receiptLabel}>Mobile Number:</Text>
                  <Text variant="body2" style={styles.receiptValue}>{currentReceipt.donorPhone}</Text>
                </View>
              )}

              {currentReceipt?.gotra ? (
                <View style={styles.receiptRow}>
                  <Text variant="caption" style={styles.receiptLabel}>Sacred Gotra:</Text>
                  <Text variant="body2" style={styles.receiptValueBold}>{currentReceipt.gotra}</Text>
                </View>
              ) : null}

              {currentReceipt?.panNumber ? (
                <View style={styles.receiptRow}>
                  <Text variant="caption" style={styles.receiptLabel}>PAN (80G Tax Exemption):</Text>
                  <Text variant="body2" style={[styles.receiptValueBold, { color: '#652D27' }]}>
                    {currentReceipt.panNumber}
                  </Text>
                </View>
              ) : null}

              <View style={styles.receiptDivider} />

              <View style={styles.receiptRow}>
                <Text variant="caption" style={styles.receiptLabel}>Cause / Scheme:</Text>
                <Text variant="body2" style={[styles.receiptValueBold, { flex: 1, textAlign: 'right' }]}>
                  {currentReceipt?.donationCategory}
                </Text>
              </View>

              <View style={styles.receiptRow}>
                <Text variant="caption" style={styles.receiptLabel}>Payment Mode:</Text>
                <Text variant="body2" style={styles.receiptValue}>
                  {currentReceipt?.paymentMethod || 'Online Gateway (Verified)'}
                </Text>
              </View>

              <View style={styles.receiptRow}>
                <Text variant="caption" style={styles.receiptLabel}>Date & Time:</Text>
                <Text variant="body2" style={styles.receiptValue}>
                  {currentReceipt?.date
                    ? new Date(currentReceipt.date).toLocaleString('en-IN')
                    : new Date().toLocaleString('en-IN')}
                </Text>
              </View>

              <View style={styles.totalBox}>
                <Text variant="body2" style={{ fontWeight: 'bold', color: '#652D27' }}>
                  TOTAL RECEIVED:
                </Text>
                <Text variant="h2" style={styles.totalAmountText}>
                  ₹{Number(currentReceipt?.amount || 0).toLocaleString('en-IN')}
                </Text>
              </View>

              <Text variant="caption" style={styles.receiptNoticeSuccess}>
                ✓ Digital receipt dispatched via WhatsApp to {currentReceipt?.donorPhone}
              </Text>
              <Text variant="caption" style={styles.receiptNoticeTax}>
                Eligible for Tax Deduction under Section 80G of Income Tax Act, 1961.
              </Text>
            </ScrollView>

            {/* Modal Actions */}
            <View style={styles.receiptActionsRow}>
              <TouchableOpacity
                onPress={() => setReceiptModalVisible(false)}
                style={styles.closeBtn}
              >
                <Text variant="body2" style={styles.closeBtnText}>Close</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={shareReceipt}
                style={styles.shareBtn}
              >
                <MaterialCommunityIcons
                  name="share-variant"
                  size={ms(18)}
                  color="#FAF7EF"
                  style={{ marginRight: ms(6) }}
                />
                <Text variant="body2" style={styles.shareBtnText}>Share Receipt</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const makeStyles = (_theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#FAF7EF',
    },
    tabContainer: {
      flexDirection: 'row',
      paddingHorizontal: ms(16),
      paddingVertical: vs(10),
      backgroundColor: '#FFFFFF',
      borderBottomWidth: 1,
      borderBottomColor: '#EDE2CF',
      gap: ms(10),
    },
    tabButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: vs(10),
      borderRadius: ms(10),
      backgroundColor: '#FAF7EF',
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    tabButtonActive: {
      backgroundColor: '#652D27',
      borderColor: '#652D27',
    },
    tabButtonText: {
      fontWeight: '600',
      marginLeft: ms(6),
      color: '#49332C',
    },
    tabButtonTextActive: {
      color: '#FAF7EF',
      fontWeight: 'bold',
    },
    scrollContent: {
      padding: ms(16),
      paddingBottom: vs(40),
    },
    heroBoxDirect: {
      alignItems: 'center',
      marginBottom: vs(18),
    },
    templeEmblemCircle: {
      width: ms(56),
      height: ms(56),
      borderRadius: ms(28),
      backgroundColor: '#FFFFFF',
      borderWidth: 1.5,
      borderColor: '#C69A45',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: vs(8),
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
    },
    templeTitleDirect: {
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#652D27',
    },
    templeSubDirect: {
      marginTop: vs(4),
      color: '#49332C',
      textAlign: 'center',
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: vs(2),
    },
    sectionTitle: {
      fontWeight: 'bold',
      color: '#652D27',
      marginLeft: ms(6),
    },
    sectionSubtitle: {
      color: '#49332C',
      opacity: 0.8,
      marginBottom: vs(10),
      marginLeft: ms(24),
    },
    emptyCategoriesBox: {
      backgroundColor: '#FFFFFF',
      padding: ms(14),
      borderRadius: ms(12),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      marginBottom: vs(14),
    },
    categoryGrid: {
      gap: vs(8),
      marginBottom: vs(12),
    },
    categoryCard: {
      backgroundColor: '#FFFFFF',
      padding: ms(14),
      borderRadius: ms(12),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 3,
      elevation: 1,
    },
    categoryCardActive: {
      borderColor: '#652D27',
      backgroundColor: '#FFFDF9',
      borderWidth: 2,
    },
    categoryHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    categoryName: {
      fontWeight: '600',
      color: '#49332C',
    },
    categoryCategory: {
      color: '#C69A45',
      marginTop: vs(2),
      fontWeight: '600',
    },
    categoryFooterRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: vs(8),
      paddingTop: vs(6),
      borderTopWidth: 1,
      borderTopColor: '#FAF7EF',
    },
    taxExemptChip: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#E8F5E9',
      paddingHorizontal: ms(6),
      paddingVertical: vs(2),
      borderRadius: ms(6),
    },
    taxExemptText: {
      color: '#2E7D32',
      fontWeight: 'bold',
      fontSize: ms(10),
      marginLeft: ms(4),
    },
    minAmountText: {
      color: '#652D27',
      fontWeight: 'bold',
      fontSize: ms(11),
    },
    presetGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: ms(8),
      marginBottom: vs(12),
    },
    presetItem: {
      paddingHorizontal: ms(14),
      paddingVertical: vs(8),
      borderRadius: ms(8),
      backgroundColor: '#FFFFFF',
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    presetItemActive: {
      backgroundColor: '#652D27',
      borderColor: '#652D27',
    },
    presetText: {
      fontWeight: 'bold',
      color: '#652D27',
    },
    presetTextActive: {
      color: '#FAF7EF',
    },
    customAmountBox: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(12),
      padding: ms(12),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      marginBottom: vs(12),
    },
    customAmountLabel: {
      color: '#49332C',
      fontWeight: '600',
      marginBottom: vs(4),
    },
    customInput: {
      backgroundColor: '#FAF7EF',
    },
    formCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(14),
      padding: ms(14),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      marginBottom: vs(14),
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 3,
      elevation: 1,
    },
    formInput: {
      backgroundColor: '#FAF7EF',
      marginBottom: vs(10),
    },
    onlineOnlyBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#E8F5E9',
      padding: ms(10),
      borderRadius: ms(10),
      borderWidth: 1,
      borderColor: '#A5D6A7',
      marginBottom: vs(16),
    },
    payButton: {
      backgroundColor: '#652D27',
      paddingVertical: vs(14),
      borderRadius: ms(12),
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      elevation: 3,
    },
    payButtonText: {
      color: '#FAF7EF',
      fontWeight: 'bold',
    },
    emptyWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: vs(40),
    },
    historyCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(14),
      padding: ms(14),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 4,
      elevation: 2,
    },
    historyHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
    },
    historyReceiptNo: {
      color: '#C69A45',
      fontWeight: 'bold',
      fontFamily: 'monospace',
    },
    historyCategory: {
      color: '#652D27',
      fontWeight: 'bold',
      marginTop: vs(2),
    },
    historyDonor: {
      color: '#49332C',
      marginTop: vs(2),
    },
    historyAmount: {
      color: '#652D27',
      fontWeight: 'bold',
      fontFamily: 'monospace',
    },
    verifiedPaidBadge: {
      backgroundColor: '#E8F5E9',
      paddingHorizontal: ms(6),
      paddingVertical: vs(2),
      borderRadius: ms(6),
      marginTop: vs(4),
    },
    verifiedPaidText: {
      color: '#2E7D32',
      fontWeight: 'bold',
      fontSize: ms(9),
    },
    historyFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: vs(10),
      paddingTop: vs(8),
      borderTopWidth: 1,
      borderTopColor: '#EDE2CF',
    },
    viewReceiptBadge: {
      backgroundColor: '#FAF7EF',
      paddingHorizontal: ms(8),
      paddingVertical: vs(3),
      borderRadius: ms(6),
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    viewReceiptText: {
      color: '#652D27',
      fontWeight: 'bold',
      fontSize: ms(10),
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(43, 24, 21, 0.75)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: ms(16),
    },
    modalContent: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(20),
      padding: ms(20),
      width: '100%',
      maxWidth: ms(400),
      borderWidth: 2,
      borderColor: '#C69A45',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 5,
    },
    receiptHeaderDirect: {
      alignItems: 'center',
      paddingBottom: vs(12),
      borderBottomWidth: 1,
      borderBottomColor: '#EDE2CF',
      marginBottom: vs(12),
    },
    shlokaText: {
      letterSpacing: 2,
      fontWeight: 'bold',
      color: '#C69A45',
    },
    receiptTempleTitle: {
      fontWeight: 'bold',
      marginTop: vs(4),
      textAlign: 'center',
      color: '#652D27',
    },
    receiptSubTitle: {
      color: '#49332C',
      marginTop: vs(2),
    },
    receiptNoTag: {
      backgroundColor: '#FAF7EF',
      paddingHorizontal: ms(10),
      paddingVertical: vs(3),
      borderRadius: ms(6),
      marginTop: vs(6),
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    receiptNoText: {
      color: '#652D27',
      fontWeight: 'bold',
      fontFamily: 'monospace',
    },
    receiptRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: vs(4),
    },
    receiptLabel: {
      color: '#49332C',
    },
    receiptValue: {
      color: '#49332C',
    },
    receiptValueBold: {
      color: '#49332C',
      fontWeight: 'bold',
    },
    receiptDivider: {
      height: 1,
      backgroundColor: '#EDE2CF',
      marginVertical: vs(6),
    },
    totalBox: {
      backgroundColor: '#FAF7EF',
      padding: ms(10),
      borderRadius: ms(10),
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: vs(8),
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    totalAmountText: {
      color: '#652D27',
      fontWeight: 'bold',
      fontFamily: 'monospace',
    },
    receiptNoticeSuccess: {
      marginTop: vs(8),
      fontWeight: 'bold',
      color: '#10B981',
      textAlign: 'center',
    },
    receiptNoticeTax: {
      marginTop: vs(4),
      fontSize: ms(10),
      color: '#49332C',
      textAlign: 'center',
    },
    receiptActionsRow: {
      flexDirection: 'row',
      gap: ms(10),
      marginTop: vs(16),
    },
    closeBtn: {
      flex: 1,
      paddingVertical: vs(10),
      borderRadius: ms(10),
      backgroundColor: '#FAF7EF',
      borderWidth: 1,
      borderColor: '#EDE2CF',
      alignItems: 'center',
    },
    closeBtnText: {
      color: '#49332C',
      fontWeight: 'bold',
    },
    shareBtn: {
      flex: 1,
      flexDirection: 'row',
      paddingVertical: vs(10),
      borderRadius: ms(10),
      backgroundColor: '#652D27',
      alignItems: 'center',
      justifyContent: 'center',
    },
    shareBtnText: {
      color: '#FAF7EF',
      fontWeight: 'bold',
    },
  });
