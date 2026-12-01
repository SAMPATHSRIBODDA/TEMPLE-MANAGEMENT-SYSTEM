import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { Skeleton } from '../components/Skeleton';
import { EmptyState } from '../components/EmptyState';
import { StandardHeader } from '../components/StandardHeader';
import { useBranding } from '../branding/brandingContext';
import { apiFetch, API_BASE_URL } from '../config/api';
import { useAuth } from '../contexts/AuthContext';

interface ServiceItem {
  id: string;
  category: 'darshan' | 'pooja' | 'hall' | 'prasadam' | 'donation';
  title: string;
  subtitle: string;
  price: string;
  image?: any;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  route: string;
  params?: any;
}

export const SevasScreen = ({ navigation }: any) => {
  const { branding } = useBranding();
  const { accessToken } = useAuth();

  const [activeTab, setActiveTab] = useState<'all' | 'darshan' | 'pooja' | 'hall' | 'prasadam' | 'donation'>('all');
  const [poojas, setPoojas] = useState<any[]>([]);
  const [ticketCategories, setTicketCategories] = useState<any[]>([]);
  const [venues, setVenues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAllServices = useCallback(async () => {
    try {
      const tId = branding?.id && branding.id !== 'tirtha-default' ? branding.id : '';
      const [poojasRes, ticketsRes, venuesRes] = await Promise.all([
        apiFetch(`/pujas?limit=50${tId ? `&templeId=${encodeURIComponent(tId)}` : ''}`, {}, accessToken).catch(() => null),
        fetch(`${API_BASE_URL}/ticket-categories${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`)
          .then((r) => r.json())
          .catch(() => null),
        fetch(`${API_BASE_URL}/function-venues/public${tId ? `?templeId=${encodeURIComponent(tId)}` : ''}`)
          .then((r) => r.json())
          .catch(() => null),
      ]);

      if (poojasRes?.success && Array.isArray(poojasRes.data)) {
        setPoojas(poojasRes.data.filter((s: any) => s.status !== 'inactive'));
      }
      if (ticketsRes?.success && Array.isArray(ticketsRes.data)) {
        setTicketCategories(ticketsRes.data.filter((t: any) => t.isActive));
      }
      if (venuesRes?.success && Array.isArray(venuesRes.data)) {
        setVenues(venuesRes.data.filter((v: any) => v.isActive !== false));
      }
    } catch (e) {
      console.warn('Failed to load sanctuary services:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken, branding?.id]);

  useEffect(() => {
    loadAllServices();
  }, [loadAllServices]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadAllServices();
  }, [loadAllServices]);

  // Map dynamic ticket passes from DB
  const mappedTickets: ServiceItem[] = ticketCategories.map((t) => ({
    id: `ticket-${t._id}`,
    category: 'darshan',
    title: t.name,
    subtitle: `${t.sectionName || 'Darshan Pass'} • ${t.description || 'Sanctuary Entry'}`,
    price: t.price === 0 ? 'FREE' : `₹${t.price}`,
    icon: 'ticket-confirmation-outline',
    route: 'EntryTickets',
    image: require('../../assets/icons/tickets.png'),
  }));

  // Map poojas dynamically from DB
  const mappedPoojas: ServiceItem[] = poojas.map((p) => ({
    id: `pooja-${p._id}`,
    category: 'pooja',
    title: p.name,
    subtitle: `${p.deityName || 'Sanctuary Deity'} • ${p.duration || 'Special Seva'}`,
    price: `₹${p.price || 0}`,
    icon: 'fire',
    route: 'PoojaBooking',
    params: { poojaId: p._id },
    image: require('../../assets/icons/pooja.png'),
  }));

  // Map venues / halls dynamically from DB
  const mappedVenues: ServiceItem[] = venues.map((v) => ({
    id: `venue-${v._id}`,
    category: 'hall',
    title: v.name,
    subtitle: `${v.type || 'Mandapam'} • Capacity: ${v.capacity || 500} guests`,
    price: `₹${(v.rentPerDay || v.basePrice || 0).toLocaleString('en-IN')}`,
    icon: 'home-heart',
    route: 'FunctionBooking',
    params: { venueId: v._id },
    image: require('../../assets/icons/tickets.png'),
  }));

  // Core offerings (Hundi & Darshan scheduler)
  const coreDevotionalServices: ServiceItem[] = [
    {
      id: 'hundi-annadanam',
      category: 'donation',
      title: 'E-Hundi & Annadanam',
      subtitle: 'Pious contributions to sanctuary funds',
      price: 'Devotee Choice',
      icon: 'hand-heart',
      route: 'Donations',
      image: require('../../assets/icons/donate.png'),
    },
  ];

  // Combine services dynamically
  const allServicesList = [
    ...mappedTickets,
    ...mappedPoojas,
    ...mappedVenues,
    ...coreDevotionalServices,
  ];

  // Filter based on active category
  const filteredServices =
    activeTab === 'all'
      ? allServicesList
      : allServicesList.filter((s) => s.category === activeTab);

  const TABS = [
    { key: 'all', label: 'All Services' },
    { key: 'darshan', label: 'Darshan Passes' },
    { key: 'pooja', label: 'Poojas' },
    { key: 'hall', label: 'Function Halls' },
    { key: 'donation', label: 'Donations' },
  ];

  return (
    <View style={styles.container}>
      {/* Universal Sacred Header */}
      <StandardHeader
        title="Sanctuary Services"
        subtitle={branding?.name || 'TIRTHA Sacred Sanctuary'}
        rightIcon="calendar-multiselect"
        onRightPress={() => navigation.navigate('DarshanBooking')}
      />

      {/* Category Pills Strip */}
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
          {TABS.map((tab) => {
            const isSelected = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key as any)}
                style={[styles.tabPill, isSelected && styles.tabPillActive]}
                activeOpacity={0.8}
              >
                <Text
                  variant="caption"
                  color={isSelected ? '#FAF7EF' : '#49332C'}
                  style={[styles.tabLabel, isSelected && styles.tabLabelActive]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Main Content Area */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#652D27" />}
      >
        {loading ? (
          [1, 2, 3, 4].map((i) => (
            <Skeleton key={i} height={100} borderRadius={14} style={{ marginBottom: 12 }} />
          ))
        ) : filteredServices.length === 0 ? (
          <EmptyState
            icon="hand-heart-outline"
            title="No Services Available"
            subtitle="No offerings listed in this category."
            actionLabel="View All Services"
            onAction={() => setActiveTab('all')}
          />
        ) : (
          filteredServices.map((service) => (
            <TouchableOpacity
              key={service.id}
              activeOpacity={0.88}
              style={styles.serviceCard}
              onPress={() => {
                if (service.params) {
                  navigation.navigate(service.route, service.params);
                } else {
                  navigation.navigate(service.route);
                }
              }}
            >
              <View style={styles.cardIconBox}>
                {service.image ? (
                  <Image source={service.image} style={styles.cardServiceIcon} resizeMode="contain" />
                ) : (
                  <MaterialCommunityIcons name={service.icon} size={28} color="#652D27" />
                )}
              </View>

              <View style={styles.cardDetails}>
                <View style={styles.cardTopLine}>
                  <Text variant="body1" color="#49332C" style={styles.serviceTitle} numberOfLines={1}>
                    {service.title}
                  </Text>
                  <View style={styles.pricePill}>
                    <Text variant="caption" color="#652D27" style={styles.priceText}>
                      {service.price}
                    </Text>
                  </View>
                </View>

                <Text variant="caption" color="#666666" style={styles.serviceSubtitle} numberOfLines={2}>
                  {service.subtitle}
                </Text>

                <View style={styles.cardActionRow}>
                  <View style={styles.categoryBadge}>
                    <Text variant="caption" color="#652D27" style={styles.categoryBadgeText}>
                      {service.category.toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.bookNowButton}>
                    <Text variant="caption" color="#FFFFFF" style={styles.bookNowText}>
                      Book Now →
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7EF',
  },
  tabBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EDE2CF',
    paddingVertical: 10,
  },
  tabScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tabPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  tabPillActive: {
    backgroundColor: '#652D27',
    borderColor: '#652D27',
  },
  tabLabel: {
    fontWeight: '600',
    fontSize: 13,
  },
  tabLabelActive: {
    fontWeight: '700',
    color: '#FAF7EF',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  introBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF0DB',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(198, 154, 69, 0.4)',
    marginBottom: 16,
  },
  serviceCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EDE2CF',
    elevation: 2,
    shadowColor: '#652D27',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    alignItems: 'center',
  },
  cardIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FAF7EF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C69A45',
    marginRight: 14,
  },
  cardServiceIcon: {
    width: 30,
    height: 30,
  },
  cardDetails: {
    flex: 1,
  },
  cardTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  serviceTitle: {
    fontWeight: '700',
    fontSize: 14,
    flex: 1,
    marginRight: 8,
  },
  pricePill: {
    backgroundColor: '#FAF0DB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C69A45',
  },
  priceText: {
    fontWeight: '700',
    fontSize: 11,
  },
  serviceSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 8,
  },
  cardActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryBadge: {
    backgroundColor: '#FAF7EF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  bookNowButton: {
    backgroundColor: '#652D27',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  bookNowText: {
    fontWeight: '700',
    fontSize: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
});
