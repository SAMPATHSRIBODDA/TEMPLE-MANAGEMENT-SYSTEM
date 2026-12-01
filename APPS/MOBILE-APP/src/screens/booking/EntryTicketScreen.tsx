import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { StandardHeader } from '../../components/StandardHeader';
import { EmptyState } from '../../components/EmptyState';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { API_BASE_URL } from '../../config/api';
import { useBranding } from '../../branding/brandingContext';

type Props = NativeStackScreenProps<RootStackParamList, 'EntryTickets'>;

const generateDates = () => {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push({
      date: d.getDate().toString().padStart(2, '0'),
      day: d.toLocaleString('en-US', { weekday: 'short' }),
      month: d.toLocaleString('en-US', { month: 'short' }),
      fullDate: d.toISOString().split('T')[0],
      isToday: i === 0,
    });
  }
  return dates;
};

export const EntryTicketScreen: React.FC<Props> = ({ navigation }) => {
  const { branding } = useBranding();
  const dates = generateDates();

  const [categories, setCategories] = useState<any[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState(dates[0].fullDate);
  const [devoteeCount, setDevoteeCount] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';
    fetch(`${API_BASE_URL}/ticket-categories${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.data)) {
          const active = data.data.filter((t: any) => t.isActive !== false);
          setCategories(active);
          if (active.length > 0) {
            setSelectedTicket(active[0]);
          }
        } else {
          setCategories([]);
        }
      })
      .catch(() => {
        setCategories([]);
      })
      .finally(() => setLoading(false));
  }, [branding?.id]);

  const currentTicket = selectedTicket || (categories.length > 0 ? categories[0] : null);
  const unitPrice = currentTicket ? currentTicket.price : 0;
  const totalPrice = unitPrice * devoteeCount;

  const handleProceed = () => {
    if (!currentTicket) return;
    navigation.navigate('BookingSummary', {
      title: currentTicket.name,
      date: selectedDate,
      slot: currentTicket.timeSlots?.[0] || 'Open Sanctuary Hours',
      quantity: devoteeCount,
      totalPrice: totalPrice,
      type: 'Ticket',
      categoryId: currentTicket._id,
      sectionName: currentTicket.sectionName || 'General',
    });
  };

  return (
    <View style={styles.container}>
      {/* Standard Unified Sacred Header */}
      <StandardHeader
        title="Sanctuary Entry Passes"
        subtitle={branding?.name || 'TIRTHA Sacred Sanctuary'}
        onBack={() => navigation.goBack()}
        rightIcon="help-circle-outline"
        onRightPress={() => navigation.navigate('DevoteeSupport')}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Step 1: Select Date */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.stepBadge}>
              <Text variant="caption" color="#FFFFFF" style={styles.stepNum}>
                1
              </Text>
            </View>
            <Text variant="body1" color="#652D27" style={styles.sectionTitle}>
              Select Darshan Date
            </Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateScroll}>
            {dates.map((d) => {
              const isSelected = selectedDate === d.fullDate;
              return (
                <TouchableOpacity
                  key={d.fullDate}
                  onPress={() => setSelectedDate(d.fullDate)}
                  style={[styles.dateCard, isSelected && styles.dateCardActive]}
                  activeOpacity={0.8}
                >
                  <Text
                    variant="caption"
                    color={isSelected ? '#FAF7EF' : '#49332C'}
                    style={[styles.dateDay, isSelected && styles.dateDayActive]}
                  >
                    {d.isToday ? 'TODAY' : d.day.toUpperCase()}
                  </Text>
                  <Text
                    variant="h2"
                    color={isSelected ? '#FAF7EF' : '#652D27'}
                    style={[styles.dateNum, isSelected && styles.dateNumActive]}
                  >
                    {d.date}
                  </Text>
                  <Text
                    variant="caption"
                    color={isSelected ? '#FAF0DB' : '#888888'}
                    style={styles.dateMonth}
                  >
                    {d.month}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Step 2: Select Pass Category */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.stepBadge}>
              <Text variant="caption" color="#FFFFFF" style={styles.stepNum}>
                2
              </Text>
            </View>
            <Text variant="body1" color="#652D27" style={styles.sectionTitle}>
              Choose Pass Tier
            </Text>
          </View>

          {loading ? (
            <ActivityIndicator size="small" color="#652D27" style={{ marginVertical: 20 }} />
          ) : categories.length === 0 ? (
            <EmptyState
              icon="ticket-confirmation-outline"
              title="No Passes Available"
              subtitle="No entry passes have been added by temple admin yet."
            />
          ) : (
            categories.map((tier) => {
              const isSelected = currentTicket?._id === tier._id;
              return (
                <TouchableOpacity
                  key={tier._id}
                  onPress={() => setSelectedTicket(tier)}
                  style={[styles.tierCard, isSelected && styles.tierCardActive]}
                  activeOpacity={0.88}
                >
                  <View style={styles.tierRadioBox}>
                    <MaterialCommunityIcons
                      name={isSelected ? 'radiobox-marked' : 'radiobox-blank'}
                      size={22}
                      color={isSelected ? '#652D27' : '#C69A45'}
                    />
                  </View>

                  <View style={styles.tierInfo}>
                    <View style={styles.tierTitleRow}>
                      <Text variant="body1" color="#49332C" style={styles.tierName}>
                        {tier.name}
                      </Text>
                      <View style={[styles.tierPriceBadge, tier.price === 0 && styles.freeBadge]}>
                        <Text
                          variant="caption"
                          color={tier.price === 0 ? '#2E7D32' : '#652D27'}
                          style={styles.tierPriceText}
                        >
                          {tier.price === 0 ? 'FREE' : `₹${tier.price}`}
                        </Text>
                      </View>
                    </View>

                    {tier.sectionName ? (
                      <View style={styles.sectionTag}>
                        <Text variant="caption" color="#C69A45" style={{ fontSize: 10, fontWeight: '700' }}>
                          {tier.sectionName.toUpperCase()}
                        </Text>
                      </View>
                    ) : null}

                    {tier.description ? (
                      <Text variant="caption" color="#666666" style={styles.tierDesc}>
                        {tier.description}
                      </Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Step 3: Number of Devotees Stepper */}
        {categories.length > 0 && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.stepBadge}>
                <Text variant="caption" color="#FFFFFF" style={styles.stepNum}>
                  3
                </Text>
              </View>
              <Text variant="body1" color="#652D27" style={styles.sectionTitle}>
                Number of Devotees
              </Text>
            </View>

            <View style={styles.stepperRow}>
              <View style={{ flex: 1 }}>
                <Text variant="body2" color="#49332C" style={{ fontWeight: '600' }}>
                  Devotee Headcount
                </Text>
                <Text variant="caption" color="#888888">
                  Max 10 per booking
                </Text>
              </View>

              <View style={styles.stepperContainer}>
                <TouchableOpacity
                  style={[styles.stepperBtn, devoteeCount <= 1 && styles.stepperBtnDisabled]}
                  onPress={() => setDevoteeCount(Math.max(1, devoteeCount - 1))}
                  disabled={devoteeCount <= 1}
                >
                  <MaterialCommunityIcons
                    name="minus"
                    size={18}
                    color={devoteeCount <= 1 ? '#CCCCCC' : '#652D27'}
                  />
                </TouchableOpacity>

                <View style={styles.countBox}>
                  <Text variant="h3" color="#652D27" style={styles.countText}>
                    {devoteeCount}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.stepperBtn, devoteeCount >= 10 && styles.stepperBtnDisabled]}
                  onPress={() => setDevoteeCount(Math.min(10, devoteeCount + 1))}
                  disabled={devoteeCount >= 10}
                >
                  <MaterialCommunityIcons
                    name="plus"
                    size={18}
                    color={devoteeCount >= 10 ? '#CCCCCC' : '#652D27'}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      {currentTicket && (
        <View style={styles.bottomBar}>
          <View style={styles.totalInfo}>
            <Text variant="caption" color="#666666">
              Total Payable
            </Text>
            <Text variant="h2" color="#652D27" style={styles.totalAmount}>
              {totalPrice === 0 ? 'FREE' : `₹${totalPrice}`}
            </Text>
            <Text variant="caption" color="#888888" style={{ fontSize: 10 }}>
              {devoteeCount} Devotee{devoteeCount > 1 ? 's' : ''} • {currentTicket?.name || 'Pass'}
            </Text>
          </View>

          <TouchableOpacity style={styles.proceedButton} onPress={handleProceed} activeOpacity={0.88}>
            <Text variant="body1" color="#FAF7EF" style={styles.proceedText}>
              Continue →
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7EF',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 110,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#EDE2CF',
    elevation: 2,
    shadowColor: '#652D27',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#652D27',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  stepNum: {
    fontWeight: 'bold',
    fontSize: 11,
  },
  sectionTitle: {
    fontWeight: '700',
    fontSize: 15,
  },
  dateScroll: {
    gap: 8,
    paddingVertical: 4,
  },
  dateCard: {
    width: 64,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FAF7EF',
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
    alignItems: 'center',
  },
  dateCardActive: {
    backgroundColor: '#652D27',
    borderColor: '#652D27',
  },
  dateDay: {
    fontWeight: '700',
    fontSize: 10,
    marginBottom: 2,
  },
  dateDayActive: {
    color: '#FAF0DB',
  },
  dateNum: {
    fontWeight: 'bold',
    fontSize: 18,
  },
  dateNumActive: {
    color: '#FAF7EF',
  },
  dateMonth: {
    fontSize: 10,
    marginTop: 2,
  },
  tierCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
    backgroundColor: '#FAF7EF',
    marginBottom: 10,
  },
  tierCardActive: {
    borderColor: '#652D27',
    backgroundColor: '#FAF0DB',
  },
  tierRadioBox: {
    marginRight: 10,
  },
  tierInfo: {
    flex: 1,
  },
  tierTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  tierName: {
    fontWeight: '700',
    fontSize: 14,
    flex: 1,
    marginRight: 8,
  },
  tierPriceBadge: {
    backgroundColor: '#FAF7EF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C69A45',
  },
  freeBadge: {
    backgroundColor: '#E8F5E9',
    borderColor: '#81C784',
  },
  tierPriceText: {
    fontWeight: 'bold',
    fontSize: 12,
  },
  sectionTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#FAF0DB',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    marginBottom: 4,
  },
  tierDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF7EF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EDE2CF',
    padding: 4,
  },
  stepperBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  stepperBtnDisabled: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E0E0E0',
  },
  countBox: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  guidelinesCard: {
    flexDirection: 'row',
    backgroundColor: '#FAF0DB',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(198, 154, 69, 0.4)',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#EDE2CF',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  totalInfo: {
    flex: 1,
  },
  totalAmount: {
    fontWeight: 'bold',
    fontSize: 20,
    marginTop: 1,
  },
  proceedButton: {
    backgroundColor: '#652D27',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
    elevation: 2,
  },
  proceedText: {
    fontWeight: '700',
    fontSize: 14,
  },
});
