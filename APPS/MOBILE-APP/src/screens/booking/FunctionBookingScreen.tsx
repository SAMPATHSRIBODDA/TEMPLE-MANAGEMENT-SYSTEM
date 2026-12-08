import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { EmptyState } from '../../components/EmptyState';
import { ms, vs } from '../../utils/responsive';
import { apiFetch } from '../../config/api';
import { StandardHeader } from '../../components/StandardHeader';
import { useAuth } from '../../contexts/AuthContext';
import { payWithRazorpay, PaymentCancelledError } from '../../services/razorpayCheckout';
import { useBranding } from '../../branding/brandingContext';

interface AllowedSlot {
  slotId: string;
  label: string;
  timings: string;
  rateMultiplier: number;
}

interface VenueImage {
  url: string;
  caption?: string;
  isCover?: boolean;
}

interface Venue {
  _id: string;
  name: string;
  description: string;
  venueType: string;
  supportedEvents: string[];
  seatingCapacity: number;
  floatingCapacity: number;
  diningCapacity: number;
  hasAirConditioning: boolean;
  hasKitchenFacility: boolean;
  hasDiningHall: boolean;
  hasPriestRooms: boolean;
  inclusions: string[];
  rulesAndGuidelines: string[];
  totalPricePerDay: number;
  advanceAmountRequired: number;
  cautionDeposit: number;
  cleaningFee: number;
  allowedSlots: AllowedSlot[];
  images: VenueImage[];
  isActive: boolean;
}

export const FunctionBookingScreen = ({ navigation }: any) => {
  const { user, accessToken } = useAuth();
  const { branding } = useBranding();

  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedVenueId, setExpandedVenueId] = useState<string | null>(null);

  // Booking Modal State
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Form Fields
  const [eventType, setEventType] = useState('Marriage');
  const [primaryPersons, setPrimaryPersons] = useState('');
  const [devoteeName, setDevoteeName] = useState(
    user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : ''
  );
  const [devoteePhone, setDevoteePhone] = useState(user?.phone || '');
  const [devoteeEmail, setDevoteeEmail] = useState(user?.email || '');
  const [startDate, setStartDate] = useState(
    new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0]
  );
  const [slot, setSlot] = useState('full_day');
  const [guestCount, setGuestCount] = useState('300');
  const [paymentMode, setPaymentMode] = useState<'Razorpay' | 'Cash'>('Razorpay');

  // Slot Availability
  const [checkingSlot, setCheckingSlot] = useState(false);
  const [slotAvailability, setSlotAvailability] = useState<{
    checked: boolean;
    available: boolean;
    message: string;
  }>({ checked: false, available: true, message: '' });

  const [submitting, setSubmitting] = useState(false);

  // Fetch Venues
  const loadVenues = useCallback(async () => {
    setLoading(true);
    try {
      const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';
      const endpoint = `/function-venues${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res?.success && Array.isArray(res.data)) {
        setVenues(res.data);
        if (res.data.length > 0) {
          setExpandedVenueId(res.data[0]._id);
        }
      }
    } catch (err) {
      console.error('Failed to load function venues:', err);
    } finally {
      setLoading(false);
    }
  }, [branding?.id]);

  useEffect(() => {
    loadVenues();
  }, [loadVenues]);

  // Open Booking Modal for specific Venue
  const handleOpenBookingModal = (venue: Venue) => {
    setSelectedVenue(venue);
    setSlotAvailability({ checked: false, available: true, message: '' });
    setModalVisible(true);
  };

  // Check Availability
  const handleCheckSlotAvailability = async () => {
    if (!selectedVenue) return;
    setCheckingSlot(true);
    try {
      const res = await apiFetch(
        `/function-bookings/check-availability?venueId=${selectedVenue._id}&startDate=${startDate}&slot=${slot}`
      );
      if (res?.success) {
        setSlotAvailability({
          checked: true,
          available: res.available,
          message: res.message,
        });
      }
    } catch (err) {
      Alert.alert('Error', 'Unable to check slot availability. Please try again.');
    } finally {
      setCheckingSlot(false);
    }
  };

  // Submit Booking & Advance Payment
  const handleConfirmBooking = async () => {
    if (!selectedVenue) return;

    if (!devoteeName.trim() || !devoteePhone.trim() || !primaryPersons.trim()) {
      Alert.alert('Required Fields', 'Please fill in Host Name, Mobile Number, and Celebrant / Couple Names.');
      return;
    }

    if (slotAvailability.checked && !slotAvailability.available) {
      Alert.alert('Slot Unavailable', 'Selected slot is already reserved. Please select another date or slot.');
      return;
    }

    setSubmitting(true);
    try {
      // Pay the advance online through Razorpay first; the server confirms it before booking.
      const checkout =
        paymentMode === 'Razorpay'
          ? await payWithRazorpay({
              amount: selectedVenue.advanceAmountRequired,
              purpose: 'function',
              accessToken,
              prefill: { name: devoteeName.trim(), phone: devoteePhone.trim(), email: devoteeEmail.trim() },
            })
          : null;

      const payload = {
        venueId: selectedVenue._id,
        devoteeName: devoteeName.trim(),
        devoteePhone: devoteePhone.trim(),
        devoteeEmail: devoteeEmail.trim(),
        eventType,
        primaryPersons: primaryPersons.trim(),
        guestCount: Number(guestCount) || 100,
        startDate,
        endDate: startDate,
        slot,
        totalDays: 1,
        paymentMode,
        paidAmount: selectedVenue.advanceAmountRequired,
        bookingChannel: 'Mobile App',
        razorpayOrderId: checkout?.razorpayOrderId,
        razorpayPaymentId: checkout?.razorpayPaymentId,
        razorpaySignature: checkout?.razorpaySignature,
      };

      const res = await apiFetch('/function-bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }, accessToken);

      if (res?.success && res.data) {
        setModalVisible(false);
        navigation.navigate('SuccessScreen', {
          title: `${selectedVenue.name} Reservation Confirmed`,
          bookingId: res.data.bookingNumber,
          date: startDate,
          slot: slot === 'full_day' ? 'Full Day (24 Hrs)' : slot === 'morning' ? 'Morning Muhurtham' : 'Evening Reception',
          amount: selectedVenue.advanceAmountRequired,
          type: 'Function Booking',
          isCashPending: paymentMode === 'Cash',
        });
      } else {
        Alert.alert('Booking Error', res?.message || 'Could not complete reservation.');
      }
    } catch (err: any) {
      if (err instanceof PaymentCancelledError) return;
      Alert.alert('Error', err?.message || 'Server connection error.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <StandardHeader
        title="Halls & Mandapams"
        subtitle={branding?.name || 'Pre-book sacred venues'}
        onBack={() => navigation.goBack()}
        rightIcon="calendar-check"
        onRightPress={() => navigation.navigate('MainTabs', { screen: 'Bookings', params: { section: 'functions' } })}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#652D27" />
            <Text style={styles.loadingText}>Fetching available Mandapams & Halls...</Text>
          </View>
        ) : venues.length === 0 ? (
          <EmptyState
            icon="home-city-outline"
            title="No Mandapams Available"
            subtitle="No function venues listed for this sanctuary."
          />
        ) : (
          venues.map((venue) => {
            const isExpanded = expandedVenueId === venue._id;
            const coverImage =
              venue.images?.find((img) => img.isCover)?.url ||
              venue.images?.[0]?.url ||
              'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80';

            return (
              <View key={venue._id} style={styles.venueCard}>
                {/* Hero Image */}
                <View style={styles.imageContainer}>
                  <Image source={{ uri: coverImage }} style={styles.heroImage} />
                  <View style={styles.venueTypeBadge}>
                    <Text style={styles.venueTypeBadgeText}>{venue.venueType}</Text>
                  </View>
                  <View style={styles.capacityOverlay}>
                    <MaterialCommunityIcons name="account-group" size={ms(14)} color="#FFFFFF" />
                    <Text style={styles.capacityText}>
                      Seating: {venue.seatingCapacity} | Dining: {venue.diningCapacity}
                    </Text>
                  </View>
                </View>

                {/* Details */}
                <View style={styles.cardBody}>
                  <Text style={styles.venueName}>{venue.name}</Text>
                  <Text style={styles.venueDescription}>{venue.description}</Text>

                  {/* Feature Badges */}
                  <View style={styles.featureRow}>
                    {venue.hasAirConditioning && (
                      <View style={styles.featurePill}>
                        <MaterialCommunityIcons name="snowflake" size={ms(12)} color="#652D27" />
                        <Text style={styles.featurePillText}>Air Conditioned</Text>
                      </View>
                    )}
                    {venue.hasDiningHall && (
                      <View style={styles.featurePill}>
                        <MaterialCommunityIcons name="silverware-fork-knife" size={ms(12)} color="#652D27" />
                        <Text style={styles.featurePillText}>Attached Dining</Text>
                      </View>
                    )}
                    {venue.hasKitchenFacility && (
                      <View style={styles.featurePill}>
                        <MaterialCommunityIcons name="pot-steam" size={ms(12)} color="#652D27" />
                        <Text style={styles.featurePillText}>Traditional Kitchen</Text>
                      </View>
                    )}
                  </View>

                  {/* Supported Events */}
                  <View style={styles.eventsSection}>
                    <Text style={styles.sectionMiniHeader}>IDEAL FOR CEREMONIES:</Text>
                    <View style={styles.eventTagsWrapper}>
                      {venue.supportedEvents?.map((ev, i) => (
                        <View key={i} style={styles.eventTag}>
                          <Text style={styles.eventTagText}>{ev}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Expand / Collapse Inclusions */}
                  <TouchableOpacity
                    onPress={() => setExpandedVenueId(isExpanded ? null : venue._id)}
                    style={styles.expandHeader}
                  >
                    <Text style={styles.expandHeaderText}>
                      {isExpanded ? 'Hide Specifications & Inclusions' : 'View What Temple Provides & Rules'}
                    </Text>
                    <MaterialCommunityIcons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={ms(18)}
                      color="#652D27"
                    />
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={styles.expandedContent}>
                      <Text style={styles.inclusionsTitle}>What The Temple Provides:</Text>
                      {venue.inclusions?.map((inc, i) => (
                        <View key={i} style={styles.bulletRow}>
                          <MaterialCommunityIcons name="check-circle" size={ms(14)} color="#10B981" />
                          <Text style={styles.bulletText}>{inc}</Text>
                        </View>
                      ))}

                      <Text style={[styles.inclusionsTitle, { marginTop: vs(10) }]}>
                        Place Guidelines & Satvik Rules:
                      </Text>
                      {venue.rulesAndGuidelines?.map((rule, i) => (
                        <View key={i} style={styles.bulletRow}>
                          <MaterialCommunityIcons name="shield-check" size={ms(14)} color="#C69A45" />
                          <Text style={styles.bulletText}>{rule}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Pricing and Book Button */}
                  <View style={styles.pricingCard}>
                    <View>
                      <Text style={styles.priceMiniLabel}>TOTAL RENT / DAY</Text>
                      <Text style={styles.totalPriceText}>
                        ₹{venue.totalPricePerDay.toLocaleString('en-IN')}
                      </Text>
                      <Text style={styles.advanceRequiredText}>
                        Advance: ₹{venue.advanceAmountRequired.toLocaleString('en-IN')}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => handleOpenBookingModal(venue)}
                      style={styles.bookButton}
                    >
                      <Text style={styles.bookButtonText}>Check Dates & Book</Text>
                      <MaterialCommunityIcons name="calendar-clock" size={ms(16)} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* BOOKING MODAL */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalVenueName}>{selectedVenue?.name}</Text>
                <Text style={styles.modalHeaderSubtitle}>Reserve Slot & Pay Advance</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeModalButton}>
                <MaterialCommunityIcons name="close" size={ms(22)} color="#49332C" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalFormContent}>
              {/* Event Type */}
              <Text style={styles.formLabel}>Event Category</Text>
              <View style={styles.pillSelectorRow}>
                {['Marriage', 'Birthday / Ayushya Homam', 'Upanayanam', 'General'].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setEventType(cat)}
                    style={[styles.pillSelector, eventType === cat && styles.pillSelectorActive]}
                  >
                    <Text style={[styles.pillSelectorText, eventType === cat && styles.pillSelectorTextActive]}>
                      {cat.split(' ')[0]}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Celebrant / Couple Names */}
              <Text style={styles.formLabel}>Groom & Bride / Celebrant Name(s) *</Text>
              <TextInput
                style={styles.inputField}
                placeholder="e.g. Ramesh & Sunitha or Master Aarav"
                placeholderTextColor="#A89A8E"
                value={primaryPersons}
                onChangeText={setPrimaryPersons}
              />

              {/* Devotee Info */}
              <View style={styles.twoColumnRow}>
                <View style={{ flex: 1, marginRight: ms(6) }}>
                  <Text style={styles.formLabel}>Host / Devotee Name *</Text>
                  <TextInput
                    style={styles.inputField}
                    placeholder="Full Name"
                    placeholderTextColor="#A89A8E"
                    value={devoteeName}
                    onChangeText={setDevoteeName}
                  />
                </View>
                <View style={{ flex: 1, marginLeft: ms(6) }}>
                  <Text style={styles.formLabel}>Mobile Number *</Text>
                  <TextInput
                    style={styles.inputField}
                    placeholder="+91 9876543210"
                    placeholderTextColor="#A89A8E"
                    keyboardType="phone-pad"
                    value={devoteePhone}
                    onChangeText={setDevoteePhone}
                  />
                </View>
              </View>

              {/* Date & Slot */}
              <Text style={styles.formLabel}>Event Date (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.inputField}
                placeholder="2026-12-25"
                placeholderTextColor="#A89A8E"
                value={startDate}
                onChangeText={(val) => {
                  setStartDate(val);
                  setSlotAvailability({ checked: false, available: true, message: '' });
                }}
              />

              <Text style={styles.formLabel}>Preferred Slot</Text>
              <View style={styles.pillSelectorRow}>
                {[
                  { id: 'full_day', label: 'Full Day' },
                  { id: 'morning', label: 'Morning' },
                  { id: 'evening', label: 'Evening' },
                ].map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => {
                      setSlot(s.id);
                      setSlotAvailability({ checked: false, available: true, message: '' });
                    }}
                    style={[styles.pillSelector, slot === s.id && styles.pillSelectorActive]}
                  >
                    <Text style={[styles.pillSelectorText, slot === s.id && styles.pillSelectorTextActive]}>
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Check Slot Button */}
              <TouchableOpacity
                onPress={handleCheckSlotAvailability}
                disabled={checkingSlot}
                style={styles.checkSlotButton}
              >
                {checkingSlot ? (
                  <ActivityIndicator size="small" color="#652D27" />
                ) : (
                  <>
                    <MaterialCommunityIcons name="clock-check-outline" size={ms(16)} color="#652D27" />
                    <Text style={styles.checkSlotButtonText}>Check Live Slot Availability</Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Availability Notice */}
              {slotAvailability.checked && (
                <View
                  style={[
                    styles.availabilityBadge,
                    slotAvailability.available ? styles.availableBadge : styles.unavailableBadge,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={slotAvailability.available ? 'check-circle' : 'alert-circle'}
                    size={ms(16)}
                    color={slotAvailability.available ? '#059669' : '#DC2626'}
                  />
                  <Text
                    style={[
                      styles.availabilityBadgeText,
                      { color: slotAvailability.available ? '#059669' : '#DC2626' },
                    ]}
                  >
                    {slotAvailability.message}
                  </Text>
                </View>
              )}

              {/* Pricing Summary */}
              {selectedVenue && (
                <View style={styles.modalPricingSummary}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Total Hall Rental:</Text>
                    <Text style={styles.summaryValue}>
                      ₹{selectedVenue.totalPricePerDay.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Advance to Pay Today:</Text>
                    <Text style={[styles.summaryValue, { color: '#059669' }]}>
                      ₹{selectedVenue.advanceAmountRequired.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <View style={[styles.summaryRow, { borderTopWidth: 1, borderTopColor: '#EDE2CF', paddingTop: vs(4), marginTop: vs(4) }]}>
                    <Text style={styles.summaryLabel}>Remaining Balance Due at Check-in:</Text>
                    <Text style={[styles.summaryValue, { color: '#652D27' }]}>
                      ₹{(selectedVenue.totalPricePerDay - selectedVenue.advanceAmountRequired).toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>
              )}

              {/* Payment Mode */}
              <Text style={styles.formLabel}>Payment Method for Advance</Text>
              <View style={styles.pillSelectorRow}>
                <TouchableOpacity
                  onPress={() => setPaymentMode('Razorpay')}
                  style={[styles.pillSelector, paymentMode === 'Razorpay' && styles.pillSelectorActive]}
                >
                  <MaterialCommunityIcons
                    name="credit-card-outline"
                    size={ms(14)}
                    color={paymentMode === 'Razorpay' ? '#FFFFFF' : '#652D27'}
                  />
                  <Text
                    style={[
                      styles.pillSelectorText,
                      paymentMode === 'Razorpay' && styles.pillSelectorTextActive,
                      { marginLeft: ms(4) },
                    ]}
                  >
                    Online UPI / Card
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setPaymentMode('Cash')}
                  style={[styles.pillSelector, paymentMode === 'Cash' && styles.pillSelectorActive]}
                >
                  <MaterialCommunityIcons
                    name="cash-multiple"
                    size={ms(14)}
                    color={paymentMode === 'Cash' ? '#FFFFFF' : '#652D27'}
                  />
                  <Text
                    style={[
                      styles.pillSelectorText,
                      paymentMode === 'Cash' && styles.pillSelectorTextActive,
                      { marginLeft: ms(4) },
                    ]}
                  >
                    Pay at Temple Office
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Confirm Button */}
              <TouchableOpacity
                onPress={handleConfirmBooking}
                disabled={submitting}
                style={styles.confirmBookingButton}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Text style={styles.confirmBookingButtonText}>
                      Pay Advance ₹{selectedVenue?.advanceAmountRequired.toLocaleString('en-IN')} & Confirm
                    </Text>
                    <MaterialCommunityIcons name="arrow-right-circle" size={ms(18)} color="#FFFFFF" />
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(16),
    paddingVertical: vs(12),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EDE2CF',
  },
  backButton: {
    padding: ms(4),
    marginRight: ms(8),
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: ms(16),
    fontWeight: '800',
    color: '#49332C',
  },
  headerSubtitle: {
    fontSize: ms(11),
    color: '#49332C',
    opacity: 0.7,
    marginTop: vs(1),
  },
  myBookingsButton: {
    padding: ms(6),
    backgroundColor: '#FAF7EF',
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  scrollContent: {
    padding: ms(16),
    paddingBottom: vs(40),
  },
  loadingContainer: {
    paddingVertical: vs(60),
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: vs(10),
    fontSize: ms(12),
    color: '#652D27',
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: vs(60),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: ms(16),
    fontWeight: '700',
    color: '#49332C',
    marginTop: vs(12),
  },
  emptySubtitle: {
    fontSize: ms(12),
    color: '#49332C',
    opacity: 0.7,
    textAlign: 'center',
    paddingHorizontal: ms(30),
    marginTop: vs(4),
  },
  venueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    marginBottom: vs(16),
    overflow: 'hidden',
  },
  imageContainer: {
    height: vs(180),
    width: '100%',
    position: 'relative',
    backgroundColor: '#EDE2CF',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  venueTypeBadge: {
    position: 'absolute',
    top: vs(12),
    right: ms(12),
    backgroundColor: 'rgba(101, 45, 39, 0.92)',
    paddingHorizontal: ms(10),
    paddingVertical: vs(4),
    borderRadius: ms(20),
  },
  venueTypeBadgeText: {
    color: '#FFFFFF',
    fontSize: ms(11),
    fontWeight: '800',
  },
  capacityOverlay: {
    position: 'absolute',
    bottom: vs(10),
    left: ms(12),
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: ms(8),
    paddingVertical: vs(3),
    borderRadius: ms(6),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
  },
  capacityText: {
    color: '#FFFFFF',
    fontSize: ms(10),
    fontWeight: '600',
  },
  cardBody: {
    padding: ms(14),
  },
  venueName: {
    fontSize: ms(16),
    fontWeight: '800',
    color: '#49332C',
  },
  venueDescription: {
    fontSize: ms(12),
    color: '#49332C',
    opacity: 0.75,
    marginTop: vs(3),
    lineHeight: ms(17),
  },
  featureRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(6),
    marginTop: vs(10),
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF7EF',
    paddingHorizontal: ms(8),
    paddingVertical: vs(3),
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    gap: ms(4),
  },
  featurePillText: {
    fontSize: ms(10),
    fontWeight: '700',
    color: '#652D27',
  },
  eventsSection: {
    marginTop: vs(10),
  },
  sectionMiniHeader: {
    fontSize: ms(9),
    fontWeight: '800',
    color: '#652D27',
    letterSpacing: 0.5,
  },
  eventTagsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(4),
    marginTop: vs(4),
  },
  eventTag: {
    backgroundColor: '#FAF7EF',
    paddingHorizontal: ms(7),
    paddingVertical: vs(2),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  eventTagText: {
    fontSize: ms(10),
    color: '#49332C',
    fontWeight: '600',
  },
  expandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: vs(8),
    borderTopWidth: 1,
    borderTopColor: '#EDE2CF',
    marginTop: vs(12),
  },
  expandHeaderText: {
    fontSize: ms(11),
    fontWeight: '700',
    color: '#652D27',
  },
  expandedContent: {
    backgroundColor: '#FAF7EF',
    padding: ms(10),
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    marginBottom: vs(10),
  },
  inclusionsTitle: {
    fontSize: ms(10),
    fontWeight: '800',
    color: '#652D27',
    textTransform: 'uppercase',
    marginBottom: vs(4),
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(6),
    marginBottom: vs(3),
  },
  bulletText: {
    fontSize: ms(11),
    color: '#49332C',
    flex: 1,
    lineHeight: ms(15),
  },
  pricingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF7EF',
    padding: ms(12),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    marginTop: vs(8),
  },
  priceMiniLabel: {
    fontSize: ms(9),
    fontWeight: '800',
    color: '#49332C',
    opacity: 0.7,
  },
  totalPriceText: {
    fontSize: ms(16),
    fontWeight: '900',
    color: '#652D27',
  },
  advanceRequiredText: {
    fontSize: ms(11),
    fontWeight: '700',
    color: '#059669',
  },
  bookButton: {
    backgroundColor: '#652D27',
    paddingHorizontal: ms(14),
    paddingVertical: vs(9),
    borderRadius: ms(10),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  bookButtonText: {
    color: '#FFFFFF',
    fontSize: ms(12),
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
    maxHeight: '90%',
    paddingBottom: vs(20),
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: ms(16),
    borderBottomWidth: 1,
    borderBottomColor: '#EDE2CF',
    backgroundColor: '#FAF7EF',
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
  },
  modalVenueName: {
    fontSize: ms(15),
    fontWeight: '800',
    color: '#49332C',
  },
  modalHeaderSubtitle: {
    fontSize: ms(11),
    color: '#652D27',
    fontWeight: '700',
    marginTop: vs(1),
  },
  closeModalButton: {
    padding: ms(4),
  },
  modalFormContent: {
    padding: ms(16),
  },
  formLabel: {
    fontSize: ms(11),
    fontWeight: '800',
    color: '#49332C',
    marginBottom: vs(4),
    marginTop: vs(8),
  },
  pillSelectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(6),
    marginBottom: vs(4),
  },
  pillSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    paddingHorizontal: ms(10),
    paddingVertical: vs(6),
    borderRadius: ms(8),
  },
  pillSelectorActive: {
    backgroundColor: '#652D27',
    borderColor: '#652D27',
  },
  pillSelectorText: {
    fontSize: ms(11),
    fontWeight: '700',
    color: '#652D27',
  },
  pillSelectorTextActive: {
    color: '#FFFFFF',
  },
  inputField: {
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    borderRadius: ms(10),
    paddingHorizontal: ms(12),
    paddingVertical: vs(8),
    fontSize: ms(12),
    color: '#49332C',
  },
  twoColumnRow: {
    flexDirection: 'row',
  },
  checkSlotButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#C69A45',
    paddingVertical: vs(9),
    borderRadius: ms(10),
    marginTop: vs(10),
    gap: ms(6),
  },
  checkSlotButtonText: {
    fontSize: ms(12),
    fontWeight: '800',
    color: '#652D27',
  },
  availabilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ms(10),
    borderRadius: ms(10),
    marginTop: vs(8),
    gap: ms(6),
  },
  availableBadge: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  unavailableBadge: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  availabilityBadgeText: {
    fontSize: ms(11),
    fontWeight: '700',
    flex: 1,
  },
  modalPricingSummary: {
    backgroundColor: '#FAF7EF',
    padding: ms(12),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    marginTop: vs(12),
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: vs(2),
  },
  summaryLabel: {
    fontSize: ms(11),
    color: '#49332C',
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: ms(11),
    fontWeight: '800',
    color: '#49332C',
  },
  confirmBookingButton: {
    backgroundColor: '#652D27',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: vs(12),
    borderRadius: ms(12),
    marginTop: vs(16),
    gap: ms(8),
    shadowColor: '#652D27',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  confirmBookingButtonText: {
    color: '#FFFFFF',
    fontSize: ms(13),
    fontWeight: '800',
  },
});
