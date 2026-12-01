import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { ms, vs } from '../utils/responsive';
import { useBranding } from '../branding/brandingContext';
import { StandardHeader } from '../components/StandardHeader';
import { RootStackParamList } from '../navigation/RootNavigator';
import { API_BASE_URL } from '../config/api';

type Props = NativeStackScreenProps<RootStackParamList, 'TempleInfo'>;

export const TempleInfoScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const { branding } = useBranding();
  const [templeData, setTempleData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTempleInfo = useCallback(async () => {
    try {
      const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';
      const res = await fetch(`${API_BASE_URL}/temple/core-data${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`);
      const data = await res.json();
      if (data.success && data.data) {
        setTempleData(data.data);
      }
    } catch (err) {
      console.error('Error fetching temple info:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [branding?.id]);

  useEffect(() => {
    fetchTempleInfo();
  }, [fetchTempleInfo]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchTempleInfo();
  }, [fetchTempleInfo]);

  const handleOpenLink = (url?: string) => {
    if (url) {
      Linking.openURL(url).catch((e) => console.error('Error opening link:', e));
    }
  };

  const name = templeData?.name || branding?.name || 'TIRTHA Sacred Sanctuary';
  const logoUrl = templeData?.profileImage || branding?.logo;
  const bannerUrl = templeData?.bannerImage || templeData?.profileImage || branding?.homeBanner;
  const description =
    templeData?.description ||
    branding?.description ||
    'Sacred temple dedicated to traditional sanatan worship, daily archanas, and divine seva ceremonies.';

  const phone = templeData?.phone || branding?.contact?.phone || 'Not Available';
  const emergencyPhone = templeData?.emergencyPhone;
  const helpDeskEmail = templeData?.helpDeskEmail || templeData?.email || branding?.contact?.email || 'Not Available';
  const helpDeskHours = templeData?.helpDeskHours || '06:00 AM - 09:00 PM (Daily)';

  // Format full address
  const addr = templeData?.address;
  const addressString = addr
    ? typeof addr === 'string'
      ? addr
      : [addr.street, addr.landmark, addr.city, addr.state, addr.zipCode, addr.country]
          .filter(Boolean)
          .join(', ')
    : branding?.contact?.address || 'Temple Sanctum Premises';

  const mapsUrl = addr?.mapsUrl;

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title="Sanctuary Profile & Details"
        subtitle={name}
        onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MainTabs'))}
      />

      {loading ? (
        <ActivityIndicator style={{ marginTop: 50 }} size="large" color="#652D27" />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#652D27"
              colors={['#652D27']}
            />
          }
        >
          {/* Hero Banner */}
          {bannerUrl && (
            <View style={styles.bannerContainer}>
              <Image source={{ uri: bannerUrl }} style={styles.banner} resizeMode="cover" />
              <View style={styles.bannerOverlay} />
            </View>
          )}

          {/* Temple Title & Info Card */}
          <View style={styles.infoCard}>
            <View style={styles.logoRow}>
              {logoUrl ? (
                <Image source={{ uri: logoUrl }} style={styles.logo} resizeMode="contain" />
              ) : (
                <View style={[styles.logoPlaceholder, { backgroundColor: '#652D27' }]}>
                  <MaterialCommunityIcons name="temple-hindu" size={ms(30)} color="#FAF7EF" />
                </View>
              )}
              <View style={{ flex: 1, marginLeft: ms(16) }}>
                <Text variant="h2" color="#652D27" style={{ fontWeight: 'bold' }}>
                  {name}
                </Text>
                {templeData?.taxId ? (
                  <View style={styles.taxBadge}>
                    <MaterialCommunityIcons name="shield-check" size={ms(12)} color="#C69A45" />
                    <Text variant="caption" color="#652D27" style={{ fontSize: ms(10), fontWeight: 'bold', marginLeft: ms(4) }}>
                      PAN / 80G: {templeData.taxId}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            <Text variant="body2" color="#49332C" style={{ marginTop: vs(14), lineHeight: vs(20) }}>
              {description}
            </Text>
          </View>

          {/* SACRED TIMINGS & BREAK HOURS CARD */}
          <Text variant="h3" color="#652D27" style={styles.sectionTitle}>
            Temple Darshan & Break Schedule
          </Text>

          <View style={styles.timingsCard}>
            {/* Weekdays */}
            <View style={styles.timingItem}>
              <View style={styles.timingIconBox}>
                <MaterialCommunityIcons name="white-balance-sunny" size={ms(18)} color="#C69A45" />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="#49332C" style={{ fontWeight: '600' }}>
                  Weekday Darshan (Mon – Fri)
                </Text>
                <Text variant="body1" color="#652D27" style={{ fontWeight: 'bold', marginTop: vs(2) }}>
                  {templeData?.weekdayDarshan || '06:00 AM - 12:30 PM, 04:00 PM - 09:00 PM'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Weekends */}
            <View style={styles.timingItem}>
              <View style={styles.timingIconBox}>
                <MaterialCommunityIcons name="weather-sunny" size={ms(18)} color="#C69A45" />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="#49332C" style={{ fontWeight: '600' }}>
                  Weekend Darshan (Sat & Sun)
                </Text>
                <Text variant="body1" color="#652D27" style={{ fontWeight: 'bold', marginTop: vs(2) }}>
                  {templeData?.weekendDarshan || '05:30 AM - 01:00 PM, 03:30 PM - 09:30 PM'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Sanctum Break Closure */}
            <View style={[styles.timingItem, styles.breakHighlightBox]}>
              <View style={[styles.timingIconBox, { backgroundColor: '#FDE8E8' }]}>
                <MaterialCommunityIcons name="coffee" size={ms(18)} color="#9E2A2B" />
              </View>
              <View style={{ flex: 1, flexShrink: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                  <Text variant="caption" color="#9E2A2B" style={{ fontWeight: 'bold' }}>
                    Sanctum Break / Closure
                  </Text>
                  <View style={styles.closedBadge}>
                    <Text variant="caption" color="#FFFFFF" style={{ fontSize: ms(9), fontWeight: 'bold' }}>
                      CLOSED
                    </Text>
                  </View>
                </View>
                <Text variant="body1" color="#9E2A2B" style={{ fontWeight: 'bold', marginTop: vs(2) }}>
                  {templeData?.breakTimings || '12:30 PM - 04:00 PM'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Aarti */}
            <View style={styles.timingItem}>
              <View style={[styles.timingIconBox, { backgroundColor: '#FEF3C7' }]}>
                <MaterialCommunityIcons name="fire" size={ms(18)} color="#D97706" />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="#49332C" style={{ fontWeight: '600' }}>
                  Daily Aarti & Mangala Harathi
                </Text>
                <Text variant="body1" color="#652D27" style={{ fontWeight: 'bold', marginTop: vs(2) }}>
                  {templeData?.aartiTimings || 'Morning: 07:00 AM | Evening: 07:30 PM'}
                </Text>
              </View>
            </View>
          </View>

          {/* Full Registered Slots Breakdown */}
          {Array.isArray(templeData?.timings) && templeData.timings.length > 0 && (
            <View style={{ marginBottom: vs(20) }}>
              <Text variant="caption" color="#49332C" style={{ fontWeight: '700', marginBottom: vs(8) }}>
                SCHEDULED SEVA & DARSHAN SLOTS ({templeData.timings.length})
              </Text>
              <View style={styles.slotsCard}>
                {templeData.timings.map((slot: any, idx: number) => (
                  <View key={slot.id || idx} style={styles.slotRow}>
                    <View style={{ flex: 1 }}>
                      <Text variant="body2" color="#49332C" style={{ fontWeight: 'bold' }}>
                        {slot.name}
                      </Text>
                      <Text variant="caption" color="#652D27">
                        {slot.dayType === 'all'
                          ? 'Daily'
                          : slot.dayType === 'weekday'
                          ? 'Weekdays'
                          : slot.dayType === 'weekend'
                          ? 'Weekends'
                          : 'Festivals'}{' '}
                        • {slot.type || 'Darshan'}
                      </Text>
                    </View>
                    <Text variant="caption" color="#652D27" style={{ fontWeight: 'bold', fontFamily: 'monospace' }}>
                      {slot.startTime} – {slot.endTime}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* CONTACT & HELPDESK DETAILS */}
          <Text variant="h3" color="#652D27" style={styles.sectionTitle}>
            Devotee Helpdesk & Location
          </Text>

          <View style={styles.contactCard}>
            {/* Primary Phone */}
            <TouchableOpacity style={styles.contactRow} onPress={() => handleOpenLink(`tel:${phone}`)}>
              <View style={[styles.iconBox, { backgroundColor: '#EDE2CF' }]}>
                <MaterialCommunityIcons name="phone" size={ms(20)} color="#652D27" />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="#49332C">
                  Temple Enquiry Desk
                </Text>
                <Text variant="body1" color="#652D27" style={{ fontWeight: 'bold' }}>
                  {phone}
                </Text>
              </View>
              <MaterialCommunityIcons name="phone-outgoing" size={ms(18)} color="#C69A45" />
            </TouchableOpacity>

            {/* Emergency Phone */}
            {emergencyPhone ? (
              <>
                <View style={styles.divider} />
                <TouchableOpacity style={styles.contactRow} onPress={() => handleOpenLink(`tel:${emergencyPhone}`)}>
                  <View style={[styles.iconBox, { backgroundColor: '#FDE8E8' }]}>
                    <MaterialCommunityIcons name="ambulance" size={ms(20)} color="#9E2A2B" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="caption" color="#9E2A2B" style={{ fontWeight: 'bold' }}>
                      Emergency Helpline
                    </Text>
                    <Text variant="body1" color="#9E2A2B" style={{ fontWeight: 'bold' }}>
                      {emergencyPhone}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="phone-alert" size={ms(18)} color="#9E2A2B" />
                </TouchableOpacity>
              </>
            ) : null}

            <View style={styles.divider} />

            {/* Helpdesk Email */}
            <TouchableOpacity style={styles.contactRow} onPress={() => handleOpenLink(`mailto:${helpDeskEmail}`)}>
              <View style={[styles.iconBox, { backgroundColor: '#FAF0DB' }]}>
                <MaterialCommunityIcons name="email-outline" size={ms(20)} color="#C69A45" />
              </View>
              <View style={{ flex: 1, flexShrink: 1, marginRight: ms(8) }}>
                <Text variant="caption" color="#49332C">
                  Devotee Help Email
                </Text>
                <Text variant="body1" color="#652D27" style={{ fontWeight: 'bold' }} numberOfLines={2}>
                  {helpDeskEmail}
                </Text>
              </View>
              <MaterialCommunityIcons name="email-fast-outline" size={ms(18)} color="#C69A45" />
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* Help Hours */}
            <View style={styles.contactRow}>
              <View style={[styles.iconBox, { backgroundColor: '#EDE2CF' }]}>
                <MaterialCommunityIcons name="clock-outline" size={ms(20)} color="#652D27" />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="#49332C">
                  Helpdesk Operating Hours
                </Text>
                <Text variant="body1" color="#652D27" style={{ fontWeight: 'bold' }}>
                  {helpDeskHours}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Complete Address & Map */}
            <View style={styles.contactRow}>
              <View style={[styles.iconBox, { backgroundColor: '#EDE2CF' }]}>
                <MaterialCommunityIcons name="map-marker" size={ms(20)} color="#652D27" />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="#49332C">
                  Complete Sanctuary Address
                </Text>
                <Text variant="body1" color="#49332C" style={{ fontWeight: 'bold', lineHeight: vs(20) }}>
                  {addressString}
                </Text>
                {addr?.landmark && (
                  <Text variant="caption" color="#C69A45" style={{ fontWeight: '600', marginTop: vs(2) }}>
                    Landmark: {addr.landmark}
                  </Text>
                )}
              </View>
            </View>

            {/* Open Google Maps Button */}
            {mapsUrl ? (
              <TouchableOpacity
                style={styles.mapsButton}
                activeOpacity={0.85}
                onPress={() => handleOpenLink(mapsUrl)}
              >
                <MaterialCommunityIcons name="google-maps" size={ms(20)} color="#FFFFFF" />
                <Text variant="body2" color="#FFFFFF" style={{ fontWeight: 'bold', marginLeft: ms(8) }}>
                  Get Directions in Google Maps
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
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
    content: {
      padding: ms(16),
      paddingBottom: vs(40),
    },
    bannerContainer: {
      width: '100%',
      height: vs(180),
      borderRadius: ms(16),
      overflow: 'hidden',
      marginBottom: vs(16),
      position: 'relative',
    },
    banner: {
      width: '100%',
      height: '100%',
    },
    bannerOverlay: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0,0,0,0.2)',
    },
    infoCard: {
      backgroundColor: '#FFFFFF',
      padding: ms(18),
      borderRadius: ms(16),
      marginBottom: vs(20),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 3,
      elevation: 2,
    },
    logoRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    logo: {
      width: ms(60),
      height: ms(60),
      borderRadius: ms(30),
      backgroundColor: '#FAF7EF',
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    logoPlaceholder: {
      width: ms(60),
      height: ms(60),
      borderRadius: ms(30),
      justifyContent: 'center',
      alignItems: 'center',
    },
    taxBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FAF7EF',
      paddingHorizontal: ms(8),
      paddingVertical: vs(2),
      borderRadius: ms(6),
      alignSelf: 'flex-start',
      marginTop: vs(4),
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    sectionTitle: {
      fontWeight: 'bold',
      marginBottom: vs(10),
    },
    timingsCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(16),
      padding: ms(16),
      marginBottom: vs(20),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
      elevation: 2,
    },
    timingItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: vs(8),
    },
    timingIconBox: {
      width: ms(36),
      height: ms(36),
      borderRadius: ms(10),
      backgroundColor: '#FAF7EF',
      borderWidth: 1,
      borderColor: '#EDE2CF',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: ms(12),
    },
    breakHighlightBox: {
      backgroundColor: '#FEF2F2',
      padding: ms(10),
      borderRadius: ms(12),
      borderWidth: 1,
      borderColor: '#FCA5A5',
      marginVertical: vs(4),
    },
    closedBadge: {
      backgroundColor: '#9E2A2B',
      paddingHorizontal: ms(6),
      paddingVertical: vs(2),
      borderRadius: ms(4),
      marginLeft: ms(8),
    },
    slotsCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(12),
      padding: ms(12),
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    slotRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: vs(8),
      borderBottomWidth: 1,
      borderBottomColor: '#FAF7EF',
    },
    contactCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(16),
      padding: ms(16),
      marginBottom: vs(24),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
      elevation: 2,
    },
    contactRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: vs(8),
    },
    iconBox: {
      width: ms(38),
      height: ms(38),
      borderRadius: ms(19),
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: ms(14),
    },
    divider: {
      height: 1,
      backgroundColor: '#EDE2CF',
      marginVertical: vs(6),
    },
    mapsButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#652D27',
      paddingVertical: vs(12),
      paddingHorizontal: ms(16),
      borderRadius: ms(12),
      marginTop: vs(12),
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 3,
    },
  });
