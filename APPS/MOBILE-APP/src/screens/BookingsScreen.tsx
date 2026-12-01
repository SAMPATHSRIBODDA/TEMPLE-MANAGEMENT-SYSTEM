import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { Skeleton } from '../components/Skeleton';
import { EmptyState } from '../components/EmptyState';
import { ms, vs } from '../utils/responsive';
import { apiFetch } from '../config/api';
import { useAuth } from '../contexts/AuthContext';
import { StandardHeader } from '../components/StandardHeader';
import { useBranding } from '../branding/brandingContext';

export const BookingsScreen = ({ navigation }: any) => {
  const { accessToken } = useAuth();
  const { branding } = useBranding();

  // Primary Section: 'tickets' (Darshan/Entry) or 'poojas' (Pooja Passes & Attendance) or 'functions' (Kalyana Mandapam)
  const [section, setSection] = useState<'tickets' | 'poojas' | 'functions'>('poojas');

  // Tickets State
  const [activeTab, setActiveTab] = useState<'Upcoming' | 'Completed' | 'Cancelled'>('Upcoming');
  const [bookings, setBookings] = useState<any[]>([]);

  // Pooja Bookings State
  const [poojaBookings, setPoojaBookings] = useState<any[]>([]);
  const [selectedPoojaPass, setSelectedPoojaPass] = useState<any | null>(null);
  const [isPassModalVisible, setIsPassModalVisible] = useState(false);

  // Standard Ticket Pass Modal State
  const [selectedTicketPass, setSelectedTicketPass] = useState<any | null>(null);
  const [isTicketModalVisible, setIsTicketModalVisible] = useState(false);

  // Function & Kalyana Mandapam Bookings State
  const [functionBookings, setFunctionBookings] = useState<any[]>([]);
  const [selectedFunctionPass, setSelectedFunctionPass] = useState<any | null>(null);
  const [isFunctionModalVisible, setIsFunctionModalVisible] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  const loadData = useCallback(async () => {
    setNetworkError(false);
    try {
      // 1. Fetch Standard Tickets
      const ticketRes = await apiFetch('/transactions/tickets', {}, accessToken);
      if (ticketRes?.success && Array.isArray(ticketRes.data)) {
        const mapped = ticketRes.data.map((t: any) => {
          const isPendingCash = t.status === 'pending_cash' || t.isPendingCash;
          return {
            id: t.ticketNumber || t._id,
            rawId: t._id,
            type: t.ticketType || t.categoryName || 'Darshan E-Pass',
            date: t.validForDate
              ? new Date(t.validForDate).toLocaleDateString()
              : new Date(t.createdAt).toLocaleDateString(),
            time: t.slotTime || 'Morning Slot',
            status:
              t.status === 'used'
                ? 'Completed'
                : t.status === 'cancelled'
                ? 'Cancelled'
                : isPendingCash
                ? 'Pending Cash'
                : 'Upcoming',
            isPendingCash,
            paymentMode: isPendingCash
              ? 'Cash at Counter'
              : t.bookingChannel === 'Counter POS'
              ? 'Counter Cash'
              : 'Online Gateway',
            paymentStatus: isPendingCash ? 'Cash Pending' : 'Paid',
            persons: (t.adultCount || 1) + (t.childCount || 0),
            price: t.amount || t.totalPrice || t.price || 0,
            qrCode: isPendingCash ? null : (t.qrCode || t.ticketNumber),
            qrImageData: isPendingCash ? null : t.qrImageData,
            description: t.description || '',
            templeName: t.templeName || branding?.name || 'TIRTHA Sanctuary',
          };
        });
        setBookings(mapped);
      }

      // 2. Fetch Pooja Subscriptions & Daily Passes
      const poojaRes = await apiFetch('/pooja-bookings/my-bookings', {}, accessToken);
      if (poojaRes?.success && Array.isArray(poojaRes.data)) {
        setPoojaBookings(poojaRes.data);
      }

      // 3. Fetch Function & Mandapam Bookings
      const funcRes = await apiFetch('/function-bookings', {}, accessToken);
      if (funcRes?.success && Array.isArray(funcRes.data)) {
        setFunctionBookings(funcRes.data);
      }
    } catch {
      setNetworkError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken, branding?.name]);

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('MainTabs');
    }
  };

  const filteredTickets = bookings.filter((b) => b.status === activeTab);

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title="My Passes & Bookings"
        subtitle={branding?.name || 'TIRTHA Sanctuary'}
        onBack={handleBack}
        rightIcon="refresh"
        onRightPress={onRefresh}
      />

      {/* Primary Section Switcher - Premium Segmented Capsule */}
      <View style={styles.segmentedContainer}>
        <TouchableOpacity
          style={[styles.segmentTab, section === 'poojas' && styles.segmentTabActive]}
          onPress={() => setSection('poojas')}
          activeOpacity={0.85}
        >
          <MaterialCommunityIcons
            name="candle"
            size={ms(14)}
            color={section === 'poojas' ? '#FAF7EF' : '#652D27'}
          />
          <Text
            variant="caption"
            style={[styles.segmentLabel, section === 'poojas' && styles.segmentLabelActive]}
            numberOfLines={1}
          >
            Poojas
          </Text>
          <View style={[styles.segmentBadge, section === 'poojas' && styles.segmentBadgeActive]}>
            <Text
              variant="caption"
              style={[styles.segmentBadgeText, section === 'poojas' && styles.segmentBadgeTextActive]}
            >
              {poojaBookings.length}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentTab, section === 'tickets' && styles.segmentTabActive]}
          onPress={() => setSection('tickets')}
          activeOpacity={0.85}
        >
          <MaterialCommunityIcons
            name="ticket-confirmation"
            size={ms(14)}
            color={section === 'tickets' ? '#FAF7EF' : '#652D27'}
          />
          <Text
            variant="caption"
            style={[styles.segmentLabel, section === 'tickets' && styles.segmentLabelActive]}
            numberOfLines={1}
          >
            Darshan
          </Text>
          <View style={[styles.segmentBadge, section === 'tickets' && styles.segmentBadgeActive]}>
            <Text
              variant="caption"
              style={[styles.segmentBadgeText, section === 'tickets' && styles.segmentBadgeTextActive]}
            >
              {bookings.length}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentTab, section === 'functions' && styles.segmentTabActive]}
          onPress={() => setSection('functions')}
          activeOpacity={0.85}
        >
          <MaterialCommunityIcons
            name="home-city"
            size={ms(14)}
            color={section === 'functions' ? '#FAF7EF' : '#652D27'}
          />
          <Text
            variant="caption"
            style={[styles.segmentLabel, section === 'functions' && styles.segmentLabelActive]}
            numberOfLines={1}
          >
            Halls
          </Text>
          <View style={[styles.segmentBadge, section === 'functions' && styles.segmentBadgeActive]}>
            <Text
              variant="caption"
              style={[styles.segmentBadgeText, section === 'functions' && styles.segmentBadgeTextActive]}
            >
              {functionBookings.length}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#652D27" />}
      >
        {/* SECTION 1: SACRED POOJA PASSES & DAILY ATTENDANCE */}
        {section === 'poojas' && (
          loading ? (
            <View style={{ gap: vs(12) }}>
              <Skeleton height={vs(150)} borderRadius={ms(16)} />
              <Skeleton height={vs(150)} borderRadius={ms(16)} />
            </View>
          ) : poojaBookings.length === 0 ? (
            <View style={styles.emptyWrap}>
              <EmptyState
                icon="hands-pray"
                title="No Pooja Bookings"
                subtitle="No active pooja or seva passes found."
                actionLabel="Book Pooja"
                onAction={() => navigation.navigate('PoojaBooking')}
              />
            </View>
          ) : (
            poojaBookings.map((pooja) => {
              const isPendingCash = pooja.bookingStatus === 'pending_cash' || pooja.paymentStatus === 'pending_counter_payment';
              const isCompletedToday = pooja.passStatus === 'completed_today';
              const isActiveToday = pooja.passStatus === 'active_today';
              const isUpcoming = pooja.passStatus === 'upcoming';

              return (
                <TouchableOpacity
                  key={pooja._id}
                  activeOpacity={0.9}
                  onPress={() => {
                    setSelectedPoojaPass(pooja);
                    setIsPassModalVisible(true);
                  }}
                  style={styles.poojaPassCard}
                >
                  {/* Card Header */}
                  <View style={styles.cardHeader}>
                    <View style={styles.cardEmblemCircle}>
                      <MaterialCommunityIcons name="candle" size={ms(18)} color="#C69A45" />
                    </View>
                    <View style={{ flex: 1, marginRight: ms(8) }}>
                      <Text variant="body1" style={styles.poojaNameText} numberOfLines={1}>
                        {pooja.poojaName}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: vs(2) }}>
                        <MaterialCommunityIcons name="temple-hindu" size={ms(12)} color="#C69A45" />
                        <Text variant="caption" style={styles.deitySubtext} numberOfLines={1}>
                          {pooja.deityName || 'Sanctum Sanctorum'}
                        </Text>
                      </View>
                    </View>

                    {/* Status Badge */}
                    <View
                      style={[
                        styles.badge,
                        isPendingCash
                          ? styles.badgeAmber
                          : isCompletedToday
                          ? styles.badgeEmerald
                          : isActiveToday
                          ? styles.badgeGreen
                          : isUpcoming
                          ? styles.badgeBlue
                          : styles.badgeGray,
                      ]}
                    >
                      <Text
                        variant="caption"
                        style={[
                          styles.badgeText,
                          isPendingCash
                            ? styles.badgeTextAmber
                            : isCompletedToday
                            ? styles.badgeTextEmerald
                            : isActiveToday
                            ? styles.badgeTextGreen
                            : isUpcoming
                            ? styles.badgeTextBlue
                            : styles.badgeTextGray,
                        ]}
                      >
                        {isPendingCash
                          ? '● CASH PENDING'
                          : isCompletedToday
                          ? 'COMPLETED TODAY ✓'
                          : isActiveToday
                          ? '● ACTIVE TODAY'
                          : isUpcoming
                          ? '● UPCOMING'
                          : '● COMPLETED'}
                      </Text>
                    </View>
                  </View>

                  {/* Payment Details Strip */}
                  <View style={styles.paymentInfoStrip}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <MaterialCommunityIcons
                        name={isPendingCash ? 'cash-clock' : 'check-decagram'}
                        size={ms(15)}
                        color={isPendingCash ? '#B25E00' : '#2E7D32'}
                      />
                      <Text variant="caption" style={{ marginLeft: ms(6), color: isPendingCash ? '#B25E00' : '#2E7D32', fontWeight: '700' }}>
                        Mode: {pooja.paymentMode || (isPendingCash ? 'Cash at Counter' : 'Online')}
                      </Text>
                    </View>
                    <Text variant="body2" style={{ fontWeight: 'bold', color: '#652D27' }}>
                      ₹{pooja.amount || 0}
                    </Text>
                  </View>

                  {/* Cash Notice if pending */}
                  {isPendingCash && (
                    <View style={styles.pendingCashBanner}>
                      <MaterialCommunityIcons name="alert-circle-outline" size={ms(16)} color="#B25E00" />
                      <Text variant="caption" style={styles.pendingCashText}>
                        Pay ₹{pooja.amount} at temple counter. Present code: <Text style={{ fontWeight: 'bold', color: '#652D27' }}>{pooja.uniqueBookingCode}</Text>
                      </Text>
                    </View>
                  )}

                  {/* Date Range & Progress */}
                  <View style={styles.progressRow}>
                    <View style={{ flex: 1, marginRight: ms(6) }}>
                      <Text variant="caption" style={{ color: '#49332C', opacity: 0.8 }}>
                        {pooja.duration} ({pooja.totalDays} Days)
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: vs(2) }}>
                        <MaterialCommunityIcons name="calendar-range" size={ms(14)} color="#652D27" />
                        <Text variant="caption" style={{ color: '#652D27', fontWeight: 'bold', marginLeft: ms(4) }}>
                          {new Date(pooja.startDate).toLocaleDateString()} — {new Date(pooja.endDate).toLocaleDateString()}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.attendancePill}>
                      <Text variant="caption" style={styles.attendancePillText}>
                        {pooja.attendedDays || 0}/{pooja.totalDays} Attended
                      </Text>
                    </View>
                  </View>

                  {/* Card Action Footer */}
                  <View style={styles.cardFooter}>
                    <View style={styles.codeTag}>
                      <MaterialCommunityIcons
                        name={isPendingCash ? 'receipt' : 'qrcode-scan'}
                        size={ms(14)}
                        color="#652D27"
                      />
                      <Text variant="caption" style={{ color: '#652D27', fontWeight: 'bold', marginLeft: ms(4), fontFamily: 'monospace' }}>
                        {pooja.uniqueBookingCode}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[styles.viewQrBtn, isPendingCash && { backgroundColor: '#B25E00' }]}
                      onPress={() => {
                        setSelectedPoojaPass(pooja);
                        setIsPassModalVisible(true);
                      }}
                    >
                      <Text variant="caption" style={styles.viewQrText}>
                        {isPendingCash
                          ? 'View Cash Voucher 📋'
                          : isCompletedToday
                          ? 'View Attendance ✓'
                          : 'View Pass QR →'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })
          )
        )}

        {/* SECTION 2: STANDARD DARSHAN / ENTRY TICKETS */}
        {section === 'tickets' && (
          <>
            {/* Filter Pills */}
            <View style={styles.tabContainer}>
              {(['Upcoming', 'Completed', 'Cancelled'] as const).map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <TouchableOpacity
                    key={tab}
                    style={[styles.tabBtn, isActive && styles.tabBtnActive]}
                    onPress={() => setActiveTab(tab)}
                  >
                    <Text
                      variant="body2"
                      style={{ fontWeight: isActive ? 'bold' : '600' }}
                      color={isActive ? '#FAF7EF' : '#49332C'}
                    >
                      {tab}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {filteredTickets.length === 0 ? (
              <View style={styles.emptyWrap}>
                <EmptyState
                  icon="ticket-outline"
                  title={`No ${activeTab} Tickets`}
                  subtitle="No passes found in this category."
                  actionLabel="Book Darshan"
                  onAction={() => navigation.navigate('DarshanBooking')}
                />
              </View>
            ) : (
              filteredTickets.map((b) => (
                <View key={b.id} style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View style={styles.cardEmblemCircle}>
                      <MaterialCommunityIcons name="ticket-confirmation-outline" size={ms(18)} color="#C69A45" />
                    </View>
                    <View style={{ flex: 1, marginRight: ms(8) }}>
                      <Text variant="body1" style={{ color: '#652D27', fontWeight: 'bold' }} numberOfLines={1}>
                        {b.type}
                      </Text>
                      <Text variant="caption" style={{ color: '#49332C', marginTop: vs(2) }}>
                        Ref: {b.id}
                      </Text>
                    </View>
                    <View style={[styles.badge, b.isPendingCash ? styles.badgeAmber : (b.status === 'Completed' ? styles.badgeEmerald : styles.badgeGreen)]}>
                      <Text variant="caption" style={[styles.badgeText, b.isPendingCash ? styles.badgeTextAmber : (b.status === 'Completed' ? styles.badgeTextEmerald : styles.badgeTextGreen)]}>
                        {b.isPendingCash ? '● CASH PENDING' : (b.status === 'Completed' ? 'COMPLETED' : '● PAID')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  {/* Payment Details Strip */}
                  <View style={styles.paymentInfoStrip}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <MaterialCommunityIcons
                        name={b.isPendingCash ? 'cash-clock' : 'check-decagram'}
                        size={ms(14)}
                        color={b.isPendingCash ? '#B25E00' : '#2E7D32'}
                      />
                      <Text variant="caption" style={{ marginLeft: ms(6), color: b.isPendingCash ? '#B25E00' : '#2E7D32', fontWeight: '700' }}>
                        Payment: {b.paymentMode} ({b.paymentStatus})
                      </Text>
                    </View>
                    <Text variant="body2" style={{ fontWeight: 'bold', color: '#652D27' }}>
                      {b.price === 0 ? 'FREE' : `₹${b.price}`}
                    </Text>
                  </View>

                  {/* Details Row with 3 Columns */}
                  <View style={styles.detailsRow}>
                    <View style={styles.detailItem}>
                      <MaterialCommunityIcons name="calendar-range" size={ms(14)} color="#C69A45" />
                      <Text variant="caption" style={{ color: '#49332C', marginLeft: ms(4) }}>
                        {b.date}
                      </Text>
                    </View>
                    <View style={styles.detailItem}>
                      <MaterialCommunityIcons name="clock-outline" size={ms(14)} color="#C69A45" />
                      <Text variant="caption" style={{ color: '#49332C', marginLeft: ms(4) }}>
                        {b.time}
                      </Text>
                    </View>
                    <View style={styles.detailItem}>
                      <MaterialCommunityIcons name="account-group" size={ms(14)} color="#652D27" />
                      <Text variant="caption" style={{ color: '#652D27', marginLeft: ms(4), fontWeight: 'bold' }}>
                        {b.persons || 1} Devotee{b.persons > 1 ? 's' : ''}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.cardFooter, { marginTop: vs(8), paddingTop: vs(8), borderTopWidth: 1, borderTopColor: '#EDE2CF' }]}>
                    <View style={styles.codeTag}>
                      <MaterialCommunityIcons
                        name={b.isPendingCash ? 'cash-clock' : 'qrcode-scan'}
                        size={ms(14)}
                        color={b.isPendingCash ? '#B25E00' : '#652D27'}
                      />
                      <Text variant="caption" style={{ color: b.isPendingCash ? '#B25E00' : '#652D27', fontWeight: 'bold', marginLeft: ms(4) }}>
                        {b.isPendingCash ? 'Cash Voucher' : (b.status === 'Completed' ? 'Scanned & Admitted' : 'Verified QR Pass')}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[styles.viewQrBtn, b.isPendingCash && { backgroundColor: '#B25E00' }]}
                      onPress={() => {
                        setSelectedTicketPass(b);
                        setIsTicketModalVisible(true);
                      }}
                    >
                      <Text variant="caption" style={styles.viewQrText}>
                        {b.isPendingCash
                          ? 'View Cash Voucher 📋'
                          : b.status === 'Completed'
                          ? 'View Details ✓'
                          : 'View Pass QR →'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {/* SECTION 3: KALYANA MANDAPAMS & VENUE RESERVATIONS */}
        {section === 'functions' && (
          <>
            {functionBookings.length === 0 ? (
              <View style={styles.emptyWrap}>
                <EmptyState
                  icon="home-city-outline"
                  title="No Hall Bookings"
                  subtitle="No function or mandapam reservations found."
                  actionLabel="Book Mandapam"
                  onAction={() => navigation.navigate('FunctionBooking')}
                />
              </View>
            ) : (
              functionBookings.map((fb) => {
                const isPendingCash = fb.paymentStatus === 'pending_cash' || fb.bookingStatus === 'pending_cash';
                const isFullyPaid = fb.paymentStatus === 'fully_paid';

                return (
                  <View key={fb._id} style={styles.card}>
                    <View style={styles.cardHeader}>
                      <View style={styles.cardEmblemCircle}>
                        <MaterialCommunityIcons name="home-city" size={ms(18)} color="#C69A45" />
                      </View>
                      <View style={{ flex: 1, marginRight: ms(8) }}>
                        <Text variant="body1" style={{ color: '#652D27', fontWeight: 'bold' }} numberOfLines={1}>
                          {fb.eventType}
                        </Text>
                        <Text variant="caption" style={{ color: '#49332C', marginTop: vs(2) }}>
                          Ref: {fb.bookingNumber} • {fb.primaryPersons}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.badge,
                          isPendingCash
                            ? styles.badgeAmber
                            : isFullyPaid
                            ? styles.badgeEmerald
                            : styles.badgeGreen,
                        ]}
                      >
                        <Text
                          variant="caption"
                          style={[
                            styles.badgeText,
                            isPendingCash
                              ? styles.badgeTextAmber
                              : isFullyPaid
                              ? styles.badgeTextEmerald
                              : styles.badgeTextGreen,
                          ]}
                        >
                          {isPendingCash
                            ? '● CASH PENDING'
                            : isFullyPaid
                            ? '● FULLY PAID'
                            : '● ADVANCE PAID'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.divider} />

                    {/* Venue & Slot Details Box */}
                    <View style={{ backgroundColor: '#FAF7EF', padding: ms(10), borderRadius: ms(10), borderWidth: 1, borderColor: '#EDE2CF', marginBottom: vs(8) }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: vs(4) }}>
                        <MaterialCommunityIcons name="map-marker-radius" size={ms(15)} color="#652D27" />
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#652D27', marginLeft: ms(6), flex: 1 }}>
                          {fb.venueName}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <MaterialCommunityIcons name="calendar-clock" size={ms(14)} color="#C69A45" />
                        <Text variant="caption" style={{ color: '#49332C', marginLeft: ms(6) }}>
                          {new Date(fb.startDate).toLocaleDateString()} • {fb.slotTimings}
                        </Text>
                      </View>
                    </View>

                    {/* Financial Strip */}
                    <View style={styles.paymentInfoStrip}>
                      <View style={{ flex: 1 }}>
                        <Text variant="caption" style={{ color: '#49332C', fontWeight: '600' }}>
                          Rent: ₹{fb.totalAmount?.toLocaleString('en-IN')}
                        </Text>
                        <Text variant="caption" style={{ color: isPendingCash ? '#B25E00' : '#2E7D32', fontWeight: 'bold', marginTop: vs(2) }}>
                          Adv: {isPendingCash ? 'Pending at Counter' : `₹${fb.advancePaid?.toLocaleString('en-IN')}`}
                          {fb.balanceDue > 0 && !isPendingCash ? ` | Due: ₹${fb.balanceDue?.toLocaleString('en-IN')}` : ''}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text variant="caption" style={{ color: isPendingCash ? '#B25E00' : '#2E7D32', fontWeight: 'bold' }}>
                          {fb.paymentMode || (isPendingCash ? 'Cash at Counter' : 'Online')}
                        </Text>
                        <Text variant="caption" style={{ color: '#666', fontSize: ms(10) }}>
                          {isPendingCash ? 'Cashier Settle Required' : 'Payment Verified'}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.cardFooter, { marginTop: vs(8), paddingTop: vs(8), borderTopWidth: 1, borderTopColor: '#EDE2CF' }]}>
                      <View style={styles.codeTag}>
                        <MaterialCommunityIcons
                          name={isPendingCash ? 'cash-clock' : 'qrcode-scan'}
                          size={ms(14)}
                          color={isPendingCash ? '#B25E00' : '#652D27'}
                        />
                        <Text variant="caption" style={{ color: isPendingCash ? '#B25E00' : '#652D27', fontWeight: 'bold', marginLeft: ms(4) }}>
                          {isPendingCash ? 'Advance Cash Pending' : (isFullyPaid ? 'Confirmed Pass' : 'Advance Confirmed')}
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={[styles.viewQrBtn, isPendingCash && { backgroundColor: '#B25E00' }]}
                        onPress={() => {
                          setSelectedFunctionPass(fb);
                          setIsFunctionModalVisible(true);
                        }}
                      >
                        <Text variant="caption" style={styles.viewQrText}>
                          {isPendingCash ? 'View Cash Voucher 📋' : 'View Pass QR →'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </>
        )}
      </ScrollView>

      {/* STANDARD TICKET QR MODAL */}
      {selectedTicketPass && (
        <Modal
          visible={isTicketModalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setIsTicketModalVisible(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text variant="h3" style={{ color: '#FAF7EF', fontWeight: 'bold' }} numberOfLines={1}>
                    {selectedTicketPass.type}
                  </Text>
                  <Text variant="caption" style={{ color: '#C69A45' }}>
                    {selectedTicketPass.persons || 1} Devotee{selectedTicketPass.persons > 1 ? 's' : ''} • {selectedTicketPass.time}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setIsTicketModalVisible(false)} style={styles.closeBtn}>
                  <MaterialCommunityIcons name="close" size={ms(20)} color="#FAF7EF" />
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={{ padding: ms(16), alignItems: 'center' }}>
                {selectedTicketPass.isPendingCash ? (
                  /* STRICT NO-QR CASH VOUCHER */
                  <View style={styles.modalCashCard}>
                    <MaterialCommunityIcons name="cash-clock" size={ms(44)} color="#B25E00" />
                    <Text variant="h3" color="#B25E00" style={{ fontWeight: 'bold', marginTop: vs(8), textAlign: 'center' }}>
                      Cash Payment Pending at Counter
                    </Text>
                    <Text variant="caption" color="#49332C" style={{ textAlign: 'center', marginTop: vs(4) }}>
                      Please visit the temple billing counter to make payment and receive your digital entry pass.
                    </Text>

                    <View style={styles.modalCodeBox}>
                      <Text variant="caption" style={{ color: '#49332C', opacity: 0.8, fontWeight: '600' }}>
                        BOOKING REFERENCE CODE
                      </Text>
                      <Text variant="h2" style={{ color: '#652D27', fontWeight: 'bold', letterSpacing: 1.5, marginTop: vs(2) }}>
                        {selectedTicketPass.id}
                      </Text>
                    </View>

                    <View style={{ marginTop: vs(12), width: '100%', padding: ms(10), backgroundColor: '#FAF7EF', borderRadius: ms(8), borderWidth: 1, borderColor: '#EDE2CF' }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: vs(4) }}>
                        <Text variant="caption" color="#49332C">Pass Tier:</Text>
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#652D27' }}>{selectedTicketPass.type}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: vs(4) }}>
                        <Text variant="caption" color="#49332C">Devotees:</Text>
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#652D27' }}>{selectedTicketPass.persons} Persons</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: vs(4) }}>
                        <Text variant="caption" color="#49332C">Payable Amount:</Text>
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#652D27' }}>₹{selectedTicketPass.price}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: vs(4) }}>
                        <Text variant="caption" color="#49332C">Payment Mode:</Text>
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#B25E00' }}>Cash at Counter</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text variant="caption" color="#49332C">Status:</Text>
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#B25E00' }}>● Cash Pending</Text>
                      </View>
                    </View>

                    <Text variant="caption" color="#888888" style={{ textAlign: 'center', marginTop: vs(10), fontStyle: 'italic' }}>
                      * Scannable QR barcode unlocks automatically once the cashier records your cash payment at the counter.
                    </Text>
                  </View>
                ) : (
                  /* VERIFIED PAID TICKET PASS */
                  <>
                    <View style={[styles.activePill, { backgroundColor: selectedTicketPass.status === 'Completed' ? '#E8F5E9' : '#E8F5E9' }]}>
                      <MaterialCommunityIcons
                        name={selectedTicketPass.status === 'Completed' ? 'check-circle' : 'check-decagram'}
                        size={ms(16)}
                        color="#2E7D32"
                      />
                      <Text
                        variant="caption"
                        style={{
                          fontWeight: 'bold',
                          marginLeft: ms(4),
                          color: '#2E7D32',
                        }}
                      >
                        {selectedTicketPass.status === 'Completed'
                          ? 'Admitted • QR Expired'
                          : 'PAID • Valid for 24 Hours on ' + selectedTicketPass.date}
                      </Text>
                    </View>

                    <View style={[styles.qrImageBorder, { marginVertical: vs(12) }]}>
                      <Image
                        source={{
                          uri:
                            selectedTicketPass.qrImageData ||
                            `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
                              selectedTicketPass.qrCode || selectedTicketPass.id
                            )}`,
                        }}
                        style={styles.qrImage}
                      />
                    </View>

                    <Text variant="body2" style={{ fontWeight: 'bold', color: '#652D27', textAlign: 'center' }}>
                      {selectedTicketPass.persons} Devotee{selectedTicketPass.persons > 1 ? 's' : ''} Included
                    </Text>

                    <Text variant="caption" style={{ color: '#49332C', textAlign: 'center', marginTop: vs(4) }}>
                      Slot: {selectedTicketPass.time} | Ref: {selectedTicketPass.id}
                    </Text>

                    <View style={{ marginTop: vs(12), padding: ms(10), backgroundColor: '#FAF7EF', borderRadius: ms(8), width: '100%', borderWidth: 1, borderColor: '#EDE2CF' }}>
                      <Text variant="caption" style={{ color: '#49332C', textAlign: 'center' }}>
                        Show this barcode at the sanctum entry gate. Temple staff will scan it for admission.
                      </Text>
                    </View>
                  </>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* FUNCTION & KALYANA MANDAPAM CONFIRMATION PASS MODAL */}
      {selectedFunctionPass && (
        <Modal
          visible={isFunctionModalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setIsFunctionModalVisible(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text variant="h3" style={{ color: '#FAF7EF', fontWeight: 'bold' }} numberOfLines={1}>
                    {selectedFunctionPass.eventType}
                  </Text>
                  <Text variant="caption" style={{ color: '#C69A45' }}>
                    {selectedFunctionPass.venueName} • {selectedFunctionPass.bookingNumber}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setIsFunctionModalVisible(false)} style={styles.closeBtn}>
                  <MaterialCommunityIcons name="close" size={ms(20)} color="#FAF7EF" />
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={{ padding: ms(16), alignItems: 'center' }}>
                {selectedFunctionPass.paymentStatus === 'pending_cash' || selectedFunctionPass.bookingStatus === 'pending_cash' ? (
                  /* STRICT NO-QR CASH VOUCHER */
                  <View style={styles.modalCashCard}>
                    <MaterialCommunityIcons name="cash-clock" size={ms(44)} color="#B25E00" />
                    <Text variant="h3" color="#B25E00" style={{ fontWeight: 'bold', marginTop: vs(8), textAlign: 'center' }}>
                      Advance Payment Pending at Office
                    </Text>
                    <Text variant="caption" color="#49332C" style={{ textAlign: 'center', marginTop: vs(4) }}>
                      Please submit the booking advance at the temple administrative counter to confirm your reservation.
                    </Text>

                    <View style={styles.modalCodeBox}>
                      <Text variant="caption" style={{ color: '#49332C', opacity: 0.8, fontWeight: '600' }}>
                        VENUE RESERVATION CODE
                      </Text>
                      <Text variant="h2" style={{ color: '#652D27', fontWeight: 'bold', letterSpacing: 1.5, marginTop: vs(2) }}>
                        {selectedFunctionPass.bookingNumber}
                      </Text>
                    </View>

                    <View style={{ marginTop: vs(12), width: '100%', padding: ms(10), backgroundColor: '#FAF7EF', borderRadius: ms(8), borderWidth: 1, borderColor: '#EDE2CF' }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: vs(4) }}>
                        <Text variant="caption" color="#49332C">Venue:</Text>
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#652D27' }}>{selectedFunctionPass.venueName}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: vs(4) }}>
                        <Text variant="caption" color="#49332C">Total Rent:</Text>
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#652D27' }}>₹{selectedFunctionPass.totalAmount?.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: vs(4) }}>
                        <Text variant="caption" color="#49332C">Payment Mode:</Text>
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#B25E00' }}>Cash at Temple Counter</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text variant="caption" color="#49332C">Payment Status:</Text>
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#B25E00' }}>● Advance Cash Pending</Text>
                      </View>
                    </View>

                    <Text variant="caption" color="#888888" style={{ textAlign: 'center', marginTop: vs(10), fontStyle: 'italic' }}>
                      * Digital venue pass and QR code will unlock automatically once counter staff confirms your cash deposit.
                    </Text>
                  </View>
                ) : (
                  /* VERIFIED PAID VENUE PASS */
                  <>
                    <View style={[styles.activePill, { backgroundColor: selectedFunctionPass.paymentStatus === 'fully_paid' ? '#E8F5E9' : '#E8F5E9' }]}>
                      <MaterialCommunityIcons
                        name={selectedFunctionPass.paymentStatus === 'fully_paid' ? 'check-circle' : 'check-decagram'}
                        size={ms(16)}
                        color="#2E7D32"
                      />
                      <Text
                        variant="caption"
                        style={{
                          fontWeight: 'bold',
                          marginLeft: ms(4),
                          color: '#2E7D32',
                        }}
                      >
                        {selectedFunctionPass.paymentStatus === 'fully_paid'
                          ? 'PAID • Reservation Confirmed'
                          : `Advance Paid • Balance Due ₹${selectedFunctionPass.balanceDue?.toLocaleString('en-IN')}`}
                      </Text>
                    </View>

                    {/* QR Code */}
                    {selectedFunctionPass.qrCodeData ? (
                      <View style={[styles.qrImageBorder, { marginVertical: vs(12) }]}>
                        <Image
                          source={{ uri: selectedFunctionPass.qrCodeData }}
                          style={styles.qrImage}
                        />
                      </View>
                    ) : null}

                    <Text variant="body2" style={{ fontWeight: 'bold', color: '#652D27', textAlign: 'center' }}>
                      {selectedFunctionPass.primaryPersons}
                    </Text>

                    <Text variant="caption" style={{ color: '#49332C', textAlign: 'center', marginTop: vs(4) }}>
                      Date: {new Date(selectedFunctionPass.startDate).toLocaleDateString()} | Slot: {selectedFunctionPass.slotTimings}
                    </Text>

                    {/* Financial Summary */}
                    <View style={{ marginTop: vs(12), padding: ms(12), backgroundColor: '#FAF7EF', borderRadius: ms(8), width: '100%', borderWidth: 1, borderColor: '#EDE2CF' }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: vs(2) }}>
                        <Text variant="caption" style={{ color: '#49332C' }}>Total Hall Rent:</Text>
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#49332C' }}>₹{selectedFunctionPass.totalAmount?.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: vs(2) }}>
                        <Text variant="caption" style={{ color: '#2E7D32', fontWeight: 'bold' }}>Advance Paid ({selectedFunctionPass.paymentMode}):</Text>
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#2E7D32' }}>₹{selectedFunctionPass.advancePaid?.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#EDE2CF', paddingTop: vs(4), marginTop: vs(2) }}>
                        <Text variant="caption" style={{ color: '#652D27', fontWeight: 'bold' }}>Remaining Balance Due:</Text>
                        <Text variant="caption" style={{ fontWeight: 'bold', color: '#652D27' }}>₹{selectedFunctionPass.balanceDue?.toLocaleString('en-IN')}</Text>
                      </View>
                    </View>

                    <View style={{ marginTop: vs(10), padding: ms(8), backgroundColor: '#FFF8E1', borderRadius: ms(8), width: '100%' }}>
                      <Text variant="caption" style={{ color: '#B25E00', textAlign: 'center' }}>
                        * Present this voucher at the temple administrative office on your event date.
                      </Text>
                    </View>
                  </>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* DYNAMIC DAILY QR ATTENDANCE PASS MODAL */}
      {selectedPoojaPass && (
        <Modal
          visible={isPassModalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setIsPassModalVisible(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalContainer}>
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text variant="h3" style={{ color: '#FAF7EF', fontWeight: 'bold' }} numberOfLines={1}>
                    {selectedPoojaPass.poojaName}
                  </Text>
                  <Text variant="caption" style={{ color: '#C69A45' }}>
                    🏛️ {selectedPoojaPass.deityName || 'Sanctum Sanctorum'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setIsPassModalVisible(false)} style={styles.closeBtn}>
                  <MaterialCommunityIcons name="close" size={ms(20)} color="#FAF7EF" />
                </TouchableOpacity>
              </View>

              {/* Modal Content */}
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalBody}>
                {/* Pending Cash State */}
                {selectedPoojaPass.bookingStatus === 'pending_cash' ? (
                  <View style={styles.modalCashCard}>
                    <MaterialCommunityIcons name="cash-register" size={ms(48)} color="#B25E00" />
                    <Text variant="h3" color="#B25E00" style={{ fontWeight: 'bold', marginTop: vs(8) }}>
                      Payment Pending at Temple Counter
                    </Text>
                    <Text variant="body2" color="#652D27" style={{ textAlign: 'center', marginTop: vs(6) }}>
                      Please visit the temple counter and submit cash <Text variant="body2" style={{ fontWeight: 'bold' }}>₹{selectedPoojaPass.amount}</Text>.
                    </Text>

                    <View style={styles.modalCodeBox}>
                      <Text variant="caption" style={{ color: '#49332C', opacity: 0.7 }}>
                        QUOTE THIS REFERENCE CODE:
                      </Text>
                      <Text variant="h2" style={{ color: '#652D27', fontWeight: 'bold', letterSpacing: 1.5 }}>
                        {selectedPoojaPass.uniqueBookingCode}
                      </Text>
                    </View>

                    <Text variant="caption" color="#49332C" style={{ textAlign: 'center', marginTop: vs(10) }}>
                      Once counter cashier confirms receipt, your daily dynamic QR will unlock automatically.
                    </Text>
                  </View>
                ) : (
                  /* Confirmed Dynamic Daily Pass */
                  <View style={styles.qrPassContainer}>
                    {selectedPoojaPass.passStatus === 'completed_today' ? (
                      /* COMPLETED TODAY BADGE & EXPIRED QR */
                      <View style={styles.completedTodayBox}>
                        <View style={styles.completedIconCircle}>
                          <MaterialCommunityIcons name="check-all" size={ms(50)} color="#2E7D32" />
                        </View>
                        <Text variant="h2" style={styles.completedTodayTitle}>
                          COMPLETED TODAY ✓
                        </Text>
                        <Text variant="body2" style={styles.completedTodayTime}>
                          Attendance verified at {selectedPoojaPass.todaySlot?.attendedAt ? new Date(selectedPoojaPass.todaySlot.attendedAt).toLocaleTimeString() : 'Sanctum Entrance'}
                        </Text>
                        <View style={styles.expiredNotice}>
                          <Text variant="caption" style={styles.expiredNoticeText}>
                            Today's dynamic QR code has expired and fulfilled. Your fresh pass for Day {(selectedPoojaPass.attendedDays || 0) + 1} will be active tomorrow morning.
                          </Text>
                        </View>
                      </View>
                    ) : selectedPoojaPass.canShowQr ? (
                      /* ACTIVE DYNAMIC QR CODE FOR TODAY */
                      <View style={styles.activeQrBox}>
                        <View style={styles.activePill}>
                          <View style={styles.pulseDot} />
                          <Text variant="caption" style={styles.activePillText}>
                            Active Daily Pass — Day {selectedPoojaPass.todaySlot?.dayNumber || 1} of {selectedPoojaPass.totalDays}
                          </Text>
                        </View>

                        <View style={styles.qrImageBorder}>
                          <Image
                            source={{
                              uri:
                                selectedPoojaPass.activeQrImageData ||
                                `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(selectedPoojaPass.activeQrCode)}`,
                            }}
                            style={styles.qrImage}
                          />
                        </View>

                        <Text variant="caption" style={styles.qrInstruction}>
                          Scan this dynamic pass at the temple counter with hardware scanner or camera.
                        </Text>

                        <View style={styles.uniqueCodePill}>
                          <Text variant="caption" style={{ color: '#652D27', fontWeight: 'bold' }}>
                            Verification Code: {selectedPoojaPass.uniqueBookingCode}
                          </Text>
                        </View>
                      </View>
                    ) : (
                      /* UPCOMING OR EXPIRED PASS */
                      <View style={styles.upcomingBox}>
                        <MaterialCommunityIcons name="calendar-clock" size={ms(44)} color="#2B5B84" />
                        <Text variant="h3" color="#2B5B84" style={{ fontWeight: 'bold', marginTop: vs(8) }}>
                          {new Date(selectedPoojaPass.startDate) > new Date()
                            ? 'Pass Activates on Start Date'
                            : 'All Days Completed'}
                        </Text>
                        <Text variant="caption" color="#49332C" style={{ textAlign: 'center', marginTop: vs(4) }}>
                          Valid: {new Date(selectedPoojaPass.startDate).toLocaleDateString()} to {new Date(selectedPoojaPass.endDate).toLocaleDateString()}
                        </Text>
                      </View>
                    )}

                    {/* Attendance Calendar Breakdown */}
                    <View style={styles.calendarSection}>
                      <Text variant="body2" style={styles.calendarHeading}>
                        Attendance Calendar & Ritual Timeline
                      </Text>

                      <View style={{ gap: vs(8), marginTop: vs(8) }}>
                        {selectedPoojaPass.dailyAttendance?.map((day: any) => {
                          const isAttended = day.status === 'attended';
                          const isToday = day.date === selectedPoojaPass.todayDate;

                          return (
                            <View
                              key={day.dayNumber}
                              style={[
                                styles.calendarDayRow,
                                isAttended && styles.calendarDayAttended,
                                isToday && !isAttended && styles.calendarDayToday,
                              ]}
                            >
                              <View
                                style={[
                                  styles.dayBadge,
                                  isAttended ? styles.dayBadgeAttended : styles.dayBadgePending,
                                ]}
                              >
                                <Text
                                  variant="caption"
                                  style={{ color: '#FAF7EF', fontWeight: 'bold' }}
                                >
                                  D{day.dayNumber}
                                </Text>
                              </View>

                              <View style={{ flex: 1, marginLeft: ms(10) }}>
                                <Text variant="body2" style={{ fontWeight: 'bold', color: '#49332C' }}>
                                  {day.ritualName}
                                </Text>
                                <Text variant="caption" style={{ color: '#666', marginTop: vs(1) }}>
                                  Date: {day.date} • {day.startTime || '06:00 AM'}
                                </Text>
                              </View>

                              {isAttended ? (
                                <View style={styles.attendedStamp}>
                                  <MaterialCommunityIcons name="check-circle" size={ms(16)} color="#2E7D32" />
                                  <Text variant="caption" style={{ color: '#2E7D32', fontWeight: 'bold', marginLeft: ms(2) }}>
                                    Attended
                                  </Text>
                                </View>
                              ) : isToday ? (
                                <View style={styles.todayStamp}>
                                  <Text variant="caption" style={{ color: '#B25E00', fontWeight: 'bold' }}>
                                    Today
                                  </Text>
                                </View>
                              ) : (
                                <Text variant="caption" style={{ color: '#888' }}>
                                  Scheduled
                                </Text>
                              )}
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    backgroundColor: '#652D27',
    paddingHorizontal: ms(16),
    paddingVertical: vs(12),
    borderBottomWidth: 1,
    borderBottomColor: '#C69A45',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: ms(6),
    backgroundColor: '#49332C',
    borderRadius: ms(8),
    marginRight: ms(8),
  },
  refreshBtn: {
    padding: ms(6),
  },
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3EDE2',
    marginHorizontal: ms(12),
    marginVertical: vs(8),
    padding: ms(4),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#E6DAC7',
    gap: ms(4),
  },
  segmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: vs(8),
    paddingHorizontal: ms(4),
    borderRadius: ms(9),
    backgroundColor: 'transparent',
    gap: ms(4),
  },
  segmentTabActive: {
    backgroundColor: '#652D27',
    shadowColor: '#652D27',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 3,
    elevation: 3,
  },
  segmentLabel: {
    color: '#49332C',
    fontWeight: '700',
    fontSize: ms(11),
  },
  segmentLabelActive: {
    color: '#FAF7EF',
    fontWeight: 'bold',
  },
  segmentBadge: {
    backgroundColor: '#E6DAC7',
    paddingHorizontal: ms(5),
    paddingVertical: vs(1),
    borderRadius: ms(8),
    minWidth: ms(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBadgeActive: {
    backgroundColor: '#823B33',
  },
  segmentBadgeText: {
    color: '#652D27',
    fontWeight: 'bold',
    fontSize: ms(10),
  },
  segmentBadgeTextActive: {
    color: '#FAF7EF',
    fontWeight: 'bold',
  },
  scrollContent: {
    padding: ms(14),
    paddingBottom: vs(80),
  },
  poojaPassCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
    padding: ms(14),
    marginBottom: vs(12),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardEmblemCircle: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ms(10),
  },
  codeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF7EF',
    paddingHorizontal: ms(8),
    paddingVertical: vs(3),
    borderRadius: ms(6),
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  poojaNameText: {
    color: '#49332C',
    fontWeight: 'bold',
  },
  deitySubtext: {
    color: '#C69A45',
    fontWeight: '600',
    marginTop: vs(2),
  },
  badge: {
    paddingHorizontal: ms(8),
    paddingVertical: vs(3),
    borderRadius: ms(12),
  },
  badgeAmber: { backgroundColor: '#FFF7E6', borderWidth: 1, borderColor: '#E5C07B' },
  badgeEmerald: { backgroundColor: '#E8F5E9', borderWidth: 1, borderColor: '#81C784' },
  badgeGreen: { backgroundColor: '#E8F5E9', borderWidth: 1, borderColor: '#A5D6A7' },
  badgeBlue: { backgroundColor: '#EBF3FA', borderWidth: 1, borderColor: '#90CAF9' },
  badgeGray: { backgroundColor: '#F5F5F5', borderWidth: 1, borderColor: '#DDD' },
  badgeText: { fontWeight: 'bold', fontSize: ms(9) },
  badgeTextAmber: { color: '#B25E00' },
  badgeTextEmerald: { color: '#2E7D32' },
  badgeTextGreen: { color: '#2E7D32' },
  badgeTextBlue: { color: '#2B5B84' },
  badgeTextGray: { color: '#666' },
  pendingCashBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7E6',
    borderWidth: 1,
    borderColor: '#E5C07B',
    padding: ms(8),
    borderRadius: ms(8),
    marginTop: vs(8),
  },
  pendingCashText: {
    color: '#652D27',
    marginLeft: ms(6),
    flex: 1,
  },
  paymentInfoStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FAF7EF',
    paddingHorizontal: ms(8),
    paddingVertical: vs(5),
    borderRadius: ms(6),
    marginTop: vs(8),
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: vs(10),
  },
  attendancePill: {
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#C69A45',
    paddingHorizontal: ms(8),
    paddingVertical: vs(3),
    borderRadius: ms(8),
  },
  attendancePillText: {
    color: '#652D27',
    fontWeight: 'bold',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: vs(10),
    paddingTop: vs(8),
    borderTopWidth: 1,
    borderTopColor: '#EDE2CF',
  },
  viewQrBtn: {
    backgroundColor: '#652D27',
    paddingHorizontal: ms(12),
    paddingVertical: vs(4),
    borderRadius: ms(6),
  },
  viewQrText: {
    color: '#FAF7EF',
    fontWeight: 'bold',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: vs(40),
  },
  bookNowBtn: {
    backgroundColor: '#652D27',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(18),
    paddingVertical: vs(10),
    borderRadius: ms(10),
    marginTop: vs(16),
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#EDE2CF',
    padding: ms(3),
    borderRadius: ms(10),
    marginBottom: vs(14),
    borderWidth: 1,
    borderColor: '#DFD3BE',
  },
  tabBtn: {
    flex: 1,
    paddingVertical: vs(8),
    borderRadius: ms(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#652D27',
    shadowColor: '#652D27',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 2,
    elevation: 2,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: ms(14),
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    marginBottom: vs(12),
  },
  divider: {
    height: 1,
    backgroundColor: '#EDE2CF',
    marginVertical: vs(8),
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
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
    maxHeight: '92%',
    minHeight: '60%',
    overflow: 'hidden',
  },
  modalHeader: {
    backgroundColor: '#652D27',
    paddingHorizontal: ms(16),
    paddingVertical: vs(12),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    padding: ms(4),
  },
  modalBody: {
    padding: ms(16),
    paddingBottom: vs(40),
  },
  modalCashCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5C07B',
    borderRadius: ms(16),
    padding: ms(20),
    alignItems: 'center',
  },
  modalCodeBox: {
    backgroundColor: '#FFF7E6',
    borderWidth: 1,
    borderColor: '#E5C07B',
    borderRadius: ms(10),
    padding: ms(12),
    alignItems: 'center',
    marginTop: vs(14),
    width: '100%',
  },
  qrPassContainer: {
    gap: vs(14),
  },
  completedTodayBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#2E7D32',
    borderRadius: ms(16),
    padding: ms(20),
    alignItems: 'center',
  },
  completedIconCircle: {
    width: ms(80),
    height: ms(80),
    borderRadius: ms(40),
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(10),
  },
  completedTodayTitle: {
    color: '#2E7D32',
    fontWeight: 'bold',
  },
  completedTodayTime: {
    color: '#49332C',
    marginTop: vs(4),
  },
  expiredNotice: {
    backgroundColor: '#E8F5E9',
    padding: ms(10),
    borderRadius: ms(8),
    marginTop: vs(12),
  },
  expiredNoticeText: {
    color: '#2E7D32',
    textAlign: 'center',
  },
  activeQrBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
    borderRadius: ms(16),
    padding: ms(18),
    alignItems: 'center',
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: ms(10),
    paddingVertical: vs(4),
    borderRadius: ms(12),
    marginBottom: vs(12),
  },
  pulseDot: {
    width: ms(8),
    height: ms(8),
    borderRadius: ms(4),
    backgroundColor: '#2E7D32',
    marginRight: ms(6),
  },
  activePillText: {
    color: '#2E7D32',
    fontWeight: 'bold',
  },
  qrImageBorder: {
    padding: ms(8),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  qrImage: {
    width: ms(170),
    height: ms(170),
  },
  qrInstruction: {
    color: '#666',
    textAlign: 'center',
    marginTop: vs(10),
    maxWidth: ms(220),
  },
  uniqueCodePill: {
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#C69A45',
    paddingHorizontal: ms(12),
    paddingVertical: vs(5),
    borderRadius: ms(8),
    marginTop: vs(10),
  },
  upcomingBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    borderRadius: ms(16),
    padding: ms(20),
    alignItems: 'center',
  },
  calendarSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    padding: ms(14),
  },
  calendarHeading: {
    color: '#652D27',
    fontWeight: 'bold',
  },
  calendarDayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ms(10),
    borderRadius: ms(10),
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  calendarDayAttended: {
    backgroundColor: '#E8F5E9',
    borderColor: '#A5D6A7',
  },
  calendarDayToday: {
    borderColor: '#B25E00',
    backgroundColor: '#FFF8F0',
  },
  dayBadge: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBadgeAttended: {
    backgroundColor: '#2E7D32',
  },
  dayBadgePending: {
    backgroundColor: '#652D27',
  },
  attendedStamp: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  todayStamp: {
    backgroundColor: '#FFE0B2',
    paddingHorizontal: ms(6),
    paddingVertical: vs(2),
    borderRadius: ms(6),
  },
});
