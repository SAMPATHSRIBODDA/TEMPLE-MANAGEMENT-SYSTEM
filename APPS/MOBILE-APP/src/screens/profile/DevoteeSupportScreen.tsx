import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { EmptyState } from '../../components/EmptyState';
import { ms, vs } from '../../utils/responsive';
import { StandardHeader } from '../../components/StandardHeader';
import { useAuth } from '../../contexts/AuthContext';
import { useBranding } from '../../branding/brandingContext';
import { apiFetch } from '../../config/api';

export const DevoteeSupportScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const { branding } = useBranding();

  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [category, setCategory] = useState('Booking Issue');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [userBookings, setUserBookings] = useState<any[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/support/my-tickets');
      setTickets(res?.data || []);
    } catch (err) {
      console.warn('Failed to load tickets', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBookings = async () => {
    try {
      const res = await apiFetch('/tickets/my-tickets');
      setUserBookings(res?.data || []);
    } catch (err) {
      // fallback
      setUserBookings([]);
    }
  };

  useEffect(() => {
    fetchTickets();
    fetchBookings();
  }, []);

  const handleSubmit = async () => {
    if (!subject.trim() || !description.trim()) {
      Alert.alert('Required Fields', 'Please enter subject and description of your issue.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        source: 'devotee_app',
        userName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Devotee',
        userPhone: user?.phone || '',
        userEmail: user?.email || '',
        templeId: branding?.id || undefined,
        templeName: branding?.name || 'Sanctuary',
        bookingId: selectedBooking?._id || undefined,
        bookingNumber: selectedBooking?.ticketNumber || undefined,
        bookingDetails: selectedBooking
          ? `${selectedBooking.sectionName || selectedBooking.ticketType || 'Darshan'} (₹${selectedBooking.price || 0})`
          : undefined,
        category,
        subject,
        description,
        priority: 'High',
      };

      await apiFetch('/support/tickets', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      Alert.alert('Ticket Submitted', 'Your grievance has been submitted. Super Admin support team will review it.');
      setModalVisible(false);
      setSubject('');
      setDescription('');
      setSelectedBooking(null);
      fetchTickets();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to submit support ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <StandardHeader
        title="Help & Devotee Support"
        subtitle="Assistance for bookings & grievances"
        onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MainTabs'))}
        rightIcon="plus"
        onRightPress={() => setModalVisible(true)}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Existing Tickets Header */}
        <View style={styles.sectionHeader}>
          <Text variant="h3" color="#49332C" style={{ fontWeight: 'bold' }}>
            My Support Tickets ({tickets.length})
          </Text>
          <TouchableOpacity onPress={fetchTickets}>
            <MaterialCommunityIcons name="refresh" size={ms(20)} color="#652D27" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={{ padding: vs(30), alignItems: 'center' }}>
            <ActivityIndicator size="small" color="#652D27" />
          </View>
        ) : tickets.length === 0 ? (
          <EmptyState
            icon="lifebuoy"
            title="No Support Tickets"
            subtitle="No active support requests found."
            actionLabel="Raise a Ticket"
            onAction={() => setModalVisible(true)}
          />
        ) : (
          tickets.map((t) => {
            const isOpen = t.status === 'Open' || t.status === 'In Progress';
            return (
              <View key={t._id} style={styles.ticketCard}>
                <View style={styles.ticketRow}>
                  <View style={styles.badge}>
                    <Text variant="caption" color="#652D27" style={{ fontWeight: 'bold', fontSize: ms(10) }}>
                      {t.ticketNumber}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: isOpen ? '#FEF3C7' : '#D1FAE5' },
                    ]}
                  >
                    <Text
                      variant="caption"
                      color={isOpen ? '#92400E' : '#065F46'}
                      style={{ fontWeight: 'bold', fontSize: ms(10) }}
                    >
                      {t.status}
                    </Text>
                  </View>
                </View>

                <Text variant="body1" color="#49332C" style={{ fontWeight: 'bold', marginTop: vs(6) }}>
                  {t.subject}
                </Text>

                {t.bookingNumber && (
                  <View style={styles.bookingTag}>
                    <MaterialCommunityIcons name="ticket-outline" size={ms(12)} color="#652D27" />
                    <Text variant="caption" color="#652D27" style={{ marginLeft: ms(4), fontWeight: '600' }}>
                      Booking #{t.bookingNumber}
                    </Text>
                  </View>
                )}

                <Text variant="body2" color="#49332C" style={{ marginTop: vs(4), opacity: 0.85 }}>
                  {t.description}
                </Text>

                {t.resolutionNotes && (
                  <View style={styles.resolutionBox}>
                    <Text variant="caption" color="#065F46" style={{ fontWeight: 'bold' }}>
                      Support Team Response:
                    </Text>
                    <Text variant="caption" color="#065F46" style={{ marginTop: vs(2) }}>
                      {t.resolutionNotes}
                    </Text>
                  </View>
                )}

                <Text variant="caption" color="#49332C" style={{ opacity: 0.6, marginTop: vs(6) }}>
                  Raised on: {new Date(t.createdAt).toLocaleDateString()}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* RAISE TICKET MODAL */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text variant="h3" color="#652D27" style={{ fontWeight: 'bold' }}>
                Raise Support Grievance
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={ms(22)} color="#49332C" />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: ms(16) }}>
              {/* Category Picker */}
              <Text variant="caption" color="#49332C" style={styles.inputLabel}>
                Issue Category
              </Text>
              <View style={styles.categoryRow}>
                {['Booking Issue', 'Payment/Refund', 'Darshan Timing', 'General'].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[
                      styles.categoryChip,
                      category === cat && { backgroundColor: '#652D27', borderColor: '#652D27' },
                    ]}
                  >
                    <Text
                      variant="caption"
                      color={category === cat ? '#FAF7EF' : '#49332C'}
                      style={{ fontWeight: 'bold' }}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Link Booking (if any) */}
              {userBookings.length > 0 && (
                <View style={{ marginTop: vs(12) }}>
                  <Text variant="caption" color="#49332C" style={styles.inputLabel}>
                    Related Booking (Optional)
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexDirection: 'row' }}>
                    <TouchableOpacity
                      onPress={() => setSelectedBooking(null)}
                      style={[
                        styles.bookingChip,
                        !selectedBooking && { borderColor: '#652D27', backgroundColor: '#FAF7EF' },
                      ]}
                    >
                      <Text variant="caption" color="#49332C" style={{ fontWeight: '600' }}>
                        None / General
                      </Text>
                    </TouchableOpacity>
                    {userBookings.map((bk) => (
                      <TouchableOpacity
                        key={bk._id}
                        onPress={() => setSelectedBooking(bk)}
                        style={[
                          styles.bookingChip,
                          selectedBooking?._id === bk._id && { borderColor: '#652D27', backgroundColor: '#FAF7EF' },
                        ]}
                      >
                        <Text variant="caption" color="#652D27" style={{ fontWeight: 'bold' }}>
                          #{bk.ticketNumber} • {bk.sectionName || bk.ticketType || 'Darshan'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Subject */}
              <Text variant="caption" color="#49332C" style={[styles.inputLabel, { marginTop: vs(12) }]}>
                Subject / Issue Title *
              </Text>
              <TextInput
                value={subject}
                onChangeText={setSubject}
                placeholder="e.g. UPI charged twice for Darshan ticket"
                placeholderTextColor="#A89F91"
                style={styles.textInput}
              />

              {/* Description */}
              <Text variant="caption" color="#49332C" style={[styles.inputLabel, { marginTop: vs(12) }]}>
                Complaint Details *
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Explain the issue in detail so support team can assist immediately..."
                placeholderTextColor="#A89F91"
                multiline
                numberOfLines={4}
                style={[styles.textInput, { height: vs(90), textAlignVertical: 'top' }]}
              />

              {/* Submit Button */}
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={submitting}
                style={styles.submitButton}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FAF7EF" />
                ) : (
                  <Text variant="body1" color="#FAF7EF" style={{ fontWeight: 'bold' }}>
                    Submit Ticket to Admin
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7EF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(16),
    paddingVertical: vs(12),
    borderBottomWidth: 1,
    borderBottomColor: '#EDE2CF',
    backgroundColor: '#FAF7EF',
  },
  backButton: {
    padding: ms(6),
    marginRight: ms(8),
  },
  newButton: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(12),
    backgroundColor: '#652D27',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: ms(16),
    paddingBottom: vs(40),
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    borderRadius: ms(16),
    padding: ms(14),
    marginBottom: vs(16),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: vs(12),
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    borderRadius: ms(16),
    padding: ms(24),
    alignItems: 'center',
  },
  ticketCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    borderRadius: ms(16),
    padding: ms(14),
    marginBottom: vs(12),
  },
  ticketRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    paddingHorizontal: ms(8),
    paddingVertical: vs(2),
    borderRadius: ms(6),
  },
  statusPill: {
    paddingHorizontal: ms(8),
    paddingVertical: vs(2),
    borderRadius: ms(12),
  },
  bookingTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    alignSelf: 'flex-start',
    paddingHorizontal: ms(8),
    paddingVertical: vs(2),
    borderRadius: ms(6),
    marginTop: vs(4),
  },
  resolutionBox: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: ms(10),
    padding: ms(10),
    marginTop: vs(8),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: ms(16),
    borderBottomWidth: 1,
    borderBottomColor: '#EDE2CF',
    backgroundColor: '#FAF7EF',
  },
  inputLabel: {
    fontWeight: '700',
    marginBottom: vs(4),
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(8),
  },
  categoryChip: {
    paddingHorizontal: ms(12),
    paddingVertical: vs(6),
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    backgroundColor: '#FAF7EF',
  },
  bookingChip: {
    paddingHorizontal: ms(12),
    paddingVertical: vs(6),
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    marginRight: ms(8),
  },
  textInput: {
    backgroundColor: '#FAF7EF',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    borderRadius: ms(12),
    paddingHorizontal: ms(12),
    paddingVertical: vs(8),
    fontSize: ms(13),
    color: '#49332C',
  },
  submitButton: {
    backgroundColor: '#652D27',
    paddingVertical: vs(12),
    borderRadius: ms(12),
    alignItems: 'center',
    marginTop: vs(18),
  },
});
