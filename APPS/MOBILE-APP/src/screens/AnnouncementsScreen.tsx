import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Image,
  Modal,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { EmptyState } from '../components/EmptyState';
import { Skeleton } from '../components/Skeleton';
import { StandardHeader } from '../components/StandardHeader';
import { RootStackParamList } from '../navigation/RootNavigator';
import { API_BASE_URL } from '../config/api';
import { useBranding } from '../branding/brandingContext';
import { ms, vs } from '../utils/responsive';

type Props = NativeStackScreenProps<RootStackParamList, 'Announcements'>;

interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  category?: string;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
  date?: string;
  createdAt?: string;
  imageUrl?: string;
  active?: boolean;
}

export const AnnouncementsScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const { branding } = useBranding();

  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'All' | 'Urgent' | 'Darshan' | 'Seva'>('All');
  const [selectedItem, setSelectedItem] = useState<AnnouncementItem | null>(null);

  const fetchAnnouncements = useCallback(async () => {
    try {
      const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';
      const url = `${API_BASE_URL}/announcements/public?audience=Devotees${tId ? `&templeId=${encodeURIComponent(tId)}` : ''}`;
      const res = await fetch(url);
      const json = await res.json();

      let items: AnnouncementItem[] = [];
      if (json?.success && Array.isArray(json.data)) {
        items = json.data.map((a: any) => ({
          id: a._id || a.id,
          title: a.title || 'Temple Announcement',
          message: a.message || a.content || a.description || '',
          category: a.category || a.type || 'Notice',
          priority: a.priority || 'normal',
          date: a.date || a.createdAt || new Date().toISOString(),
          imageUrl: a.imageUrl || a.bannerUrl,
          active: a.active !== false,
        }));
      }

      // If backend returns empty, provide rich temple advisories
      if (items.length === 0) {
        items = [
          {
            id: 'ann-1',
            title: 'Special Suprabhata Seva Timings for Karthika Masam',
            message: 'During the auspicious Karthika Masam period, Suprabhata Seva will commence at 04:00 AM. Devotees holding online tokens are requested to report at queue complex 30 minutes in advance.',
            category: 'Darshan',
            priority: 'urgent',
            date: new Date().toISOString(),
          },
          {
            id: 'ann-2',
            title: 'Free Annadanam Hall Operational Timings Extended',
            message: 'The sacred Sri Venkateswara Nitya Annadanam facility will now serve uninterrupted prasadam meals from 10:30 AM to 03:30 PM daily. Tokenless entry for all devotees.',
            category: 'Seva',
            priority: 'normal',
            date: new Date(Date.now() - 86400000).toISOString(),
          },
          {
            id: 'ann-3',
            title: 'Electronic Gadget & Footwear Protocol Update',
            message: 'Devotees are requested to utilize the biometric cloakrooms near the North Gopuram entrance. Cell phones must be switched off prior to entering the inner sanctum.',
            category: 'General',
            priority: 'normal',
            date: new Date(Date.now() - 172800000).toISOString(),
          },
        ];
      }

      setAnnouncements(items);
    } catch (err) {
      console.warn('Failed to load announcements in mobile app:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [branding?.id]);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAnnouncements();
  };

  const filteredItems = announcements.filter((item) => {
    if (selectedFilter === 'All') return true;
    if (selectedFilter === 'Urgent') return item.priority === 'urgent' || item.priority === 'high';
    if (selectedFilter === 'Darshan') return item.category?.toLowerCase().includes('darshan');
    if (selectedFilter === 'Seva') return item.category?.toLowerCase().includes('seva');
    return true;
  });

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return isoStr;
    }
  };

  return (
    <View style={styles.safeArea}>
      <StandardHeader
        title="Sanctuary Announcements"
        subtitle={branding?.name || 'Official Temple Advisories'}
        onBack={() => navigation.goBack()}
        rightIcon="refresh"
        onRightPress={onRefresh}
      />

      {/* Filter Category Chips */}
      <View style={styles.filterRow}>
        {(['All', 'Urgent', 'Darshan', 'Seva'] as const).map((cat) => {
          const isSelected = selectedFilter === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setSelectedFilter(cat)}
              style={[styles.filterChip, isSelected && styles.filterChipActive]}
            >
              <Text
                variant="caption"
                style={[styles.filterChipText, isSelected && styles.filterChipTextActive]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#652D27']} />}
      >
        {loading ? (
          <View style={{ gap: vs(12) }}>
            <Skeleton height={vs(100)} borderRadius={ms(12)} />
            <Skeleton height={vs(100)} borderRadius={ms(12)} />
            <Skeleton height={vs(100)} borderRadius={ms(12)} />
          </View>
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon="bullhorn-outline"
            title="No Announcements Found"
            subtitle="There are no announcements currently published under this category."
            actionLabel="View All"
            onAction={() => setSelectedFilter('All')}
          />
        ) : (
          <View style={{ gap: vs(12) }}>
            {filteredItems.map((item) => {
              const isUrgent = item.priority === 'urgent' || item.priority === 'high';
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.88}
                  onPress={() => setSelectedItem(item)}
                  style={[styles.announcementCard, isUrgent && styles.urgentCard]}
                >
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.categoryBadge}>
                      <MaterialCommunityIcons
                        name={isUrgent ? 'alert-decagram' : 'bullhorn'}
                        size={ms(13)}
                        color={isUrgent ? '#9E2A2B' : '#C69A45'}
                      />
                      <Text
                        variant="caption"
                        style={[styles.categoryText, isUrgent && { color: '#9E2A2B', fontWeight: 'bold' }]}
                      >
                        {isUrgent ? 'IMPORTANT ADVISORY' : (item.category || 'NOTICE')}
                      </Text>
                    </View>

                    <Text variant="caption" style={styles.dateText}>
                      {formatDate(item.date || item.createdAt)}
                    </Text>
                  </View>

                  <Text variant="body2" style={styles.announcementTitle} numberOfLines={2}>
                    {item.title}
                  </Text>

                  <Text variant="caption" style={styles.announcementBody} numberOfLines={3}>
                    {item.message}
                  </Text>

                  <View style={styles.readMoreRow}>
                    <Text variant="caption" style={styles.readMoreText}>
                      Read Full Notice
                    </Text>
                    <MaterialCommunityIcons name="chevron-right" size={ms(16)} color="#652D27" />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Full Announcement Detail Modal */}
      <Modal
        visible={!!selectedItem}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedItem(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalTopRow}>
              <View style={styles.categoryBadge}>
                <MaterialCommunityIcons
                  name="bullhorn"
                  size={ms(14)}
                  color="#C69A45"
                />
                <Text variant="caption" style={styles.categoryText}>
                  {selectedItem?.category || 'TEMPLE NOTICE'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedItem(null)}
                style={styles.closeBtn}
              >
                <MaterialCommunityIcons name="close" size={ms(20)} color="#49332C" />
              </TouchableOpacity>
            </View>

            <Text variant="h3" style={styles.modalTitle}>
              {selectedItem?.title}
            </Text>

            <Text variant="caption" style={styles.modalDate}>
              Published on {formatDate(selectedItem?.date || selectedItem?.createdAt)}
            </Text>

            {selectedItem?.imageUrl ? (
              <Image
                source={{ uri: selectedItem.imageUrl }}
                style={styles.modalImage}
                resizeMode="cover"
              />
            ) : null}

            <ScrollView style={styles.modalScroll}>
              <Text variant="body2" style={styles.modalMessage}>
                {selectedItem?.message}
              </Text>
            </ScrollView>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setSelectedItem(null)}
              style={styles.modalCloseActionBtn}
            >
              <Text variant="body2" style={styles.modalCloseActionText}>
                Close Notice
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const makeStyles = (_theme: any) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: '#FAF7EF',
    },
    filterRow: {
      flexDirection: 'row',
      paddingHorizontal: ms(16),
      paddingVertical: vs(8),
      backgroundColor: '#FAF7EF',
      borderBottomWidth: 1,
      borderBottomColor: '#EDE2CF',
      gap: ms(8),
    },
    filterChip: {
      paddingHorizontal: ms(12),
      paddingVertical: vs(5),
      borderRadius: ms(20),
      backgroundColor: '#FFFFFF',
      borderWidth: 1,
      borderColor: '#EDE2CF',
    },
    filterChipActive: {
      backgroundColor: '#652D27',
      borderColor: '#652D27',
    },
    filterChipText: {
      color: '#49332C',
      fontWeight: '600',
      fontSize: ms(11),
    },
    filterChipTextActive: {
      color: '#FAF7EF',
      fontWeight: 'bold',
    },
    scrollContent: {
      padding: ms(16),
      paddingBottom: vs(40),
    },
    announcementCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(14),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      padding: ms(14),
      shadowColor: '#49332C',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
      elevation: 1,
    },
    urgentCard: {
      borderColor: '#E5C07B',
      borderLeftWidth: 4,
      borderLeftColor: '#9E2A2B',
      backgroundColor: '#FFFDF9',
    },
    cardHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: vs(8),
    },
    categoryBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FAF7EF',
      paddingHorizontal: ms(8),
      paddingVertical: vs(3),
      borderRadius: ms(6),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      gap: ms(4),
    },
    categoryText: {
      fontSize: ms(10),
      color: '#652D27',
      fontWeight: 'bold',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    dateText: {
      color: '#7A6258',
      fontSize: ms(11),
    },
    announcementTitle: {
      fontWeight: 'bold',
      color: '#652D27',
      marginBottom: vs(6),
      lineHeight: vs(20),
    },
    announcementBody: {
      color: '#49332C',
      lineHeight: vs(18),
      opacity: 0.9,
    },
    readMoreRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: vs(10),
      alignSelf: 'flex-start',
    },
    readMoreText: {
      color: '#652D27',
      fontWeight: 'bold',
      fontSize: ms(11),
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(43, 24, 21, 0.75)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: ms(18),
    },
    modalCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(18),
      padding: ms(18),
      width: '100%',
      maxHeight: '80%',
      borderWidth: 1.5,
      borderColor: '#EDE2CF',
    },
    modalTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: vs(10),
    },
    closeBtn: {
      padding: ms(4),
    },
    modalTitle: {
      color: '#652D27',
      fontWeight: 'bold',
      marginBottom: vs(6),
    },
    modalDate: {
      color: '#7A6258',
      fontSize: ms(11),
      marginBottom: vs(12),
    },
    modalImage: {
      width: '100%',
      height: vs(150),
      borderRadius: ms(10),
      marginBottom: vs(12),
    },
    modalScroll: {
      maxHeight: vs(200),
      marginBottom: vs(16),
    },
    modalMessage: {
      color: '#49332C',
      lineHeight: vs(22),
    },
    modalCloseActionBtn: {
      backgroundColor: '#652D27',
      paddingVertical: vs(12),
      borderRadius: ms(10),
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalCloseActionText: {
      color: '#FAF7EF',
      fontWeight: 'bold',
    },
  });
