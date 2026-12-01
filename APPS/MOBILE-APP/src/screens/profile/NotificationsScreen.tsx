import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { EmptyState } from '../../components/EmptyState';
import { ms, vs } from '../../utils/responsive';
import { StandardHeader } from '../../components/StandardHeader';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { API_BASE_URL } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { useBranding } from '../../branding/brandingContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

export const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const { accessToken } = useAuth();
  const { branding } = useBranding();

  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  const loadNotifications = useCallback(async () => {
    setNetworkError(false);
    try {
      const headers: Record<string, string> = accessToken
        ? { Authorization: `Bearer ${accessToken}` }
        : {};
      const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';

      const [annRes, notifRes] = await Promise.all([
        fetch(`${API_BASE_URL}/announcements/public?audience=Devotees${tId ? `&templeId=${encodeURIComponent(tId)}` : ''}`)
          .then((r) => r.json())
          .catch(() => null),
        fetch(`${API_BASE_URL}/system/notifications`, { headers })
          .then((r) => r.json())
          .catch(() => null),
      ]);

      const publicAnnouncements =
        annRes?.success && Array.isArray(annRes.data)
          ? annRes.data.map((a: any) => ({
              ...a,
              id: a._id || a.id,
              title: a.title,
              message: a.message || a.content || a.description,
              createdAt: a.createdAt || a.date,
              category: a.category || a.type || 'Temple Notice',
              type: 'announcement',
            }))
          : [];

      const systemNotifs =
        notifRes?.success && Array.isArray(notifRes.data) ? notifRes.data : [];

      const combined = [...publicAnnouncements, ...systemNotifs];
      setNotifications(combined);
    } catch {
      setNetworkError(true);
      setNotifications([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken, branding?.id]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const onRefresh = () => {
    setRefreshing(true);
    loadNotifications();
  };

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title="Temple Notices & Alerts"
        subtitle="Official announcements & booking alerts"
        onBack={() => navigation.goBack()}
        rightIcon="refresh"
        onRightPress={onRefresh}
      />

      {/* Network Error Banner */}
      {networkError && (
        <View style={styles.networkErrorCard}>
          <MaterialCommunityIcons name="wifi-off" size={ms(22)} color="#9E2A2B" />
          <View style={{ flex: 1, marginHorizontal: ms(10) }}>
            <Text variant="body2" color="#9E2A2B" style={{ fontWeight: 'bold' }}>
              Connection Error
            </Text>
            <Text variant="caption" color="#49332C">
              Could not retrieve latest announcements from sanctuary server.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => {
              setLoading(true);
              loadNotifications();
            }}
          >
            <Text variant="caption" color="#FFFFFF" style={{ fontWeight: 'bold' }}>
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#652D27" />
          <Text variant="body2" color="#652D27" style={{ marginTop: vs(12) }}>
            Loading sacred announcements...
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#652D27" />
          }
        >
          {notifications.length === 0 ? (
            <EmptyState
              icon="bell-outline"
              title="No Announcements"
              subtitle="You have no unread notifications."
            />
          ) : (
            notifications.map((notif, index) => (
              <View key={notif._id || notif.id || `notif_${index}`} style={styles.card}>
                <View style={styles.iconBox}>
                  <MaterialCommunityIcons
                    name={
                      notif.type === 'darshan'
                        ? 'calendar-check'
                        : notif.type === 'donation'
                        ? 'hand-coin'
                        : 'bullhorn-variant'
                    }
                    size={ms(22)}
                    color="#652D27"
                  />
                </View>
                <View style={styles.info}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text variant="body1" color="#652D27" style={{ fontWeight: 'bold', flex: 1 }}>
                      {notif.title || 'Sanctuary Notice'}
                    </Text>
                    <View style={styles.dateBadge}>
                      <Text variant="caption" color="#652D27" style={{ fontSize: ms(10), fontWeight: '600' }}>
                        {notif.createdAt ? new Date(notif.createdAt).toLocaleDateString() : 'Today'}
                      </Text>
                    </View>
                  </View>
                  <Text variant="body2" color="#49332C" style={{ marginVertical: vs(6), lineHeight: vs(18) }}>
                    {notif.message || notif.body || 'No message content available.'}
                  </Text>
                  {notif.category && (
                    <View style={styles.categoryTag}>
                      <Text variant="caption" color="#C69A45" style={{ fontWeight: '700' }}>
                        {notif.category.toUpperCase()}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            ))
          )}
        </ScrollView>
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
    refreshBtn: {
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
    content: {
      padding: ms(16),
      flexGrow: 1,
    },
    card: {
      flexDirection: 'row',
      backgroundColor: '#FFFFFF',
      padding: ms(14),
      borderRadius: ms(14),
      marginBottom: vs(12),
      borderWidth: 1.5,
      borderColor: '#EDE2CF',
      elevation: 2,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
    },
    iconBox: {
      width: ms(42),
      height: ms(42),
      borderRadius: ms(21),
      backgroundColor: '#FAF0DB',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: ms(12),
      borderWidth: 1,
      borderColor: '#C69A45',
    },
    info: {
      flex: 1,
    },
    dateBadge: {
      backgroundColor: '#FAF0DB',
      paddingHorizontal: ms(8),
      paddingVertical: vs(2),
      borderRadius: ms(6),
    },
    categoryTag: {
      alignSelf: 'flex-start',
      backgroundColor: '#FAF7EF',
      paddingHorizontal: ms(8),
      paddingVertical: vs(2),
      borderRadius: ms(4),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      marginTop: vs(4),
    },
  });
