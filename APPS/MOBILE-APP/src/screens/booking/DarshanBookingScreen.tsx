import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme, Button, IconButton } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { EmptyState } from '../../components/EmptyState';
import { ms, vs } from '../../utils/responsive';
import { useBranding } from '../../branding/brandingContext';
import { StandardHeader } from '../../components/StandardHeader';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { API_BASE_URL } from '../../config/api';

type Props = NativeStackScreenProps<RootStackParamList, 'DarshanBooking'>;

interface DarshanSlot {
  id: string;
  label: string;
  time: string;
  type?: string;
}

const generateDates = () => {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push({
      date: d.getDate().toString().padStart(2, '0'),
      day: d.toLocaleString('en-US', { weekday: 'short' }),
      fullDate: d.toISOString().split('T')[0],
    });
  }
  return dates;
};

// Generates fallback hourly slots if temple has no custom timings configured
const generateDynamicSlotsFromHours = (startHour = 6, endHour = 20): DarshanSlot[] => {
  const slots: DarshanSlot[] = [];
  for (let h = startHour; h < endHour; h += 2) {
    const period = h >= 12 ? 'PM' : 'AM';
    const displayH = h > 12 ? h - 12 : h === 0 ? 12 : h;
    const str = `${String(displayH).padStart(2, '0')}:00 ${period}`;
    slots.push({
      id: `slot_${h}`,
      label: str,
      time: str,
    });
  }
  return slots;
};

export const DarshanBookingScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const { branding } = useBranding();

  const [dates] = useState(generateDates());
  const [selectedDate, setSelectedDate] = useState(dates[0].fullDate);
  const [persons, setPersons] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  const [darshanTypes, setDarshanTypes] = useState<any[]>([]);
  const [selectedType, setSelectedType] = useState<any>(null);

  const [slots, setSlots] = useState<DarshanSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>('');

  const loadDarshanData = useCallback(async () => {
    setNetworkError(false);
    try {
      const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';
      const [ticketsRes, templeRes] = await Promise.all([
        fetch(`${API_BASE_URL}/ticket-categories${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`)
          .then((r) => r.json())
          .catch(() => null),
        fetch(`${API_BASE_URL}/temple/core-data${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`)
          .then((r) => r.json())
          .catch(() => null),
      ]);

      if (!ticketsRes && !templeRes) {
        setNetworkError(true);
        return;
      }

      // 1. Process Darshan Ticket Types from DB
      if (ticketsRes?.success && Array.isArray(ticketsRes.data)) {
        const darshanItems = ticketsRes.data.filter((t: any) => t.isActive !== false);
        setDarshanTypes(darshanItems);
        if (darshanItems.length > 0) {
          setSelectedType(darshanItems[0]);
        }
      } else {
        setDarshanTypes([]);
      }

      // 2. Process Dynamic Slots from Temple Core Timings
      let dynamicSlots: DarshanSlot[] = [];
      if (templeRes?.success && templeRes.data?.timings && Array.isArray(templeRes.data.timings)) {
        const activeTimings = templeRes.data.timings.filter((t: any) => t.isActive !== false);
        if (activeTimings.length > 0) {
          dynamicSlots = activeTimings.map((timing: any, idx: number) => ({
            id: timing.id || `timing_${idx}`,
            label: timing.name ? `${timing.name} (${timing.startTime || ''})` : `${timing.startTime || ''} - ${timing.endTime || ''}`,
            time: timing.startTime || timing.name || '08:00 AM',
            type: timing.type,
          }));
        }
      }

      // Fallback if temple hasn't set specific timings yet
      if (dynamicSlots.length === 0) {
        dynamicSlots = generateDynamicSlotsFromHours(6, 21);
      }

      setSlots(dynamicSlots);
      if (dynamicSlots.length > 0) {
        setSelectedSlot(dynamicSlots[0].time);
      }
    } catch {
      setNetworkError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [branding?.id]);

  useEffect(() => {
    setLoading(true);
    loadDarshanData();
  }, [loadDarshanData]);

  const pricePerPerson = selectedType ? Number(selectedType.price) || 0 : 0;
  const darshanTitle = selectedType ? selectedType.name : 'Special Darshan';

  const handleProceed = () => {
    if (!selectedType) return;
    navigation.navigate('BookingSummary', {
      title: darshanTitle,
      date: selectedDate,
      slot: selectedSlot || slots[0]?.time || '08:00 AM',
      quantity: persons,
      totalPrice: persons * pricePerPerson,
      type: 'Ticket',
      categoryId: selectedType._id || selectedType.id,
      sectionName: selectedType.sectionName,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title="Darshan Booking"
        subtitle={branding?.name || 'TIRTHA Sacred Sanctuary'}
        onBack={() => navigation.goBack()}
        rightIcon="refresh"
        onRightPress={() => loadDarshanData()}
      />

      {/* Network Error Banner */}
      {networkError ? (
        <View style={styles.networkErrorCard}>
          <MaterialCommunityIcons name="wifi-off" size={ms(24)} color="#9E2A2B" />
          <View style={{ flex: 1, marginHorizontal: ms(10) }}>
            <Text variant="body2" color="#9E2A2B" style={{ fontWeight: 'bold' }}>
              Connection Error
            </Text>
            <Text variant="caption" color="#49332C">
              Unable to reach temple reservation system.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => {
              setLoading(true);
              loadDarshanData();
            }}
          >
            <Text variant="caption" color="#FFFFFF" style={{ fontWeight: 'bold' }}>
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#652D27" />
          <Text variant="body2" color="#652D27" style={{ marginTop: vs(12) }}>
            Fetching sacred darshan availability...
          </Text>
        </View>
      ) : darshanTypes.length === 0 && !networkError ? (
        <ScrollView
          contentContainerStyle={styles.centerBox}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadDarshanData(); }} />}
        >
          <EmptyState
            icon="calendar-clock"
            title="No Darshan Slots Available"
            subtitle="The temple has not published darshan tickets for this sanctuary yet. Please pull down to refresh."
          />
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadDarshanData(); }} />}
        >
          {/* Darshan Type Selection */}
          <Text variant="h3" style={styles.sectionTitle} color="#652D27">
            1. Select Darshan Type
          </Text>
          <View style={styles.typeGrid}>
            {darshanTypes.map((type: any) => {
              const isSelected = selectedType?._id === type._id || selectedType?.id === type.id;
              return (
                <TouchableOpacity
                  key={type._id || type.id}
                  onPress={() => setSelectedType(type)}
                  activeOpacity={0.85}
                  style={[
                    styles.typeCard,
                    isSelected ? styles.typeCardSelected : styles.typeCardUnselected,
                  ]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text
                      variant="body1"
                      style={{ fontWeight: 'bold' }}
                      color={isSelected ? '#FAF7EF' : '#652D27'}
                    >
                      {type.name}
                    </Text>
                    <View
                      style={[
                        styles.priceTag,
                        isSelected ? { backgroundColor: '#C69A45' } : { backgroundColor: '#FAF0DB' },
                      ]}
                    >
                      <Text
                        variant="caption"
                        style={{ fontWeight: 'bold' }}
                        color={isSelected ? '#FAF7EF' : '#652D27'}
                      >
                        {type.price > 0 ? `₹${type.price}` : 'FREE'}
                      </Text>
                    </View>
                  </View>
                  {type.description ? (
                    <Text
                      variant="caption"
                      color={isSelected ? '#FAF7EF' : '#49332C'}
                      style={{ marginTop: vs(4) }}
                      numberOfLines={2}
                    >
                      {type.description}
                    </Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Date Selection */}
          <Text variant="h3" style={styles.sectionTitle} color="#652D27">
            2. Select Darshan Date
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateStrip}>
            {dates.map((item) => {
              const isSelected = selectedDate === item.fullDate;
              return (
                <TouchableOpacity
                  key={item.fullDate}
                  onPress={() => setSelectedDate(item.fullDate)}
                  activeOpacity={0.8}
                  style={[
                    styles.dateItem,
                    isSelected
                      ? { backgroundColor: '#652D27', borderColor: '#652D27' }
                      : { backgroundColor: '#FFFFFF', borderColor: '#EDE2CF' },
                  ]}
                >
                  <Text variant="caption" color={isSelected ? '#C69A45' : '#49332C'} style={{ fontWeight: '600' }}>
                    {item.day.toUpperCase()}
                  </Text>
                  <Text variant="h2" color={isSelected ? '#FAF7EF' : '#652D27'} style={{ fontWeight: 'bold', marginVertical: vs(2) }}>
                    {item.date}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Dynamic Slots Selection */}
          <Text variant="h3" style={styles.sectionTitle} color="#652D27">
            3. Select Schedule Timing Slot
          </Text>
          <View style={styles.slotGrid}>
            {slots.map((slot) => {
              const isSelected = selectedSlot === slot.time;
              return (
                <TouchableOpacity
                  key={slot.id}
                  onPress={() => setSelectedSlot(slot.time)}
                  activeOpacity={0.8}
                  style={[
                    styles.slotItem,
                    isSelected
                      ? { backgroundColor: '#652D27', borderColor: '#652D27' }
                      : { backgroundColor: '#FFFFFF', borderColor: '#EDE2CF' },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="clock-outline"
                    size={ms(14)}
                    color={isSelected ? '#C69A45' : '#652D27'}
                    style={{ marginBottom: vs(2) }}
                  />
                  <Text
                    variant="caption"
                    align="center"
                    color={isSelected ? '#FAF7EF' : '#49332C'}
                    style={{ fontWeight: isSelected ? 'bold' : '600' }}
                  >
                    {slot.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Persons Counter */}
          <Text variant="h3" style={styles.sectionTitle} color="#652D27">
            4. Number of Devotees
          </Text>
          <View style={styles.counterCard}>
            <View>
              <Text variant="body1" color="#49332C" style={{ fontWeight: '600' }}>
                Devotee Count
              </Text>
              <Text variant="caption" color="#49332C">
                Max 10 persons per booking
              </Text>
            </View>
            <View style={styles.counterRow}>
              <IconButton
                icon="minus"
                size={ms(20)}
                iconColor="#652D27"
                mode="outlined"
                style={{ borderColor: '#EDE2CF', margin: 0 }}
                onPress={() => setPersons(Math.max(1, persons - 1))}
              />
              <Text variant="h2" color="#652D27" style={styles.counterText}>
                {persons}
              </Text>
              <IconButton
                icon="plus"
                size={ms(20)}
                iconColor="#652D27"
                mode="contained"
                containerColor="#FAF0DB"
                style={{ margin: 0 }}
                onPress={() => setPersons(Math.min(10, persons + 1))}
              />
            </View>
          </View>

          {/* Sacred Guidelines Box */}
          <View style={styles.infoBox}>
            <MaterialCommunityIcons name="shield-check-outline" size={ms(22)} color="#C69A45" />
            <View style={{ flex: 1, marginLeft: ms(10) }}>
              <Text variant="caption" color="#652D27" style={{ fontWeight: 'bold' }}>
                Traditional attire requested • Arrive 20 mins prior to slot
              </Text>
            </View>
          </View>
        </ScrollView>
      )}

      {/* Booking Summary Footer */}
      {!loading && (
        <View style={styles.footer}>
          <View>
            <Text variant="caption" color="#49332C">
              Total Sanctuary Offering
            </Text>
            <Text variant="h2" color="#652D27" style={{ fontWeight: 'bold' }}>
              ₹{persons * pricePerPerson}
            </Text>
          </View>
          <Button
            mode="contained"
            buttonColor="#652D27"
            textColor="#FAF7EF"
            disabled={!selectedType || slots.length === 0}
            onPress={handleProceed}
            style={styles.proceedButton}
            contentStyle={{ height: vs(46), paddingHorizontal: ms(20) }}
          >
            Confirm & Proceed
          </Button>
        </View>
      )}
    </View>
  );
};

const makeStyles = (_theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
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
      marginRight: ms(12),
      padding: ms(4),
    },
    refreshIconBtn: {
      padding: ms(6),
    },
    networkErrorCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FDECEA',
      padding: ms(12),
      marginHorizontal: ms(16),
      marginTop: vs(12),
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
    scrollContent: {
      padding: ms(16),
      paddingBottom: vs(32),
    },
    sectionTitle: {
      marginBottom: vs(10),
      marginTop: vs(8),
      fontWeight: 'bold',
    },
    typeGrid: {
      marginBottom: vs(16),
    },
    typeCard: {
      padding: ms(14),
      borderRadius: ms(12),
      borderWidth: 1.5,
      marginBottom: vs(10),
      elevation: 2,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
    },
    typeCardSelected: {
      backgroundColor: '#652D27',
      borderColor: '#652D27',
    },
    typeCardUnselected: {
      backgroundColor: '#FFFFFF',
      borderColor: '#EDE2CF',
    },
    priceTag: {
      paddingHorizontal: ms(8),
      paddingVertical: vs(4),
      borderRadius: ms(6),
    },
    dateStrip: {
      flexDirection: 'row',
      marginBottom: vs(20),
    },
    dateItem: {
      width: ms(64),
      height: vs(74),
      borderRadius: ms(12),
      borderWidth: 1.5,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: ms(10),
      elevation: 1,
    },
    slotGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginBottom: vs(20),
    },
    slotItem: {
      width: '48%',
      paddingVertical: vs(12),
      paddingHorizontal: ms(8),
      borderRadius: ms(10),
      borderWidth: 1.5,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: '2%',
      marginBottom: vs(10),
      elevation: 1,
    },
    counterCard: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: '#FFFFFF',
      padding: ms(14),
      borderRadius: ms(12),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      marginBottom: vs(20),
    },
    counterRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    counterText: {
      fontWeight: 'bold',
      marginHorizontal: ms(16),
    },
    infoBox: {
      flexDirection: 'row',
      backgroundColor: '#FAF0DB',
      padding: ms(12),
      borderRadius: ms(10),
      borderWidth: 1,
      borderColor: '#C69A45',
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: ms(16),
      paddingVertical: vs(12),
      borderTopWidth: 1,
      borderTopColor: '#EDE2CF',
      backgroundColor: '#FFFFFF',
      elevation: 8,
    },
    proceedButton: {
      borderRadius: ms(10),
    },
  });
