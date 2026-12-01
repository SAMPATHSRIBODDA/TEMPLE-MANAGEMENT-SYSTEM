import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { EmptyState } from '../../components/EmptyState';
import { ms, vs } from '../../utils/responsive';
import { StandardHeader } from '../../components/StandardHeader';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { apiFetch } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { useBranding } from '../../branding/brandingContext';

const { width } = Dimensions.get('window');

type Props = NativeStackScreenProps<RootStackParamList, 'PoojaBooking'>;

interface ScheduleItem {
  dayNumber: number;
  date?: string;
  ritualName: string;
  startTime: string;
  endTime: string;
  description?: string;
}

interface PrasadamSubscription {
  included: boolean;
  frequency: string;
  items: string[];
  distributionTime?: string;
  homeDeliveryAvailable?: boolean;
}

interface Pooja {
  _id: string;
  name: string;
  deityName?: string;
  category: string;
  duration: string;
  durationDays?: number;
  price: number;
  description?: string;
  timing?: string;
  startTime?: string;
  endTime?: string;
  startDate?: string;
  endDate?: string;
  scheduleBreakdown?: ScheduleItem[];
  prasadamSubscription?: PrasadamSubscription;
  images?: string[];
  maxBookingsPerDay?: number;
  maxAllowedPersons?: number;
  requiresDevoteeGotra?: boolean;
  requiresDevoteeNakshatra?: boolean;
  requiresDevoteeRashi?: boolean;
  requiresFamilyMembers?: boolean;
  status: string;
}

const CATEGORY_TABS = ['All', 'Daily', 'Weekly', 'Monthly', 'Festival', 'Subscription'];

export const PoojaBookingScreen: React.FC<Props> = ({ navigation }) => {
  const { accessToken } = useAuth();
  const { branding } = useBranding();

  const [poojas, setPoojas] = useState<Pooja[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Selected Pooja for Booking
  const [selectedPooja, setSelectedPooja] = useState<Pooja | null>(null);

  // Modal Detail View
  const [detailPooja, setDetailPooja] = useState<Pooja | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const fetchPoojas = useCallback(async () => {
    try {
      setLoading(true);
      const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';
      const endpoint = `/pujas?limit=100${tId ? `&templeId=${encodeURIComponent(tId)}` : ''}`;
      const res = await apiFetch(endpoint, {}, accessToken);
      if (res.success && Array.isArray(res.data)) {
        const activeList = res.data.filter((p: Pooja) => p.status !== 'inactive');
        setPoojas(activeList);
        if (activeList.length > 0 && !selectedPooja) {
          setSelectedPooja(activeList[0]);
        }
      }
    } catch (e) {
      console.error('Failed to load poojas:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken, selectedPooja, branding?.id]);

  useEffect(() => {
    fetchPoojas();
  }, [fetchPoojas]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPoojas();
  };

  const filteredPoojas = poojas.filter((p) => {
    if (selectedCategory === 'All') return true;
    if (selectedCategory === 'Daily') return p.category === 'Daily' || p.duration === 'Single Day';
    if (selectedCategory === 'Weekly') return p.category === 'Weekly' || p.duration?.includes('Weekly');
    if (selectedCategory === 'Monthly') return p.category === 'Monthly' || p.duration?.includes('Monthly');
    if (selectedCategory === 'Festival') return p.category === 'Festival';
    if (selectedCategory === 'Subscription') return p.category === 'Subscription' || p.duration?.includes('Saswatha');
    return true;
  });

  const handleOpenDetails = (pooja: Pooja) => {
    setDetailPooja(pooja);
    setIsDetailModalOpen(true);
  };

  const handleProceed = () => {
    const target = detailPooja || selectedPooja;
    if (!target) return;

    setIsDetailModalOpen(false);

    let displaySlot = target.timing || `${target.startTime || '06:00 AM'} - ${target.endTime || '07:30 AM'}`;
    if (target.duration && target.duration !== 'Single Day') {
      displaySlot = `${target.duration} • ${displaySlot}`;
    }

    navigation.navigate('BookingSummary', {
      title: target.name,
      date: target.startDate ? new Date(target.startDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      slot: displaySlot,
      quantity: 1,
      totalPrice: target.price,
      type: 'Pooja',
      poojaId: target._id,
      isMonthly: target.duration !== 'Single Day',
      startDate: target.startDate,
      endDate: target.endDate,
      maxAllowedPersons: target.maxAllowedPersons || 4,
      requiresDevoteeGotra: target.requiresDevoteeGotra !== false,
      requiresDevoteeNakshatra: target.requiresDevoteeNakshatra !== false,
      requiresDevoteeRashi: !!target.requiresDevoteeRashi,
      requiresFamilyMembers: target.requiresFamilyMembers !== false,
    });
  };

  return (
    <View style={styles.safeContainer}>
      <StandardHeader
        title="Sacred Poojas & Sevas"
        subtitle={branding?.name || 'TIRTHA Vedic Sanctuary'}
        onBack={() => navigation.goBack()}
        rightIcon="refresh"
        onRightPress={fetchPoojas}
      />

      {/* Category Pills Strip */}
      <View style={styles.categoryBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryContent}>
          {CATEGORY_TABS.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[styles.categoryChip, isSelected && styles.categoryChipSelected]}
              >
                <Text
                  variant="caption"
                  style={[styles.categoryText, isSelected && styles.categoryTextSelected]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Poojas List */}
      <ScrollView
        contentContainerStyle={styles.scrollList}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#652D27" />}
      >
        {loading ? (
          <View style={styles.centerBox}>
            <MaterialCommunityIcons name="candle" size={ms(36)} color="#C69A45" />
            <Text variant="body1" color="#652D27" style={{ marginTop: vs(8), fontWeight: '600' }}>
              Loading Sacred Seva Schedules...
            </Text>
          </View>
        ) : filteredPoojas.length === 0 ? (
          <EmptyState
            icon="hands-pray"
            title="No Sevas in This Category"
            subtitle="Please select another category or refresh."
            actionLabel="View All Sevas"
            onAction={() => setSelectedCategory('All')}
          />
        ) : (
          filteredPoojas.map((pooja) => {
            const isSelected = selectedPooja?._id === pooja._id;
            const heroImage = pooja.images && pooja.images.length > 0 ? pooja.images[0] : null;

            return (
              <TouchableOpacity
                key={pooja._id}
                activeOpacity={0.9}
                onPress={() => {
                  setSelectedPooja(pooja);
                  handleOpenDetails(pooja);
                }}
                style={[styles.poojaCard, isSelected && styles.poojaCardSelected]}
              >
                {/* Hero Photo / Cloudinary Banner */}
                <View style={styles.cardImageContainer}>
                  {heroImage ? (
                    <Image source={{ uri: heroImage }} style={styles.cardHeroImage} resizeMode="cover" />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <MaterialCommunityIcons name="temple-hindu" size={ms(40)} color="#C69A45" style={{ opacity: 0.6 }} />
                    </View>
                  )}

                  {/* Gradient Overlay & Duration Badge */}
                  <View style={styles.imageBadgeTopLeft}>
                    <Text variant="caption" style={styles.durationBadgeText}>
                      {pooja.duration || 'Single Day'}
                    </Text>
                  </View>

                  <View style={styles.priceTag}>
                    <Text variant="body2" style={styles.priceTagText}>
                      ₹{pooja.price}
                    </Text>
                  </View>
                </View>

                {/* Card Content */}
                <View style={styles.cardContent}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text variant="h3" style={styles.poojaTitle} numberOfLines={1}>
                      {pooja.name}
                    </Text>
                  </View>

                  {/* Sanctum / Deity Shrine */}
                  <View style={styles.deityRow}>
                    <MaterialCommunityIcons name="temple-hindu" size={ms(14)} color="#C69A45" />
                    <Text variant="caption" style={styles.deityText} numberOfLines={1}>
                      {pooja.deityName || 'Moolavirat Sannidhi'}
                    </Text>
                  </View>

                  {/* Timings */}
                  <View style={styles.timingRow}>
                    <MaterialCommunityIcons name="clock-outline" size={ms(13)} color="#652D27" />
                    <Text variant="caption" style={styles.timingText}>
                      {pooja.timing || `${pooja.startTime || '06:00 AM'} - ${pooja.endTime || '07:30 AM'}`}
                    </Text>
                  </View>

                  {/* Date Range if Multi-Day */}
                  {pooja.startDate && (
                    <View style={styles.dateRow}>
                      <MaterialCommunityIcons name="calendar-range" size={ms(13)} color="#652D27" />
                      <Text variant="caption" style={styles.dateText}>
                        {new Date(pooja.startDate).toLocaleDateString()}
                        {pooja.endDate ? ` — ${new Date(pooja.endDate).toLocaleDateString()}` : ''}
                      </Text>
                    </View>
                  )}

                  {/* Prasadam Inclusion Badge */}
                  {pooja.prasadamSubscription?.included && (
                    <View style={styles.prasadamRow}>
                      <MaterialCommunityIcons name="food-drumstick" size={ms(13)} color="#B25E00" />
                      <Text variant="caption" style={styles.prasadamText} numberOfLines={1}>
                        Prasadam: {pooja.prasadamSubscription.items?.join(', ') || 'Sanctified Prasadam included'}
                      </Text>
                    </View>
                  )}

                  {/* Day-by-Day Tag */}
                  {pooja.scheduleBreakdown && pooja.scheduleBreakdown.length > 0 && (
                    <View style={styles.scheduleTag}>
                      <MaterialCommunityIcons name="format-list-checks" size={ms(13)} color="#2B5B84" />
                      <Text variant="caption" style={styles.scheduleTagText}>
                        {pooja.scheduleBreakdown.length} Days Ritual Schedule Included
                      </Text>
                    </View>
                  )}

                  {/* Actions Strip */}
                  <View style={styles.cardFooter}>
                    <TouchableOpacity
                      style={styles.detailsBtn}
                      onPress={() => {
                        setSelectedPooja(pooja);
                        handleOpenDetails(pooja);
                      }}
                    >
                      <Text variant="caption" style={styles.detailsBtnText}>
                        View Details & Schedule →
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.bookDirectBtn}
                      onPress={() => {
                        setSelectedPooja(pooja);
                        navigation.navigate('BookingSummary', {
                          title: pooja.name,
                          date: pooja.startDate
                            ? new Date(pooja.startDate).toISOString().split('T')[0]
                            : new Date().toISOString().split('T')[0],
                          slot: pooja.timing || 'Morning Seva',
                          quantity: 1,
                          totalPrice: pooja.price,
                          type: 'Pooja',
                          poojaId: pooja._id,
                          isMonthly: pooja.duration !== 'Single Day',
                          startDate: pooja.startDate,
                          endDate: pooja.endDate,
                          maxAllowedPersons: pooja.maxAllowedPersons || 4,
                          requiresDevoteeGotra: pooja.requiresDevoteeGotra !== false,
                          requiresDevoteeNakshatra: pooja.requiresDevoteeNakshatra !== false,
                          requiresDevoteeRashi: !!pooja.requiresDevoteeRashi,
                          requiresFamilyMembers: pooja.requiresFamilyMembers !== false,
                        });
                      }}
                    >
                      <Text variant="caption" style={styles.bookDirectText}>
                        Book Now
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Floating Bottom Bar for Quick Booking */}
      {selectedPooja && (
        <View style={styles.bottomBar}>
          <View style={{ flex: 1 }}>
            <Text variant="caption" color="#49332C" style={{ opacity: 0.8 }}>
              Selected Seva ({selectedPooja.duration || 'Single Day'})
            </Text>
            <Text variant="h3" color="#652D27" numberOfLines={1} style={{ fontWeight: 'bold' }}>
              {selectedPooja.name} • ₹{selectedPooja.price}
            </Text>
          </View>
          <TouchableOpacity style={styles.proceedBtn} onPress={handleProceed}>
            <Text variant="body2" style={styles.proceedBtnText}>
              Proceed to Reserve
            </Text>
            <MaterialCommunityIcons name="chevron-right" size={ms(18)} color="#FAF7EF" />
          </TouchableOpacity>
        </View>
      )}

      {/* DETAILED MODAL: Full Information, Day-by-Day Schedule, & Prasadam */}
      {detailPooja && (
        <Modal
          visible={isDetailModalOpen}
          animationType="slide"
          transparent
          onRequestClose={() => setIsDetailModalOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalContainer}>
              {/* Modal Top Bar */}
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text variant="h3" style={styles.modalTitle} numberOfLines={1}>
                    {detailPooja.name}
                  </Text>
                  <Text variant="caption" style={styles.modalSubtitle}>
                    🏛️ {detailPooja.deityName || 'Sri Venkateswara Swamy Moolavirat Sannidhi'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setIsDetailModalOpen(false)} style={styles.modalCloseBtn}>
                  <MaterialCommunityIcons name="close" size={ms(20)} color="#652D27" />
                </TouchableOpacity>
              </View>

              {/* Modal Scroll Content */}
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalBody}>
                {/* Hero Ceremony Photo */}
                {detailPooja.images && detailPooja.images.length > 0 ? (
                  <Image source={{ uri: detailPooja.images[0] }} style={styles.modalHeroImage} resizeMode="cover" />
                ) : null}

                {/* Key Metrics Strip */}
                <View style={styles.metricsGrid}>
                  <View style={styles.metricBox}>
                    <Text variant="caption" style={styles.metricLabel}>
                      Offering
                    </Text>
                    <Text variant="h3" style={styles.metricValue}>
                      ₹{detailPooja.price}
                    </Text>
                  </View>
                  <View style={styles.metricBox}>
                    <Text variant="caption" style={styles.metricLabel}>
                      Duration
                    </Text>
                    <Text variant="body2" style={styles.metricValueBold}>
                      {detailPooja.duration}
                    </Text>
                  </View>
                  <View style={styles.metricBox}>
                    <Text variant="caption" style={styles.metricLabel}>
                      Timings
                    </Text>
                    <Text variant="caption" style={styles.metricValueBold} numberOfLines={1}>
                      {detailPooja.timing || '06:00 AM'}
                    </Text>
                  </View>
                </View>

                {/* Big Rich Description */}
                <View style={styles.sectionBox}>
                  <Text variant="body2" style={styles.sectionHeading}>
                    Spiritual Significance & Agamic Rituals
                  </Text>
                  <Text variant="body2" style={styles.sectionBody}>
                    {detailPooja.description ||
                      'This auspicious seva is performed with sacred Vedic chants, Panchamrutha Abhishekam, and Sahasra Namarchana to invoke supreme divine blessings, peace, and prosperity for the devotee and family.'}
                  </Text>
                </View>

                {/* Day-by-Day Schedule Breakdown */}
                {detailPooja.scheduleBreakdown && detailPooja.scheduleBreakdown.length > 0 ? (
                  <View style={styles.sectionBox}>
                    <Text variant="body2" style={styles.sectionHeading}>
                      Day-by-Day Ritual Schedule ({detailPooja.scheduleBreakdown.length} Days)
                    </Text>
                    <View style={styles.scheduleList}>
                      {detailPooja.scheduleBreakdown.map((item, idx) => (
                        <View key={idx} style={styles.scheduleCard}>
                          <View style={styles.dayIndicator}>
                            <Text variant="caption" style={styles.dayNumberText}>
                              D{item.dayNumber}
                            </Text>
                          </View>
                          <View style={{ flex: 1, marginLeft: ms(10) }}>
                            <Text variant="body2" style={styles.scheduleRitualName}>
                              {item.ritualName}
                            </Text>
                            <Text variant="caption" style={styles.scheduleRitualTime}>
                              ⏰ {item.startTime} - {item.endTime} {item.date ? `• ${item.date}` : ''}
                            </Text>
                            {item.description ? (
                              <Text variant="caption" style={styles.scheduleRitualDesc}>
                                {item.description}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : null}

                {/* Prasadam Subscription Inclusions */}
                {detailPooja.prasadamSubscription?.included ? (
                  <View style={[styles.sectionBox, { backgroundColor: '#FFF7E6', borderColor: '#E5C07B' }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <MaterialCommunityIcons name="gift-outline" size={ms(18)} color="#B25E00" />
                      <Text variant="body2" style={[styles.sectionHeading, { marginLeft: ms(6), color: '#B25E00' }]}>
                        Sanctified Prasadam Inclusions ({detailPooja.prasadamSubscription.frequency})
                      </Text>
                    </View>
                    <Text variant="caption" style={{ color: '#652D27', marginTop: vs(4) }}>
                      Distribution Window: {detailPooja.prasadamSubscription.distributionTime || 'Post Harathi'}
                    </Text>

                    <View style={styles.prasadamPillsWrap}>
                      {detailPooja.prasadamSubscription.items?.map((item, i) => (
                        <View key={i} style={styles.prasadamTagPill}>
                          <MaterialCommunityIcons name="check" size={ms(12)} color="#B25E00" />
                          <Text variant="caption" style={styles.prasadamTagText}>
                            {item}
                          </Text>
                        </View>
                      ))}
                    </View>

                    {detailPooja.prasadamSubscription.homeDeliveryAvailable && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: vs(8) }}>
                        <MaterialCommunityIcons name="truck-delivery-outline" size={ms(14)} color="#2E7D32" />
                        <Text variant="caption" style={{ color: '#2E7D32', fontWeight: 'bold', marginLeft: ms(4) }}>
                          Postal courier delivery to home address supported
                        </Text>
                      </View>
                    )}
                  </View>
                ) : null}

                {/* Additional Guidelines */}
                <View style={[styles.sectionBox, { marginBottom: vs(20) }]}>
                  <Text variant="caption" style={{ color: '#652D27', fontWeight: 'bold' }}>
                    Guidelines for Devotees:
                  </Text>
                  <Text variant="caption" style={{ color: '#49332C', marginTop: vs(2) }}>
                    • Traditional attire required (Dhoti/Kurta for men, Saree/Chudidar for women).{'\n'}
                    • Report 30 minutes prior to the ritual start time at the sanctum entrance.{'\n'}
                    • Sankalpam names and gotras will be collected during the ritual.
                  </Text>
                </View>
              </ScrollView>

              {/* Modal Footer Action */}
              <View style={styles.modalFooter}>
                <TouchableOpacity style={styles.modalBookBtn} onPress={handleProceed}>
                  <Text variant="body2" style={styles.modalBookBtnText}>
                    Confirm & Proceed to Book (₹{detailPooja.price})
                  </Text>
                  <MaterialCommunityIcons name="arrow-right" size={ms(18)} color="#FAF7EF" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  safeContainer: {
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
  crestBadge: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: '#49332C',
    borderWidth: 1,
    borderColor: '#C69A45',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryBar: {
    backgroundColor: '#FAF7EF',
    borderBottomWidth: 1,
    borderBottomColor: '#EDE2CF',
    paddingVertical: vs(8),
  },
  categoryContent: {
    paddingHorizontal: ms(12),
    gap: ms(6),
  },
  categoryChip: {
    paddingHorizontal: ms(14),
    paddingVertical: vs(6),
    borderRadius: ms(20),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  categoryChipSelected: {
    backgroundColor: '#652D27',
    borderColor: '#652D27',
  },
  categoryText: {
    color: '#49332C',
    fontWeight: '600',
  },
  categoryTextSelected: {
    color: '#FAF7EF',
    fontWeight: 'bold',
  },
  scrollList: {
    padding: ms(14),
    paddingBottom: vs(100),
  },
  centerBox: {
    paddingVertical: vs(80),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    padding: ms(30),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: vs(30),
  },
  poojaCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    marginBottom: vs(14),
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  poojaCardSelected: {
    borderColor: '#C69A45',
    borderWidth: 2,
  },
  cardImageContainer: {
    height: vs(140),
    width: '100%',
    backgroundColor: '#2B1815',
    position: 'relative',
  },
  cardHeroImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3D201C',
  },
  imageBadgeTopLeft: {
    position: 'absolute',
    top: vs(10),
    left: ms(10),
    backgroundColor: 'rgba(73, 51, 44, 0.85)',
    paddingHorizontal: ms(10),
    paddingVertical: vs(3),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#C69A45',
  },
  durationBadgeText: {
    color: '#FAF7EF',
    fontWeight: 'bold',
    fontSize: ms(10),
  },
  priceTag: {
    position: 'absolute',
    top: vs(10),
    right: ms(10),
    backgroundColor: '#652D27',
    paddingHorizontal: ms(12),
    paddingVertical: vs(4),
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: '#C69A45',
  },
  priceTagText: {
    color: '#FAF7EF',
    fontWeight: 'bold',
  },
  cardContent: {
    padding: ms(14),
  },
  poojaTitle: {
    color: '#49332C',
    fontWeight: 'bold',
    fontSize: ms(16),
    flex: 1,
  },
  deityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: vs(4),
  },
  deityText: {
    color: '#C69A45',
    fontWeight: '700',
    marginLeft: ms(4),
  },
  timingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: vs(6),
  },
  timingText: {
    color: '#652D27',
    marginLeft: ms(4),
    fontWeight: '600',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: vs(4),
  },
  dateText: {
    color: '#652D27',
    marginLeft: ms(4),
    fontWeight: '500',
  },
  prasadamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7E6',
    paddingHorizontal: ms(8),
    paddingVertical: vs(4),
    borderRadius: ms(8),
    marginTop: vs(6),
  },
  prasadamText: {
    color: '#B25E00',
    marginLeft: ms(4),
    fontWeight: '600',
  },
  scheduleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EBF3FA',
    paddingHorizontal: ms(8),
    paddingVertical: vs(4),
    borderRadius: ms(8),
    marginTop: vs(6),
  },
  scheduleTagText: {
    color: '#2B5B84',
    marginLeft: ms(4),
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: vs(12),
    paddingTop: vs(10),
    borderTopWidth: 1,
    borderTopColor: '#EDE2CF',
  },
  detailsBtn: {
    paddingVertical: vs(4),
  },
  detailsBtnText: {
    color: '#652D27',
    fontWeight: 'bold',
  },
  bookDirectBtn: {
    backgroundColor: '#652D27',
    paddingHorizontal: ms(16),
    paddingVertical: vs(6),
    borderRadius: ms(10),
  },
  bookDirectText: {
    color: '#FAF7EF',
    fontWeight: 'bold',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EDE2CF',
    paddingHorizontal: ms(16),
    paddingVertical: vs(12),
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  proceedBtn: {
    backgroundColor: '#652D27',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(16),
    paddingVertical: vs(10),
    borderRadius: ms(12),
  },
  proceedBtnText: {
    color: '#FAF7EF',
    fontWeight: 'bold',
    marginRight: ms(4),
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(43, 24, 21, 0.75)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FAF7EF',
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
    maxHeight: '90%',
    minHeight: '60%',
    overflow: 'hidden',
  },
  modalHeader: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(16),
    paddingVertical: vs(14),
    borderBottomWidth: 1,
    borderBottomColor: '#EDE2CF',
  },
  modalTitle: {
    color: '#49332C',
    fontWeight: 'bold',
  },
  modalSubtitle: {
    color: '#C69A45',
    fontWeight: 'bold',
    marginTop: vs(2),
  },
  modalCloseBtn: {
    padding: ms(6),
    backgroundColor: '#FAF7EF',
    borderRadius: ms(20),
  },
  modalBody: {
    padding: ms(16),
  },
  modalHeroImage: {
    width: '100%',
    height: vs(160),
    borderRadius: ms(14),
    marginBottom: vs(14),
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: ms(8),
    marginBottom: vs(14),
  },
  metricBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: ms(10),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    alignItems: 'center',
  },
  metricLabel: {
    color: '#49332C',
    opacity: 0.7,
  },
  metricValue: {
    color: '#652D27',
    fontWeight: 'bold',
    marginTop: vs(2),
  },
  metricValueBold: {
    color: '#49332C',
    fontWeight: 'bold',
    marginTop: vs(2),
  },
  sectionBox: {
    backgroundColor: '#FFFFFF',
    padding: ms(12),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    marginBottom: vs(12),
  },
  sectionHeading: {
    color: '#652D27',
    fontWeight: 'bold',
  },
  sectionBody: {
    color: '#49332C',
    marginTop: vs(6),
    lineHeight: vs(18),
  },
  scheduleList: {
    marginTop: vs(10),
    gap: vs(8),
  },
  scheduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF7EF',
    padding: ms(10),
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  dayIndicator: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    backgroundColor: '#652D27',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumberText: {
    color: '#FAF7EF',
    fontWeight: 'bold',
  },
  scheduleRitualName: {
    color: '#49332C',
    fontWeight: 'bold',
  },
  scheduleRitualTime: {
    color: '#C69A45',
    fontWeight: '600',
    marginTop: vs(2),
  },
  scheduleRitualDesc: {
    color: '#652D27',
    marginTop: vs(2),
  },
  prasadamPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(6),
    marginTop: vs(8),
  },
  prasadamTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5C07B',
    paddingHorizontal: ms(8),
    paddingVertical: vs(4),
    borderRadius: ms(8),
  },
  prasadamTagText: {
    color: '#B25E00',
    fontWeight: '600',
    marginLeft: ms(4),
  },
  modalFooter: {
    backgroundColor: '#FFFFFF',
    padding: ms(16),
    borderTopWidth: 1,
    borderTopColor: '#EDE2CF',
  },
  modalBookBtn: {
    backgroundColor: '#652D27',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: vs(12),
    borderRadius: ms(14),
  },
  modalBookBtnText: {
    color: '#FAF7EF',
    fontWeight: 'bold',
    marginRight: ms(6),
  },
});
