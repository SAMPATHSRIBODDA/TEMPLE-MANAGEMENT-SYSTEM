import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, Avatar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { Skeleton } from '../components/Skeleton';
import { useBranding } from '../branding/brandingContext';
import { ms, vs } from '../utils/responsive';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/RootNavigator';
import { useTranslation } from 'react-i18next';
import { API_BASE_URL, apiFetch } from '../config/api';
import { useAuth } from '../contexts/AuthContext';
import { getOptimizedImageUrl } from '../utils/imageOptimizer';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const HomeScreen = () => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const { branding, clearTemple } = useBranding();
  const { user, accessToken } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [networkError, setNetworkError] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const [templeData, setTempleData] = useState<any>(null);
  const [dynamicSections, setDynamicSections] = useState<string[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [festivalBanners, setFestivalBanners] = useState<any[]>([]);
  const [festivalsList, setFestivalsList] = useState<any[]>([]);
  const festivalScrollRef = useRef<any>(null);
  const festivalIndexRef = useRef(0);
  const [activeFestivalIndex, setActiveFestivalIndex] = useState(0);

  // Top Full-Bleed Multi-Banner Carousel State
  const topBannerScrollRef = useRef<any>(null);
  const topBannerIndexRef = useRef(0);
  const [currentTopBannerIndex, setCurrentTopBannerIndex] = useState(0);

  // Active devotee pass state (Devotee Fast-Access)
  const [activePass, setActivePass] = useState<any | null>(null);

  const today = new Date();
  const dayOfWeek = today.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const dayName = today.toLocaleDateString('en-US', { weekday: 'long' });
  const formattedDate = today.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const todayDarshan = isWeekend
    ? (templeData?.weekendDarshan || '05:30 AM - 01:00 PM, 03:30 PM - 09:30 PM')
    : (templeData?.weekdayDarshan || '06:00 AM - 12:30 PM, 04:00 PM - 09:00 PM');
  const todayBreak = templeData?.breakTimings || '12:30 PM - 04:00 PM (Sanctum Closed)';
  const todayAarti = templeData?.aartiTimings || 'Morning: 07:00 AM | Evening: 07:30 PM';

  const darshanParts = todayDarshan.split(',').map((s: string) => s.trim());
  const morningDarshan = darshanParts[0] || (isWeekend ? '05:30 AM - 01:00 PM' : '06:00 AM - 12:30 PM');
  const eveningDarshan = darshanParts[1] || (isWeekend ? '03:30 PM - 09:30 PM' : '04:00 PM - 09:00 PM');
  const breakClean = todayBreak.replace(/\(Sanctum Closed.*?\)/i, '').trim();

  // Dynamic live sanctum open/break/closed detection
  const getSanctumLiveStatus = () => {
    const curMinutes = today.getHours() * 60 + today.getMinutes();
    if (curMinutes >= 360 && curMinutes < 750) {
      return {
        status: 'OPEN NOW',
        label: 'Sanctum Open for Sarva Darshan',
        sub: 'Next break at 12:30 PM for Naivedyam & Alankaram',
        color: '#2E7D32',
        bg: '#E8F5E9',
        border: '#A5D6A7',
        icon: 'door-open' as const,
      };
    } else if (curMinutes >= 750 && curMinutes < 960) {
      return {
        status: 'SANCTUM BREAK',
        label: 'Sanctum Closed for Alankaram',
        sub: 'Reopens at 04:00 PM for Evening Sarva Darshan',
        color: '#B25E00',
        bg: '#FFF8E1',
        border: '#FFE082',
        icon: 'coffee-outline' as const,
      };
    } else if (curMinutes >= 960 && curMinutes < 1260) {
      return {
        status: 'OPEN NOW',
        label: 'Sanctum Open for Evening Darshan',
        sub: 'Closes at 09:00 PM for Ekantha Seva & Sayana Aarti',
        color: '#2E7D32',
        bg: '#E8F5E9',
        border: '#A5D6A7',
        icon: 'door-open' as const,
      };
    } else {
      return {
        status: 'SANCTUM CLOSED',
        label: 'Sanctum Closed for the Night',
        sub: 'Reopens tomorrow at 06:00 AM for Suprabhatam',
        color: '#652D27',
        bg: '#FAF0DB',
        border: '#E5C07B',
        icon: 'moon-waning-crescent' as const,
      };
    }
  };

  const liveStatus = getSanctumLiveStatus();

  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? 'Good Morning'
      : hour < 17
        ? 'Good Afternoon'
        : 'Good Evening';

  const devoteeGreeting = user?.firstName
    ? `${greeting}, ${user.firstName}`
    : `${greeting}, Devotee`;

  // Auto-scroll festivals left to right smoothly
  useEffect(() => {
    if (!festivalsList || festivalsList.length <= 1) return;
    const interval = setInterval(() => {
      const nextIndex = (festivalIndexRef.current + 1) % festivalsList.length;
      festivalIndexRef.current = nextIndex;
      setActiveFestivalIndex(nextIndex);
      festivalScrollRef.current?.scrollTo({
        x: nextIndex * ms(294),
        animated: true,
      });
    }, 4500);

    return () => clearInterval(interval);
  }, [festivalsList]);

  // Multi-Banner list for the premier top dashboard carousel
  const topBanners = useMemo(() => {
    const list: any[] = [];
    const mainBannerImg = templeData?.bannerImage || branding?.homeBanner;

    // 1. If admin uploaded temple main hero banner, display it first
    if (mainBannerImg) {
      list.push({
        id: 'temple-main-hero',
        imageUrl: getOptimizedImageUrl(mainBannerImg, 1200),
        title: templeData?.name || branding?.name || 'Sri Venkateswara Swamy Temple',
        subtitle: templeData?.address?.street
          ? `${templeData.address.street}${templeData.address.city ? `, ${templeData.address.city}` : ''}`
          : 'Holy Sanctum Sanctorum • Tap for details →',
        targetScreen: 'TempleInfo',
      });
    }

    // 2. Add all dynamic banners uploaded by admin (festivals, celebrations, utsavams)
    if (Array.isArray(festivalBanners) && festivalBanners.length > 0) {
      festivalBanners.forEach((b: any, idx: number) => {
        if (b.imageUrl && b.imageUrl !== mainBannerImg) {
          list.push({
            id: b._id || b.id || `banner-${idx}`,
            imageUrl: getOptimizedImageUrl(b.imageUrl, 1200),
            title: b.title || templeData?.name || 'Sacred Utsavam & Festival',
            subtitle: b.note || b.festivalName || 'Special Agamic Celebrations & Sacred Sevas',
            targetScreen: b.targetScreen || 'Festivals',
          });
        }
      });
    }

    // 3. Fallback if no banners exist yet
    if (list.length === 0) {
      list.push({
        id: 'fallback-banner-hero',
        imageUrl:
          'https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=800',
        title: templeData?.name || branding?.name || 'Sri Venkateswara Swamy Temple',
        subtitle: 'Holy Sanctum Sanctorum • Tap for details →',
        targetScreen: 'TempleInfo',
      });
    }

    return list;
  }, [festivalBanners, templeData, branding]);

  // Auto-scroll premier top banners smoothly across full screen width (no side gaps)
  useEffect(() => {
    if (!topBanners || topBanners.length <= 1) return;
    const interval = setInterval(() => {
      const nextIndex = (topBannerIndexRef.current + 1) % topBanners.length;
      topBannerIndexRef.current = nextIndex;
      setCurrentTopBannerIndex(nextIndex);
      topBannerScrollRef.current?.scrollTo({
        x: nextIndex * SCREEN_WIDTH,
        animated: true,
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [topBanners.length]);

  const fetchAll = useCallback(async () => {
    setNetworkError(false);
    try {
      const headers: Record<string, string> = accessToken
        ? { Authorization: `Bearer ${accessToken}` }
        : {};
      const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';

      const [coreRes, secRes, notifRes, bannerRes, annRes, festRes] = await Promise.all([
        fetch(`${API_BASE_URL}/temple/core-data${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`)
          .then((r) => r.json())
          .catch(() => null),
        fetch(`${API_BASE_URL}/ticket-categories${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`)
          .then((r) => r.json())
          .catch(() => null),
        fetch(`${API_BASE_URL}/system/notifications`, { headers })
          .then((r) => r.json())
          .catch(() => null),
        fetch(`${API_BASE_URL}/banners/public${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`)
          .then((r) => r.json())
          .catch(() => null),
        fetch(`${API_BASE_URL}/announcements/public?audience=Devotees${tId ? `&templeId=${encodeURIComponent(tId)}` : ''}`)
          .then((r) => r.json())
          .catch(() => null),
        fetch(`${API_BASE_URL}/temple/festivals${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`)
          .then((r) => r.json())
          .catch(() => null),
      ]);

      if (!coreRes && !secRes) {
        setNetworkError(true);
      }

      if (coreRes?.success && coreRes.data) setTempleData(coreRes.data);
      if (secRes?.success && Array.isArray(secRes.data)) {
        const sections = Array.from(new Set(secRes.data.map((t: any) => t.sectionName)));
        setDynamicSections(sections as string[]);
      }
      if (bannerRes?.success && Array.isArray(bannerRes.data)) {
        setFestivalBanners(bannerRes.data);
      }
      // Populate actual festival calendar events
      const parsedFestivals = (festRes?.success && Array.isArray(festRes.data) && festRes.data.length > 0)
        ? festRes.data
        : (coreRes?.data?.festivals && Array.isArray(coreRes.data.festivals) ? coreRes.data.festivals : []);
      setFestivalsList(parsedFestivals);

      const combinedNotifs = [
        ...(annRes?.success && Array.isArray(annRes.data) ? annRes.data : []),
        ...(notifRes?.success && Array.isArray(notifRes.data) ? notifRes.data : []),
      ];
      if (combinedNotifs.length > 0) {
        setAnnouncements(combinedNotifs);
      }

      // Check for active devotee pass (Tickets or Poojas)
      if (accessToken) {
        try {
          const [tktRes, pjaRes] = await Promise.all([
            apiFetch('/transactions/tickets', {}, accessToken).catch(() => null),
            apiFetch('/pooja-bookings/my-bookings', {}, accessToken).catch(() => null),
          ]);

          let active: any = null;
          if (tktRes?.success && Array.isArray(tktRes.data) && tktRes.data.length > 0) {
            const upcoming = tktRes.data.find(
              (t: any) => t.status === 'valid' || t.status === 'upcoming' || t.status === 'pending_cash'
            );
            if (upcoming) {
              active = {
                type: upcoming.ticketType || upcoming.categoryName || 'Darshan Pass',
                code: upcoming.ticketNumber || upcoming._id,
                date: upcoming.validForDate ? new Date(upcoming.validForDate).toLocaleDateString() : 'Today',
                slot: upcoming.slotTime || 'General Slot',
                persons: (upcoming.adultCount || 1) + (upcoming.childCount || 0),
                price: upcoming.amount || upcoming.totalPrice || 0,
                isPendingCash: upcoming.status === 'pending_cash' || upcoming.isPendingCash,
              };
            }
          }

          if (!active && pjaRes?.success && Array.isArray(pjaRes.data) && pjaRes.data.length > 0) {
            const activePooja = pjaRes.data.find(
              (p: any) => p.bookingStatus === 'active' || p.bookingStatus === 'pending_cash'
            );
            if (activePooja) {
              active = {
                type: activePooja.poojaName || 'Daily Pooja Pass',
                code: activePooja.uniqueBookingCode || activePooja._id,
                date: `${new Date(activePooja.startDate).toLocaleDateString()}`,
                slot: activePooja.duration || 'Daily Seva',
                persons: 1,
                price: activePooja.amount || 0,
                isPendingCash: activePooja.bookingStatus === 'pending_cash',
              };
            }
          }
          setActivePass(active);
        } catch {
          // ignore pass lookup failure
        }
      }
    } catch {
      setNetworkError(true);
    } finally {
      setLoading(false);
    }
  }, [accessToken, branding?.id]);

  useEffect(() => {
    fetchAll();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, [fetchAll, pulseAnim]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAll().finally(() => setRefreshing(false));
  }, [fetchAll]);

  // Primary Sanctuary Services Tiles
  const PRIMARY_SERVICES = [
    {
      id: 'darshan',
      title: 'Special Darshan',
      desc: 'VIP & Sarva Queues',
      icon: 'temple-hindu',
      badge: 'Fast Track',
      route: 'DarshanBooking' as const,
      color: '#652D27',
      bg: '#FFFDF9',
    },
    {
      id: 'pooja',
      title: 'Sacred Poojas',
      desc: 'Abhishekam & Sevas',
      icon: 'candle',
      badge: 'Daily & Monthly',
      route: 'PoojaBooking' as const,
      color: '#B25E00',
      bg: '#FFFDF9',
    },
    {
      id: 'donate',
      title: 'Hundi & Daanam',
      desc: 'Annadanam & Goshala',
      icon: 'heart-outline',
      badge: '80G Tax Exemption',
      route: 'Donations' as const,
      color: '#2E7D32',
      bg: '#FFFDF9',
    },
    {
      id: 'functions',
      title: 'Kalyana Mandapams',
      desc: 'Marriage & Venues',
      icon: 'home-city',
      badge: 'AC Halls',
      route: 'FunctionBooking' as const,
      color: '#1565C0',
      bg: '#FFFDF9',
    },
    {
      id: 'laddu',
      title: 'Holy Prasadam',
      desc: 'Tirtha Laddu & Vada',
      icon: 'food-variant',
      badge: 'Fresh Counters',
      route: 'LadduOrder' as const,
      color: '#D97706',
      bg: '#FFFDF9',
    },
    {
      id: 'tickets',
      title: 'My E-Passes',
      desc: 'QR Wallet & History',
      icon: 'ticket-confirmation-outline',
      badge: 'Digital Passes',
      route: 'EPassWallet' as const,
      color: '#652D27',
      bg: '#FFFDF9',
    },
  ];

  return (
    <View style={styles.rootContainer}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#652D27" />
        }
      >
        {/* 1. LUXURY SACRED APP HEADER */}
        <SafeAreaView edges={['top']} style={styles.topSafeArea}>
          <View style={styles.topNav}>
            {/* Temple Crest / Logo */}
            <View style={styles.miniLogoBox}>
              {(templeData?.profileImage || templeData?.logo || branding?.logo) ? (
                <Image
                  source={{ uri: getOptimizedImageUrl(templeData?.profileImage || templeData?.logo || branding?.logo, 200) }}
                  style={styles.miniLogoImg}
                  resizeMode="contain"
                />
              ) : (
                <MaterialCommunityIcons name="temple-hindu" size={ms(22)} color="#C69A45" />
              )}
            </View>

            {/* Greeting & Temple Title */}
            <View style={{ flex: 1, marginHorizontal: ms(10) }}>
              <Text variant="caption" style={styles.greetingText}>
                🙏 {devoteeGreeting}
              </Text>
              <TouchableOpacity
                onPress={() => clearTemple()}
                style={{ flexDirection: 'row', alignItems: 'center', marginTop: vs(2) }}
                activeOpacity={0.8}
              >
                <Text variant="body2" style={styles.templeHeaderTitle} numberOfLines={1}>
                  {templeData?.name || branding?.name || 'Sri Venkateswara Swamy Temple'}
                </Text>
                <View style={styles.switchBadge}>
                  <MaterialCommunityIcons name="swap-horizontal" size={ms(12)} color="#FAF7EF" />
                  <Text variant="caption" style={styles.switchText}>
                    Switch
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* Action Buttons: Bell Notification & Profile */}
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => navigation.navigate('Notifications')}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Notifications"
              >
                <MaterialCommunityIcons name="bell-outline" size={ms(20)} color="#FAF7EF" />
                {announcements.length > 0 && (
                  <View style={styles.notifBadge}>
                    <Text variant="caption" style={styles.notifBadgeText}>
                      {announcements.length}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.profileBtn}
                onPress={() => navigation.navigate('MainTabs', { screen: 'Profile' } as never)}
                activeOpacity={0.8}
              >
                <Avatar.Icon
                  size={ms(32)}
                  icon="account"
                  style={styles.profileAvatar}
                  color="#652D27"
                />
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>

        {/* 2. ACTIVE DEVOTEE PASS QUICK ACCESS BAR (IF BOOKING EXISTS) */}
        {activePass && (
          <TouchableOpacity
            style={[
              styles.activePassQuickCard,
              activePass.isPendingCash ? styles.activePassAmber : styles.activePassGreen,
            ]}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Bookings' } as never)}
            activeOpacity={0.9}
          >
            <View style={styles.activePassIconBox}>
              <MaterialCommunityIcons
                name={activePass.isPendingCash ? 'cash-clock' : 'qrcode-scan'}
                size={ms(22)}
                color={activePass.isPendingCash ? '#B25E00' : '#2E7D32'}
              />
            </View>
            <View style={{ flex: 1, marginHorizontal: ms(8) }}>
              <Text
                variant="body2"
                style={{
                  fontWeight: 'bold',
                  color: activePass.isPendingCash ? '#B25E00' : '#2E7D32',
                }}
                numberOfLines={1}
              >
                {activePass.isPendingCash ? 'Cash Voucher Pending' : 'Your Digital Pass is Ready'}
              </Text>
              <Text variant="caption" style={{ color: '#49332C', marginTop: vs(1) }} numberOfLines={1}>
                {activePass.type} • {activePass.date} ({activePass.slot})
              </Text>
            </View>
            <View
              style={[
                styles.openPassBtn,
                activePass.isPendingCash ? { backgroundColor: '#B25E00' } : { backgroundColor: '#2E7D32' },
              ]}
            >
              <Text variant="caption" style={styles.openPassBtnText}>
                {activePass.isPendingCash ? 'Voucher →' : 'View Pass →'}
              </Text>
            </View>
          </TouchableOpacity>
        )}

        {/* NETWORK OFFLINE ADVISORY */}
        {networkError && (
          <View style={styles.networkErrorCard}>
            <MaterialCommunityIcons name="wifi-off" size={ms(20)} color="#9E2A2B" />
            <View style={{ flex: 1, marginHorizontal: ms(10) }}>
              <Text variant="body2" color="#9E2A2B" style={{ fontWeight: 'bold' }}>
                Offline Mode Active
              </Text>
              <Text variant="caption" color="#49332C">
                Displaying cached sanctuary schedule.
              </Text>
            </View>
            <TouchableOpacity style={styles.retryBtn} onPress={fetchAll}>
              <Text variant="caption" color="#FFFFFF" style={{ fontWeight: 'bold' }}>
                Retry
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* LOADING SKELETON PLACEHOLDERS */}
        {loading ? (
          <View style={{ paddingHorizontal: ms(16), paddingTop: vs(16) }}>
            <Skeleton height={vs(200)} borderRadius={0} style={{ marginBottom: vs(16) }} />
            <Skeleton height={vs(52)} borderRadius={ms(12)} style={{ marginBottom: vs(16) }} />
            <View style={{ flexDirection: 'row', gap: ms(10), marginBottom: vs(16) }}>
              <Skeleton width="48%" height={vs(80)} borderRadius={ms(12)} />
              <Skeleton width="48%" height={vs(80)} borderRadius={ms(12)} />
            </View>
          </View>
        ) : (
          <>
            {/* 4. MAJESTIC MULTI-BANNER AUTO-SCROLLING CAROUSEL (FULL WIDTH, ZERO SIDE GAPS) */}
            <View style={styles.topCarouselContainer}>
              <ScrollView
                ref={topBannerScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                snapToInterval={SCREEN_WIDTH}
                snapToAlignment="center"
                onMomentumScrollEnd={(e) => {
                  const x = e.nativeEvent.contentOffset.x;
                  const index = Math.round(x / SCREEN_WIDTH);
                  topBannerIndexRef.current = index;
                  setCurrentTopBannerIndex(index);
                }}
                style={{ width: SCREEN_WIDTH }}
              >
                {topBanners.map((banner, index) => (
                  <TouchableOpacity
                    key={banner.id || index}
                    activeOpacity={0.92}
                    onPress={() => {
                      if (banner.targetScreen && banner.targetScreen !== 'TempleInfo') {
                        navigation.navigate(banner.targetScreen as any);
                      } else {
                        navigation.navigate('TempleInfo');
                      }
                    }}
                    style={styles.heroFullBleedSlide}
                  >
                    <Image
                      source={{ uri: banner.imageUrl }}
                      style={styles.heroImage}
                      resizeMode="cover"
                    />

                    <View style={styles.heroContent}>
                      {/* Top Row: Live Sanctuary Status */}
                      <View style={{ alignItems: 'flex-end' }}>
                        <View style={styles.liveSanctuaryBadge}>
                          <Animated.View
                            style={[
                              styles.livePulseDot,
                              { backgroundColor: liveStatus.color, opacity: pulseAnim },
                            ]}
                          />
                          <Text variant="caption" style={styles.liveSanctuaryText}>
                            {liveStatus.status === 'OPEN NOW' ? 'SANCTUM OPEN' : liveStatus.status}
                          </Text>
                        </View>
                      </View>

                      {/* Bottom: Clean Title & Location */}
                      <View style={styles.heroBottomTextWrap}>
                        <Text variant="h2" style={styles.heroTitle} numberOfLines={1}>
                          {banner.title}
                        </Text>
                        <View style={styles.heroLocationRow}>
                          <MaterialCommunityIcons name="map-marker-radius" size={ms(13)} color="#C69A45" />
                          <Text variant="caption" style={styles.heroLocationText} numberOfLines={1}>
                            {banner.subtitle}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Dot Indicators */}
              {topBanners.length > 1 && (
                <View style={styles.topCarouselDotsRow}>
                  {topBanners.map((_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.topCarouselDot,
                        currentTopBannerIndex === i && styles.topCarouselDotActive,
                      ]}
                    />
                  ))}
                </View>
              )}
            </View>

            <View style={styles.mainContent}>
              {/* 5. SANCTUM TIMINGS - COMPACT, SLEEK & PROFESSIONAL RIBBON */}
              <TouchableOpacity
                style={styles.compactTimingsRibbon}
                activeOpacity={0.88}
                onPress={() => navigation.navigate('TempleInfo')}
              >
                <View style={styles.timingsClockRing}>
                  <MaterialCommunityIcons name="clock-time-four-outline" size={ms(18)} color="#652D27" />
                </View>

                <View style={{ flex: 1, marginHorizontal: ms(10) }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text variant="caption" style={styles.timingsDayTitle}>
                      Today's Sanctum Hours ({dayName})
                    </Text>
                  </View>
                  <Text variant="body2" style={styles.timingsHoursText} numberOfLines={1}>
                    {morningDarshan} • {eveningDarshan}
                  </Text>
                </View>

                <View style={[styles.compactStatusPill, { backgroundColor: liveStatus.bg, borderColor: liveStatus.border }]}>
                  <Animated.View style={[styles.liveStatusDot, { backgroundColor: liveStatus.color, opacity: pulseAnim }]} />
                  <Text variant="caption" style={{ color: liveStatus.color, fontWeight: 'bold', fontSize: ms(9) }}>
                    {liveStatus.status}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={ms(18)} color="#C69A45" style={{ marginLeft: ms(2) }} />
              </TouchableOpacity>

              {/* 6. SACRED FESTIVALS & UTSAVAMS - LEFT-RIGHT AUTO-SCROLL */}
              <View style={styles.sectionHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons name="star-four-points" size={ms(18)} color="#C69A45" />
                  <Text variant="h3" style={styles.sectionHeadingText}>
                    Sacred Festivals & Utsavams
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => navigation.navigate('Festivals')}
                  style={styles.viewAllBtn}
                  activeOpacity={0.7}
                >
                  <Text variant="caption" style={styles.viewAllText}>
                    View All →
                  </Text>
                </TouchableOpacity>
              </View>

              {festivalsList.length > 0 ? (
                <View style={{ marginBottom: vs(16) }}>
                  <ScrollView
                    ref={festivalScrollRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    pagingEnabled={false}
                    decelerationRate="fast"
                    contentContainerStyle={{ paddingRight: ms(16) }}
                    onScroll={(e) => {
                      const x = e.nativeEvent.contentOffset.x;
                      const index = Math.round(x / ms(294));
                      festivalIndexRef.current = index;
                      setActiveFestivalIndex(index);
                    }}
                    scrollEventThrottle={16}
                  >
                    {festivalsList.map((festival, index) => {
                      const todayStr = new Date().toISOString().split('T')[0];
                      const isToday = festival.date === todayStr || festival.startDate === todayStr;
                      const festivalImg = festival.imageUrl || festival.bannerUrl
                        ? getOptimizedImageUrl(festival.imageUrl || festival.bannerUrl, 600)
                        : 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=600&q=80';

                      return (
                        <TouchableOpacity
                          key={festival._id || festival.id || index}
                          activeOpacity={0.9}
                          onPress={() => navigation.navigate('Festivals')}
                          style={styles.festivalAutoCard}
                        >
                          <View style={{ position: 'relative' }}>
                            <Image source={{ uri: festivalImg }} style={styles.festivalAutoImg} resizeMode="cover" />
                            <View
                              style={[
                                styles.festivalAutoBadge,
                                isToday && { backgroundColor: '#8B0000', borderColor: '#E5C07B' },
                              ]}
                            >
                              <MaterialCommunityIcons
                                name={isToday ? 'fire' : 'calendar-star'}
                                size={ms(11)}
                                color="#FFFFFF"
                              />
                              <Text variant="caption" style={styles.festivalAutoBadgeText}>
                                {isToday ? 'TODAY FESTIVAL' : (festival.type || 'UTSAVAM').toUpperCase()}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.festivalAutoContent}>
                            <Text variant="h3" style={styles.festivalAutoTitle} numberOfLines={1}>
                              {festival.name}
                            </Text>
                            <Text variant="caption" style={styles.festivalAutoNote} numberOfLines={2}>
                              {festival.date || festival.startDate ? `📅 ${festival.date || festival.startDate} • ` : ''}
                              {festival.description || festival.notes || festival.location || 'Special agamic celebrations & pujas'}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  {/* Dot Pagination Indicators */}
                  {festivalsList.length > 1 && (
                    <View style={styles.festivalDotsRow}>
                      {festivalsList.map((_, i) => (
                        <View
                          key={i}
                          style={[
                            styles.festivalDot,
                            activeFestivalIndex === i && styles.festivalDotActive,
                          ]}
                        />
                      ))}
                    </View>
                  )}
                </View>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => navigation.navigate('Festivals')}
                  style={styles.festivalsDefaultBanner}
                >
                  <View style={{ flex: 1 }}>
                    <Text variant="body1" style={{ fontWeight: 'bold', color: '#652D27' }}>
                      Annual Brahmotsavam & Utsavams
                    </Text>
                    <Text variant="caption" style={{ color: '#49332C', marginTop: vs(2) }}>
                      Explore upcoming temple celebrations, special darshan & agamic sevas.
                    </Text>
                  </View>
                  <View style={styles.festivalsArrowCircle}>
                    <MaterialCommunityIcons name="chevron-right" size={ms(20)} color="#FAF7EF" />
                  </View>
                </TouchableOpacity>
              )}

              {/* 7. DIRECT SANCTUARY ANNOUNCEMENTS (STRICTLY FROM DB / ADMIN) */}
              {announcements.length > 0 && (
                <>
                  <View style={styles.sectionHeaderRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <MaterialCommunityIcons name="bullhorn-outline" size={ms(18)} color="#652D27" />
                      <Text variant="h3" style={styles.sectionHeadingText}>
                        Sanctuary Announcements & Advisories
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => navigation.navigate('Announcements')}
                      style={styles.viewAllBtn}
                      activeOpacity={0.7}
                    >
                      <Text variant="caption" style={styles.viewAllText}>
                        View All →
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.announcementsContainer}>
                    {announcements.slice(0, 3).map((item, idx) => (
                      <TouchableOpacity
                        key={item._id || item.id || idx}
                        style={styles.announcementCard}
                        activeOpacity={0.88}
                        onPress={() => navigation.navigate('Announcements')}
                      >
                        <View style={styles.announcementIconCircle}>
                          <MaterialCommunityIcons
                            name={item.priority === 'High' ? 'alert-decagram' : 'bell-ring-outline'}
                            size={ms(18)}
                            color={item.priority === 'High' ? '#9E2A2B' : '#C69A45'}
                          />
                        </View>
                        <View style={{ flex: 1, marginLeft: ms(10) }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Text variant="body2" style={styles.announcementTitle} numberOfLines={1}>
                              {item.title || 'Sanctuary Notice'}
                            </Text>
                            {item.priority === 'High' && (
                              <View style={styles.urgentBadge}>
                                <Text variant="caption" style={styles.urgentBadgeText}>
                                  URGENT
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text variant="caption" style={styles.announcementBody} numberOfLines={2}>
                            {item.message || item.body || item.content}
                          </Text>
                          {item.createdAt && (
                            <Text variant="caption" style={styles.announcementTime}>
                              {new Date(item.createdAt).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}

              {/* 9. SANCTUARY SERVICES & DEVOTIONAL OFFERINGS GRID */}
              <View style={styles.sectionHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons name="hand-heart" size={ms(18)} color="#652D27" />
                  <Text variant="h3" style={styles.sectionHeadingText}>
                    Devotional Services & Bookings
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => navigation.navigate('MainTabs', { screen: 'Services' } as never)}
                  style={styles.viewAllBtn}
                  activeOpacity={0.7}
                >
                  <Text variant="caption" style={styles.viewAllText}>
                    All Services →
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.servicesGrid}>
                {PRIMARY_SERVICES.map((action) => (
                  <TouchableOpacity
                    key={action.id}
                    onPress={() => navigation.navigate(action.route as any)}
                    style={styles.serviceTileCard}
                    activeOpacity={0.88}
                  >
                    <View style={styles.serviceTileHeader}>
                      <View style={styles.serviceIconRing}>
                        <MaterialCommunityIcons name={action.icon as any} size={ms(20)} color={action.color} />
                      </View>
                      <View style={styles.serviceActionArrow}>
                        <MaterialCommunityIcons name="chevron-right" size={ms(16)} color="#C69A45" />
                      </View>
                    </View>

                    <Text variant="body1" style={styles.serviceTileTitle} numberOfLines={1}>
                      {action.title}
                    </Text>
                    <Text variant="caption" style={styles.serviceTileDesc} numberOfLines={1}>
                      {action.desc}
                    </Text>

                    <View style={styles.serviceTileFooter}>
                      <View style={styles.serviceBadgeChip}>
                        <Text variant="caption" style={styles.serviceBadgeText}>
                          {action.badge}
                        </Text>
                      </View>
                      <Text variant="caption" style={styles.reserveText}>
                        Reserve →
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
};

const makeStyles = (_theme: any) =>
  StyleSheet.create({
    rootContainer: {
      flex: 1,
      backgroundColor: '#FAF7EF',
    },
    scrollContainer: {
      paddingBottom: vs(60),
    },
    topSafeArea: {
      backgroundColor: '#652D27',
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(198, 154, 69, 0.35)',
    },
    topNav: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: ms(16),
      paddingVertical: vs(10),
      backgroundColor: '#652D27',
    },
    miniLogoBox: {
      width: ms(38),
      height: ms(38),
      borderRadius: ms(19),
      backgroundColor: '#FAF7EF',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1.5,
      borderColor: '#C69A45',
      elevation: 2,
    },
    greetingText: {
      color: '#FAF0DB',
      fontWeight: '600',
      fontSize: ms(11),
    },
    templeHeaderTitle: {
      fontWeight: 'bold',
      color: '#FAF7EF',
      flexShrink: 1,
      fontSize: ms(14),
    },
    switchBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'rgba(198, 154, 69, 0.25)',
      paddingHorizontal: ms(6),
      paddingVertical: vs(2),
      borderRadius: ms(6),
      borderWidth: 1,
      borderColor: '#C69A45',
      marginLeft: ms(6),
    },
    switchText: {
      color: '#FAF7EF',
      fontWeight: '700',
      fontSize: ms(10),
      marginLeft: ms(2),
    },
    iconBtn: {
      padding: ms(7),
      position: 'relative',
      backgroundColor: 'rgba(255, 255, 255, 0.12)',
      borderRadius: ms(18),
      borderWidth: 1,
      borderColor: 'rgba(198, 154, 69, 0.4)',
    },
    notifBadge: {
      position: 'absolute',
      top: vs(1),
      right: ms(1),
      backgroundColor: '#E53935',
      width: ms(16),
      height: ms(16),
      borderRadius: ms(8),
      justifyContent: 'center',
      alignItems: 'center',
    },
    notifBadgeText: {
      color: '#FFFFFF',
      fontSize: ms(9),
      fontWeight: 'bold',
    },
    profileBtn: {
      marginLeft: ms(8),
    },
    profileAvatar: {
      backgroundColor: '#FAF0DB',
      borderWidth: 1.5,
      borderColor: '#C69A45',
    },
    panchangamRibbon: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: '#FFFDF7',
      paddingHorizontal: ms(16),
      paddingVertical: vs(7),
      borderBottomWidth: 1,
      borderBottomColor: '#EDE2CF',
    },
    panchangamDateText: {
      color: '#652D27',
      marginLeft: ms(6),
      fontSize: ms(11),
    },
    muhurthamPill: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FAF0DB',
      paddingHorizontal: ms(8),
      paddingVertical: vs(3),
      borderRadius: ms(12),
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    muhurthamText: {
      color: '#652D27',
      fontWeight: 'bold',
      fontSize: ms(10),
      marginLeft: ms(4),
    },
    activePassQuickCard: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: ms(12),
      marginHorizontal: ms(16),
      marginTop: vs(10),
      borderRadius: ms(12),
      borderWidth: 1.5,
      elevation: 2,
    },
    activePassGreen: {
      backgroundColor: '#F0FDF4',
      borderColor: '#86EFAC',
    },
    activePassAmber: {
      backgroundColor: '#FFFBEB',
      borderColor: '#FDE68A',
    },
    activePassIconBox: {
      width: ms(36),
      height: ms(36),
      borderRadius: ms(18),
      backgroundColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    openPassBtn: {
      paddingHorizontal: ms(10),
      paddingVertical: vs(5),
      borderRadius: ms(8),
    },
    openPassBtnText: {
      color: '#FFFFFF',
      fontWeight: 'bold',
      fontSize: ms(11),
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
    mainContent: {
      paddingHorizontal: ms(16),
      paddingTop: vs(12),
    },
    topCarouselContainer: {
      width: SCREEN_WIDTH,
      height: vs(215),
      marginBottom: vs(12),
      position: 'relative',
    },
    heroFullBleedSlide: {
      width: SCREEN_WIDTH,
      height: vs(215),
      overflow: 'hidden',
      borderBottomLeftRadius: ms(16),
      borderBottomRightRadius: ms(16),
      backgroundColor: '#000',
    },
    topCarouselDotsRow: {
      position: 'absolute',
      bottom: vs(10),
      right: ms(16),
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(4),
      backgroundColor: 'rgba(0, 0, 0, 0.45)',
      paddingHorizontal: ms(8),
      paddingVertical: vs(3),
      borderRadius: ms(10),
    },
    topCarouselDot: {
      width: ms(6),
      height: ms(6),
      borderRadius: ms(3),
      backgroundColor: 'rgba(255, 255, 255, 0.45)',
    },
    topCarouselDotActive: {
      width: ms(14),
      backgroundColor: '#C69A45',
    },
    miniLogoImg: {
      width: ms(32),
      height: ms(32),
      borderRadius: ms(16),
    },
    heroLogoImg: {
      width: ms(38),
      height: ms(38),
      borderRadius: ms(19),
    },
    heroFullBleed: {
      width: '100%',
      height: vs(210),
      overflow: 'hidden',
      borderBottomLeftRadius: ms(16),
      borderBottomRightRadius: ms(16),
      marginBottom: vs(12),
      backgroundColor: '#000',
      elevation: 4,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.16,
      shadowRadius: 8,
    },
    heroContainer: {
      width: '100%',
      height: vs(210),
      overflow: 'hidden',
      borderBottomLeftRadius: ms(16),
      borderBottomRightRadius: ms(16),
      marginBottom: vs(12),
      backgroundColor: '#000',
    },
    compactTimingsRibbon: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(12),
      borderWidth: 1.5,
      borderColor: '#EDE2CF',
      paddingHorizontal: ms(12),
      paddingVertical: vs(9),
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: vs(14),
      elevation: 2,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 3,
    },
    timingsClockRing: {
      width: ms(34),
      height: ms(34),
      borderRadius: ms(17),
      backgroundColor: '#FAF7EF',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    timingsDayTitle: {
      color: '#7A6258',
      fontSize: ms(11),
      fontWeight: '600',
    },
    timingsHoursText: {
      color: '#652D27',
      fontWeight: 'bold',
      fontSize: ms(12),
      marginTop: vs(1),
    },
    compactStatusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: ms(8),
      paddingVertical: vs(4),
      borderRadius: ms(10),
      borderWidth: 1,
      gap: ms(4),
    },
    heroImage: {
      width: '100%',
      height: '100%',
      position: 'absolute',
    },
    heroOverlay: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: 0,
      backgroundColor: 'transparent',
    },
    heroContent: {
      flex: 1,
      padding: ms(14),
      justifyContent: 'space-between',
    },
    heroBottomTextWrap: {
      paddingHorizontal: ms(4),
      paddingVertical: vs(2),
      alignSelf: 'flex-start',
      maxWidth: '92%',
      backgroundColor: 'transparent',
    },
    heroTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    heroLogoRing: {
      width: ms(42),
      height: ms(42),
      borderRadius: ms(21),
      backgroundColor: '#FFFFFF',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1.5,
      borderColor: '#C69A45',
    },
    liveSanctuaryBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      paddingHorizontal: ms(8),
      paddingVertical: vs(4),
      borderRadius: ms(12),
      borderWidth: 1,
      borderColor: '#C69A45',
    },
    livePulseDot: {
      width: ms(6),
      height: ms(6),
      borderRadius: ms(3),
      marginRight: ms(6),
    },
    liveSanctuaryText: {
      color: '#FFFFFF',
      fontWeight: 'bold',
      fontSize: ms(10),
    },
    heroTitle: {
      color: '#FAF7EF',
      fontWeight: 'bold',
      fontSize: ms(18),
      textShadowColor: 'rgba(0, 0, 0, 0.75)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    heroLocationRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: vs(3),
    },
    heroLocationText: {
      color: '#FAF0DB',
      marginLeft: ms(4),
      flexShrink: 1,
      fontSize: ms(11),
      textShadowColor: 'rgba(0, 0, 0, 0.85)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    heroBottomStrip: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.15)',
      paddingHorizontal: ms(10),
      paddingVertical: vs(5),
      borderRadius: ms(8),
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.25)',
    },
    heroExploreText: {
      color: '#FAF7EF',
      fontWeight: '600',
      fontSize: ms(11),
      flexShrink: 1,
    },
    timingsCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(16),
      padding: ms(14),
      borderWidth: 1.5,
      borderColor: '#EDE2CF',
      marginBottom: vs(16),
      elevation: 3,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
    },
    timingsHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: vs(10),
      paddingBottom: vs(8),
      borderBottomWidth: 1,
      borderBottomColor: '#F5ECE0',
    },
    timingsIconRing: {
      width: ms(34),
      height: ms(34),
      borderRadius: ms(17),
      backgroundColor: '#FAF0DB',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: '#C69A45',
    },
    timingsHeading: {
      fontWeight: 'bold',
      color: '#652D27',
    },
    timingsSubHeading: {
      color: '#49332C',
      opacity: 0.75,
      marginTop: vs(1),
    },
    liveStatusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: ms(8),
      paddingVertical: vs(4),
      borderRadius: ms(12),
      borderWidth: 1,
    },
    liveStatusDot: {
      width: ms(7),
      height: ms(7),
      borderRadius: ms(3.5),
      marginRight: ms(5),
    },
    liveNoticeBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: ms(10),
      paddingVertical: vs(7),
      borderRadius: ms(10),
      borderWidth: 1,
      marginBottom: vs(10),
    },
    sessionsGridRow: {
      flexDirection: 'row',
      gap: ms(10),
      marginBottom: vs(10),
    },
    sessionBox: {
      flex: 1,
      backgroundColor: '#FAF7EF',
      padding: ms(10),
      borderRadius: ms(12),
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    sessionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: vs(4),
    },
    sessionIconBox: {
      width: ms(22),
      height: ms(22),
      borderRadius: ms(6),
      backgroundColor: '#FAF0DB',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: ms(5),
    },
    sessionLabel: {
      fontWeight: '700',
      color: '#49332C',
      fontSize: ms(11),
      flexShrink: 1,
    },
    sessionTimeText: {
      fontWeight: 'bold',
      color: '#652D27',
      fontSize: ms(12),
      lineHeight: vs(16),
      marginBottom: vs(2),
    },
    sessionSubText: {
      color: '#888888',
      fontSize: ms(10),
      lineHeight: vs(13),
    },
    breakAdvisoryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: '#FEF2F2',
      paddingHorizontal: ms(10),
      paddingVertical: vs(7),
      borderRadius: ms(8),
      borderWidth: 1,
      borderColor: '#FCA5A5',
      marginBottom: vs(10),
    },
    breakClosedBadge: {
      backgroundColor: '#FEE2E2',
      paddingHorizontal: ms(6),
      paddingVertical: vs(2),
      borderRadius: ms(4),
    },
    breakClosedText: {
      color: '#9E2A2B',
      fontSize: ms(9),
      fontWeight: '700',
    },
    aartiFooterRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: vs(8),
      borderTopWidth: 1,
      borderTopColor: '#F5ECE0',
    },
    aartiText: {
      color: '#49332C',
      fontWeight: '600',
      marginLeft: ms(6),
      flexShrink: 1,
    },
    viewFullTimingsText: {
      color: '#C69A45',
      fontWeight: 'bold',
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: vs(8),
      marginBottom: vs(10),
    },
    sectionHeadingText: {
      fontWeight: 'bold',
      color: '#652D27',
      marginLeft: ms(6),
    },
    viewAllBtn: {
      paddingVertical: vs(2),
      paddingHorizontal: ms(6),
    },
    viewAllText: {
      fontWeight: '700',
      color: '#652D27',
      fontSize: ms(12),
    },
    festivalAutoCard: {
      width: ms(280),
      borderRadius: ms(16),
      overflow: 'hidden',
      marginRight: ms(14),
      backgroundColor: '#FFFFFF',
      borderWidth: 1,
      borderColor: '#EDE2CF',
      elevation: 3,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.12,
      shadowRadius: 5,
    },
    festivalAutoImg: {
      width: '100%',
      height: vs(115),
      backgroundColor: '#FAF7EF',
    },
    festivalBannerOverlay: {
      display: 'none',
    },
    festivalAutoBadge: {
      position: 'absolute',
      top: ms(8),
      left: ms(8),
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#652D27',
      paddingHorizontal: ms(8),
      paddingVertical: vs(3),
      borderRadius: ms(8),
      borderWidth: 1,
      borderColor: '#C69A45',
      zIndex: 2,
    },
    festivalAutoBadgeText: {
      fontWeight: 'bold',
      color: '#FFFFFF',
      fontSize: ms(10),
      marginLeft: ms(4),
    },
    festivalAutoContent: {
      paddingHorizontal: ms(12),
      paddingVertical: vs(10),
      backgroundColor: '#FFFFFF',
    },
    festivalAutoTitle: {
      fontWeight: 'bold',
      color: '#652D27',
      fontSize: ms(14),
    },
    festivalAutoNote: {
      color: '#49332C',
      fontSize: ms(11),
      lineHeight: vs(16),
      marginTop: vs(3),
    },
    festivalDotsRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: vs(8),
      gap: ms(6),
    },
    festivalDot: {
      width: ms(6),
      height: ms(6),
      borderRadius: ms(3),
      backgroundColor: '#EDE2CF',
    },
    festivalDotActive: {
      width: ms(18),
      backgroundColor: '#652D27',
    },
    festivalsDefaultBanner: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(14),
      padding: ms(14),
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#EDE2CF',
      marginBottom: vs(14),
      elevation: 2,
    },
    festivalsArrowCircle: {
      width: ms(32),
      height: ms(32),
      borderRadius: ms(16),
      backgroundColor: '#652D27',
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: ms(10),
    },
    liveStreamCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(16),
      overflow: 'hidden',
      borderWidth: 1.5,
      borderColor: '#EDE2CF',
      marginBottom: vs(16),
      elevation: 3,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 6,
    },
    streamThumbnailBox: {
      width: '100%',
      height: vs(145),
      backgroundColor: '#000',
      justifyContent: 'center',
      alignItems: 'center',
      position: 'relative',
    },
    streamThumbnail: {
      width: '100%',
      height: '100%',
    },
    streamOverlay: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0, 0, 0, 0.35)',
    },
    streamTopBadges: {
      position: 'absolute',
      top: vs(10),
      left: ms(10),
      right: ms(10),
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    liveBroadcastTag: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#E53935',
      paddingHorizontal: ms(8),
      paddingVertical: vs(3),
      borderRadius: ms(6),
    },
    livePulseDotWhite: {
      width: ms(6),
      height: ms(6),
      borderRadius: ms(3),
      backgroundColor: '#FFFFFF',
      marginRight: ms(4),
    },
    liveBroadcastText: {
      color: '#FFFFFF',
      fontWeight: 'bold',
      fontSize: ms(10),
    },
    streamViewersTag: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.65)',
      paddingHorizontal: ms(8),
      paddingVertical: vs(3),
      borderRadius: ms(6),
    },
    streamViewersText: {
      color: '#FFFFFF',
      fontWeight: '600',
      fontSize: ms(10),
      marginLeft: ms(4),
    },
    streamCenterPlay: {
      width: ms(50),
      height: ms(50),
      borderRadius: ms(25),
      backgroundColor: 'rgba(101, 45, 39, 0.88)',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2,
      borderColor: '#C69A45',
      elevation: 4,
    },
    streamContentBox: {
      padding: ms(14),
    },
    streamTitle: {
      fontWeight: 'bold',
      color: '#652D27',
    },
    streamDesc: {
      color: '#49332C',
      marginTop: vs(2),
    },
    streamFooterRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: vs(10),
      paddingTop: vs(8),
      borderTopWidth: 1,
      borderTopColor: '#EDE2CF',
    },
    watchLiveBtn: {
      backgroundColor: '#652D27',
      paddingHorizontal: ms(10),
      paddingVertical: vs(4),
      borderRadius: ms(6),
    },
    watchLiveBtnText: {
      color: '#FAF7EF',
      fontWeight: 'bold',
      fontSize: ms(11),
    },
    announcementsContainer: {
      marginBottom: vs(16),
    },
    announcementCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: '#FFFFFF',
      padding: ms(12),
      borderRadius: ms(12),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      marginBottom: vs(8),
      elevation: 2,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 3,
    },
    announcementIconCircle: {
      width: ms(34),
      height: ms(34),
      borderRadius: ms(17),
      backgroundColor: '#FAF0DB',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    announcementTitle: {
      fontWeight: 'bold',
      color: '#652D27',
      flexShrink: 1,
    },
    urgentBadge: {
      backgroundColor: '#9E2A2B',
      paddingHorizontal: ms(6),
      paddingVertical: vs(2),
      borderRadius: ms(4),
      marginLeft: ms(6),
    },
    urgentBadgeText: {
      color: '#FFFFFF',
      fontSize: ms(9),
      fontWeight: 'bold',
    },
    announcementBody: {
      color: '#49332C',
      marginTop: vs(2),
      lineHeight: vs(16),
    },
    announcementTime: {
      color: '#C69A45',
      fontSize: ms(10),
      marginTop: vs(3),
    },
    noAnnouncementsCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FFFFFF',
      padding: ms(12),
      borderRadius: ms(12),
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    servicesGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      marginBottom: vs(16),
      gap: ms(10),
    },
    serviceTileCard: {
      width: '48%',
      backgroundColor: '#FFFFFF',
      borderRadius: ms(14),
      padding: ms(12),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      elevation: 2,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 4,
    },
    serviceTileHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: vs(8),
    },
    serviceIconRing: {
      width: ms(38),
      height: ms(38),
      borderRadius: ms(19),
      backgroundColor: '#FAF7EF',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#C69A45',
    },
    serviceActionArrow: {
      width: ms(24),
      height: ms(24),
      borderRadius: ms(12),
      backgroundColor: '#FAF7EF',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    serviceTileTitle: {
      fontWeight: 'bold',
      color: '#49332C',
      fontSize: ms(13),
    },
    serviceTileDesc: {
      color: '#888888',
      fontSize: ms(10),
      marginTop: vs(2),
    },
    serviceTileFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: vs(10),
      paddingTop: vs(6),
      borderTopWidth: 1,
      borderTopColor: '#FAF7EF',
    },
    serviceBadgeChip: {
      backgroundColor: '#FAF0DB',
      paddingHorizontal: ms(6),
      paddingVertical: vs(2),
      borderRadius: ms(4),
    },
    serviceBadgeText: {
      color: '#652D27',
      fontWeight: 'bold',
      fontSize: ms(9),
    },
    reserveText: {
      color: '#C69A45',
      fontWeight: 'bold',
      fontSize: ms(10),
    },
  });
