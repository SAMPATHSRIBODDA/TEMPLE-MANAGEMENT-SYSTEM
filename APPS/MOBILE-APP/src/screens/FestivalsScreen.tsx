import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  RefreshControl,
  Linking,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { Skeleton } from '../components/Skeleton';
import { EmptyState } from '../components/EmptyState';
import { useBranding } from '../branding/brandingContext';
import { ms, vs } from '../utils/responsive';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StandardHeader } from '../components/StandardHeader';
import { RootStackParamList } from '../navigation/RootNavigator';
import { API_BASE_URL } from '../config/api';

type Props = NativeStackScreenProps<RootStackParamList, 'Festivals'>;

interface FestivalItem {
  id: string;
  name: string;
  date: string;
  startDate?: string;
  endDate?: string;
  duration?: string;
  type?: string;
  location?: string;
  expectedCrowd?: string;
  description?: string;
  notes?: string;
  bannerUrl?: string;
  imageUrl?: string;
  youtubeUrl?: string;
  previousYearGallery?: {
    title: string;
    mediaType: 'image' | 'video' | 'youtube';
    url: string;
    thumbnailUrl?: string;
    year?: string;
    caption?: string;
  }[];
  isActive?: boolean;
}

export const FestivalsScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const { branding } = useBranding();

  const [festivals, setFestivals] = useState<FestivalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFestival, setSelectedFestival] = useState<FestivalItem | null>(null);

  // Calendar State - Default to 0 ('All Festivals') so festivals are never hidden
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(0);
  const year = new Date().getFullYear();

  const monthOptions = [
    'All', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  const fetchFestivals = useCallback(async () => {
    try {
      const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';
      const [festRes, coreRes] = await Promise.all([
        fetch(`${API_BASE_URL}/temple/festivals${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`)
          .then((r) => r.json())
          .catch(() => null),
        fetch(`${API_BASE_URL}/temple/core-data${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`)
          .then((r) => r.json())
          .catch(() => null),
      ]);

      const listA = festRes?.success && Array.isArray(festRes.data) ? festRes.data : [];
      const listB = coreRes?.success && Array.isArray(coreRes.data?.festivals) ? coreRes.data.festivals : [];

      const combinedMap = new Map<string, FestivalItem>();
      [...listA, ...listB].forEach((f: any) => {
        const id = f.id || f._id || f.name;
        if (id && !combinedMap.has(id)) {
          combinedMap.set(id, {
            ...f,
            id: String(id),
            startDate: f.startDate || f.date,
            bannerUrl: f.bannerUrl || f.imageUrl,
            imageUrl: f.imageUrl || f.bannerUrl,
          });
        }
      });

      // Default fallback if database has no festivals yet
      if (combinedMap.size === 0) {
        const defaults: FestivalItem[] = [
          {
            id: 'fest_vaikunta',
            name: 'Vaikunta Ekadasi Mahotsavam',
            date: `${year}-12-20`,
            startDate: `${year}-12-20`,
            endDate: `${year}-12-22`,
            duration: '3 Days',
            type: 'Annual Brahmotsavam',
            location: 'Northern Entrance (Vaikunta Dwaram)',
            expectedCrowd: '15,000+',
            description: 'Sacred Vaikunta Dwara Pravesham. Special poojas and golden chariot procession for Lord Venkateswara.',
            notes: 'Special Vaikunta Dwara Darshanam commences at 4:30 AM. Strictly token-based entry.',
            bannerUrl: 'https://images.unsplash.com/photo-1545368549-8ebbe966a6a1?auto=format&fit=crop&w=800',
            youtubeUrl: 'https://www.youtube.com',
            isActive: true,
          },
          {
            id: 'fest_sankranti',
            name: 'Makara Sankranti Kalyanotsavam',
            date: `${year + 1}-01-14`,
            startDate: `${year + 1}-01-14`,
            endDate: `${year + 1}-01-16`,
            duration: '3 Days',
            type: 'Annual Kalyanotsavam',
            location: 'Main Sanctum & Kalyana Mandapam',
            expectedCrowd: '10,000+',
            description: 'Grand celestial wedding ceremony on the auspicious harvest festival of Makara Sankranti.',
            notes: 'Prasadam distribution throughout the day in Annadanam hall.',
            bannerUrl: 'https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=800',
            isActive: true,
          },
        ];
        defaults.forEach((d) => combinedMap.set(d.id, d));
      }

      setFestivals(Array.from(combinedMap.values()));
    } catch (err) {
      console.warn('Failed to load festivals in mobile app:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [branding?.id, year]);

  useEffect(() => {
    fetchFestivals();
  }, [fetchFestivals]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchFestivals();
  };

  const handleOpenYouTube = (url: string) => {
    if (!url) return;
    Linking.canOpenURL(url).then((supported) => {
      if (supported) {
        Linking.openURL(url);
      } else {
        Linking.openURL(`https://www.youtube.com/results?search_query=${encodeURIComponent(url)}`);
      }
    });
  };

  // Filter festivals by selected month if requested (index 0 = All), or show all
  const filteredFestivals = useMemo(() => {
    if (selectedMonthIndex === 0) {
      // Return all sorted by date
      return [...festivals].sort((a, b) => {
        const da = new Date(a.startDate || a.date || '').getTime() || 0;
        const db = new Date(b.startDate || b.date || '').getTime() || 0;
        return da - db;
      });
    }

    const targetMonth = selectedMonthIndex - 1; // 0-indexed month
    return festivals.filter((f) => {
      const dateStr = f.startDate || f.date;
      if (!dateStr) return true;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return true;
      return d.getMonth() === targetMonth;
    });
  }, [festivals, selectedMonthIndex]);

  return (
    <View style={styles.safeArea}>
      <StandardHeader
        title="Temple Festivals & Utsavs"
        subtitle={branding?.name || 'Sanctuary Sacred Calendar'}
        onBack={() => navigation.goBack()}
        rightIcon="refresh"
        onRightPress={onRefresh}
      />

      {/* Month Selector Ribbon */}
      <View style={styles.monthScrollContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.monthScroll}>
          {monthOptions.map((m, idx) => {
            const isSelected = selectedMonthIndex === idx;
            return (
              <TouchableOpacity
                key={m}
                onPress={() => setSelectedMonthIndex(idx)}
                style={[styles.monthPill, isSelected && styles.monthPillActive]}
              >
                <Text
                  variant="caption"
                  style={[styles.monthPillText, isSelected && styles.monthPillTextActive]}
                >
                  {m}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#652D27']} />}
      >
        {loading ? (
          <View style={{ padding: ms(16) }}>
            <Skeleton height={vs(160)} borderRadius={ms(16)} style={{ marginBottom: vs(16) }} />
            <Skeleton height={vs(160)} borderRadius={ms(16)} />
          </View>
        ) : filteredFestivals.length === 0 ? (
          <EmptyState
            icon="calendar-blank-outline"
            title={`No Festivals in ${monthOptions[selectedMonthIndex]}`}
            subtitle="No utsavams scheduled for this specific month. View all festivals to see the full annual calendar."
            actionLabel="View All Festivals"
            onAction={() => setSelectedMonthIndex(0)}
          />
        ) : (
          <View style={styles.festivalsList}>
            {filteredFestivals.map((fest) => {
              const coverImg = fest.bannerUrl || fest.imageUrl;
              return (
                <View key={fest.id} style={styles.festivalCard}>
                  {/* Festival Cover Banner - Clean, no dark cover overlay */}
                  {coverImg ? (
                    <View style={styles.bannerContainer}>
                      <Image source={{ uri: coverImg }} style={styles.bannerImage} resizeMode="cover" />
                      <View style={styles.bannerTagRow}>
                        <View style={styles.typeBadge}>
                          <Text variant="caption" color="#FFFFFF" style={{ fontWeight: 'bold', fontSize: ms(10) }}>
                            {fest.type || 'Brahmotsavam'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  ) : null}

                  {/* Body Content */}
                  <View style={styles.cardBody}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: ms(8) }}>
                      <Text variant="h3" color="#652D27" style={{ fontWeight: 'bold', flex: 1 }}>
                        {fest.name}
                      </Text>
                      {!coverImg && (
                        <View style={styles.typeBadge}>
                          <Text variant="caption" color="#FFFFFF" style={{ fontWeight: 'bold', fontSize: ms(10) }}>
                            {fest.type || 'Brahmotsavam'}
                          </Text>
                        </View>
                      )}
                    </View>
                    {/* Date & Venue Row */}
                    <View style={styles.metaRow}>
                      <View style={styles.metaItem}>
                        <MaterialCommunityIcons name="calendar-clock" size={ms(16)} color="#C69A45" />
                        <Text variant="caption" color="#652D27" style={{ fontWeight: 'bold', marginLeft: ms(4) }}>
                          {fest.startDate || fest.date}
                          {fest.endDate ? ` — ${fest.endDate}` : ''}
                        </Text>
                      </View>
                      <View style={styles.metaItem}>
                        <MaterialCommunityIcons name="map-marker-outline" size={ms(16)} color="#C69A45" />
                        <Text variant="caption" color="#49332C" style={{ marginLeft: ms(4) }}>
                          {fest.location || 'Temple Sanctum'}
                        </Text>
                      </View>
                    </View>

                    {/* Notes & Darshan Guidelines */}
                    {(fest.notes || fest.description) && (
                      <View style={styles.notesContainer}>
                        <View style={styles.notesHeader}>
                          <MaterialCommunityIcons name="information-outline" size={ms(14)} color="#C69A45" />
                          <Text variant="caption" color="#652D27" style={{ fontWeight: 'bold', marginLeft: ms(4) }}>
                            Devotee Notes & Seva Guidelines
                          </Text>
                        </View>
                        <Text variant="caption" color="#49332C" style={styles.notesText}>
                          {fest.notes || fest.description}
                        </Text>
                      </View>
                    )}

                    {/* Previous Year Multimedia Archive & Highlights */}
                    {fest.youtubeUrl && (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => handleOpenYouTube(fest.youtubeUrl!)}
                        style={styles.youtubeCard}
                      >
                        <View style={styles.youtubeIconBox}>
                          <MaterialCommunityIcons name="youtube" size={ms(24)} color="#FF0000" />
                        </View>
                        <View style={{ flex: 1, marginHorizontal: ms(8) }}>
                          <Text variant="caption" color="#652D27" style={{ fontWeight: 'bold' }}>
                            Watch Previous Year Utsavam
                          </Text>
                          <Text variant="caption" color="#49332C" numberOfLines={1}>
                            Full Video Highlights & Live Darshan Archive
                          </Text>
                        </View>
                        <View style={styles.playPill}>
                          <MaterialCommunityIcons name="play" size={ms(14)} color="#FFFFFF" />
                          <Text variant="caption" color="#FFFFFF" style={{ fontWeight: 'bold', marginLeft: ms(2) }}>
                            Play
                          </Text>
                        </View>
                      </TouchableOpacity>
                    )}

                    {/* Previous Year Photos Gallery */}
                    {fest.previousYearGallery && fest.previousYearGallery.length > 0 && (
                      <View style={styles.gallerySection}>
                        <Text variant="caption" color="#652D27" style={{ fontWeight: 'bold', marginBottom: vs(6) }}>
                          Previous Year Gallery & Archival Highlights
                        </Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                          {fest.previousYearGallery.map((m, i) => (
                            <TouchableOpacity
                              key={i}
                              activeOpacity={0.85}
                              onPress={() => {
                                if (m.mediaType === 'youtube' && m.url) {
                                  handleOpenYouTube(m.url);
                                }
                              }}
                              style={styles.galleryThumb}
                            >
                              {m.mediaType === 'youtube' ? (
                                <View style={styles.galleryYoutubeThumb}>
                                  <MaterialCommunityIcons name="youtube" size={ms(22)} color="#FF0000" />
                                  <Text variant="caption" color="#FFFFFF" style={{ fontSize: ms(9), fontWeight: 'bold' }}>
                                    Video
                                  </Text>
                                </View>
                              ) : (
                                <Image source={{ uri: m.url }} style={styles.galleryImage} resizeMode="cover" />
                              )}
                              <View style={styles.galleryCaption}>
                                <Text variant="caption" color="#FFFFFF" style={{ fontSize: ms(9) }} numberOfLines={1}>
                                  {m.year || '2025'}
                                </Text>
                              </View>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const makeStyles = (_theme: any) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: '#FAF7EF',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: ms(16),
      paddingVertical: vs(12),
      backgroundColor: '#FFFFFF',
      borderBottomWidth: 1,
      borderBottomColor: '#EDE2CF',
    },
    backBtn: {
      padding: ms(6),
      borderRadius: ms(8),
      backgroundColor: '#FAF7EF',
    },
    refreshBtn: {
      padding: ms(6),
      borderRadius: ms(8),
      backgroundColor: '#FAF7EF',
    },
    monthScrollContainer: {
      backgroundColor: '#FFFFFF',
      borderBottomWidth: 1,
      borderBottomColor: '#EDE2CF',
      paddingVertical: vs(8),
    },
    monthScroll: {
      paddingHorizontal: ms(16),
      gap: ms(8),
    },
    monthPill: {
      paddingHorizontal: ms(14),
      paddingVertical: vs(6),
      borderRadius: ms(20),
      backgroundColor: '#FAF7EF',
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    monthPillActive: {
      backgroundColor: '#652D27',
      borderColor: '#652D27',
    },
    monthPillText: {
      fontWeight: 'bold',
      color: '#49332C',
      fontSize: ms(12),
    },
    monthPillTextActive: {
      color: '#FAF7EF',
    },
    scrollContent: {
      padding: ms(16),
      paddingBottom: vs(40),
    },
    festivalsList: {
      gap: vs(16),
    },
    festivalCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(16),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      overflow: 'hidden',
      shadowColor: '#49332C',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    bannerContainer: {
      height: vs(140),
      width: '100%',
      position: 'relative',
    },
    bannerImage: {
      width: '100%',
      height: '100%',
    },
    bannerOverlay: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0,0,0,0.35)',
    },
    bannerTagRow: {
      position: 'absolute',
      top: ms(10),
      left: ms(12),
    },
    bannerTitleRow: {
      position: 'absolute',
      bottom: ms(10),
      left: ms(12),
      right: ms(12),
    },
    typeBadge: {
      backgroundColor: '#652D27',
      paddingHorizontal: ms(8),
      paddingVertical: vs(2),
      borderRadius: ms(6),
      alignSelf: 'flex-start',
    },
    noBannerHeader: {
      padding: ms(14),
      backgroundColor: '#FAF7EF',
      borderBottomWidth: 1,
      borderBottomColor: '#EDE2CF',
    },
    cardBody: {
      padding: ms(14),
      gap: vs(10),
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: '#FAF7EF',
      padding: ms(8),
      borderRadius: ms(8),
    },
    metaItem: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    notesContainer: {
      backgroundColor: '#FAF7EF',
      borderWidth: 1,
      borderColor: '#EDE2CF',
      borderRadius: ms(10),
      padding: ms(10),
    },
    notesHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: vs(4),
    },
    notesText: {
      lineHeight: vs(18),
    },
    youtubeCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FFF5F5',
      borderWidth: 1,
      borderColor: '#FED7D7',
      borderRadius: ms(10),
      padding: ms(8),
    },
    youtubeIconBox: {
      width: ms(36),
      height: ms(36),
      borderRadius: ms(8),
      backgroundColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    playPill: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#E53E3E',
      paddingHorizontal: ms(8),
      paddingVertical: vs(4),
      borderRadius: ms(12),
    },
    gallerySection: {
      marginTop: vs(4),
    },
    galleryThumb: {
      width: ms(80),
      height: vs(60),
      borderRadius: ms(8),
      overflow: 'hidden',
      marginRight: ms(8),
      position: 'relative',
      backgroundColor: '#FAF7EF',
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    galleryImage: {
      width: '100%',
      height: '100%',
    },
    galleryYoutubeThumb: {
      width: '100%',
      height: '100%',
      backgroundColor: '#2D3748',
      alignItems: 'center',
      justifyContent: 'center',
    },
    galleryCaption: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: 'rgba(0,0,0,0.6)',
      paddingHorizontal: ms(4),
      paddingVertical: vs(1),
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: vs(50),
    },
    todayBtn: {
      marginTop: vs(14),
      paddingHorizontal: ms(16),
      paddingVertical: vs(8),
      backgroundColor: '#652D27',
      borderRadius: ms(8),
    },
  });
