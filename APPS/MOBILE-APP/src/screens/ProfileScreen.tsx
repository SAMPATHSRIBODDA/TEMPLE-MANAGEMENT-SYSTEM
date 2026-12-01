import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { ms, vs } from '../utils/responsive';
import { useAuth } from '../contexts/AuthContext';
import { StandardHeader } from '../components/StandardHeader';
import { useBranding } from '../branding/brandingContext';

export const ProfileScreen = ({ navigation }: any) => {
  const { user, logout } = useAuth();
  const { branding, clearTemple } = useBranding();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const MENU_ITEMS = [
    { title: 'My Family Members', icon: 'account-group-outline', route: 'FamilyMembers' },
    { title: 'Saved Addresses', icon: 'map-marker-outline', route: 'SavedAddresses' },
    { title: 'Payment History', icon: 'history', route: 'PaymentHistory' },
    { title: 'Refunds & Cancellations', icon: 'cash-refund', route: 'Refunds' },
    { title: 'Need Help & Support', icon: 'lifebuoy', route: 'DevoteeSupport' },
    { title: 'Temple Notifications', icon: 'bell-outline', route: 'Notifications' },
    { title: 'Language Preferences', icon: 'translate', route: 'Language' },
    { title: 'Settings', icon: 'cog-outline', route: 'Settings' },
  ];

  const fullName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Sacred Devotee'
    : 'Sacred Devotee';

  const userRole = user?.role?.name || (user?.role ? String(user.role) : 'Devotee');
  const isStaffOrAdmin = ['Super Admin', 'Temple Admin', 'Admin', 'Staff', 'Counter Staff'].includes(userRole);

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title="Devotee Profile"
        subtitle={branding?.name || 'TIRTHA Portal'}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Luxury Devotee Profile Card */}
        <View style={styles.profileCard}>
          {/* Top Profile Header Row */}
          <View style={styles.profileHeaderRow}>
            <View style={styles.avatarRing}>
              {user?.profileImage ? (
                <Image source={{ uri: user.profileImage }} style={styles.avatarImg} />
              ) : (
                <Avatar.Icon size={ms(58)} icon="account" color="#FAF7EF" style={{ backgroundColor: '#652D27' }} />
              )}
            </View>

            <View style={styles.headerInfoCol}>
              <Text variant="h2" color="#652D27" style={{ fontWeight: 'bold' }} numberOfLines={1}>
                {fullName}
              </Text>
              <View style={styles.badgesRow}>
                <View style={styles.roleBadge}>
                  <Text variant="caption" color="#652D27" style={{ fontWeight: '700', fontSize: ms(10) }}>
                    {userRole.toUpperCase()}
                  </Text>
                </View>
                <View style={styles.verifiedBadge}>
                  <MaterialCommunityIcons name="check-decagram" size={ms(12)} color="#C69A45" />
                  <Text variant="caption" color="#49332C" style={{ fontWeight: '600', fontSize: ms(10), marginLeft: ms(3) }}>
                    Verified
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Devotee Structured Details Box */}
          <View style={styles.detailsBox}>
            {/* Email Row */}
            <View style={styles.detailRow}>
              <View style={styles.detailIconBox}>
                <MaterialCommunityIcons name="email-outline" size={ms(16)} color="#652D27" />
              </View>
              <View style={styles.detailTextCol}>
                <Text variant="caption" color="#49332C" style={{ opacity: 0.7 }}>
                  Email Address
                </Text>
                <Text variant="body2" color="#652D27" style={{ fontWeight: '600' }} numberOfLines={1}>
                  {user?.email || 'devotee@tirtha.org'}
                </Text>
              </View>
            </View>

            <View style={styles.detailDivider} />

            {/* Phone Row */}
            <View style={styles.detailRow}>
              <View style={styles.detailIconBox}>
                <MaterialCommunityIcons name="phone-outline" size={ms(16)} color="#652D27" />
              </View>
              <View style={styles.detailTextCol}>
                <Text variant="caption" color="#49332C" style={{ opacity: 0.7 }}>
                  Mobile Number
                </Text>
                <Text variant="body2" color="#652D27" style={{ fontWeight: '600' }} numberOfLines={1}>
                  {user?.phone || 'Not provided'}
                </Text>
              </View>
            </View>

            <View style={styles.detailDivider} />

            {/* Sanctuary Row */}
            <View style={styles.detailRow}>
              <View style={styles.detailIconBox}>
                <MaterialCommunityIcons name="temple-hindu" size={ms(16)} color="#652D27" />
              </View>
              <View style={styles.detailTextCol}>
                <Text variant="caption" color="#49332C" style={{ opacity: 0.7 }}>
                  Active Temple Sanctuary
                </Text>
                <Text variant="body2" color="#652D27" style={{ fontWeight: '600' }} numberOfLines={1}>
                  {branding?.name || 'TIRTHA Sacred Sanctuary'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* STAFF & TEMPLE ADMIN TOOLS */}
        {isStaffOrAdmin && (
          <View style={styles.adminSection}>
            <Text variant="h3" color="#652D27" style={styles.sectionTitle}>
              Sanctuary Staff Tools
            </Text>
            <TouchableOpacity style={styles.adminMenuItem} onPress={() => navigation.navigate('Scanner')}>
              <View style={[styles.iconBox, { backgroundColor: '#FAF0DB' }]}>
                <MaterialCommunityIcons name="qrcode-scan" size={ms(20)} color="#652D27" />
              </View>
              <View style={{ flex: 1, marginLeft: ms(10) }}>
                <Text variant="body1" color="#652D27" style={{ fontWeight: 'bold' }}>
                  Verify Devotee E-Pass
                </Text>
                <Text variant="caption" color="#49332C">
                  Scan and validate entrance and darshan tickets
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={ms(20)} color="#C69A45" />
            </TouchableOpacity>
          </View>
        )}

        {/* General Options */}
        <View style={styles.menuContainer}>
          {MENU_ITEMS.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.menuItem,
                index < MENU_ITEMS.length - 1 ? { borderBottomWidth: 1, borderBottomColor: '#EDE2CF' } : null,
              ]}
              onPress={() => navigation.navigate(item.route)}
              activeOpacity={0.7}
            >
              <View style={styles.iconBox}>
                <MaterialCommunityIcons name={item.icon as any} size={ms(20)} color="#652D27" />
              </View>
              <Text variant="body1" color="#49332C" style={styles.menuTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <MaterialCommunityIcons name="chevron-right" size={ms(20)} color="#C69A45" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Switch Temple Action */}
        <TouchableOpacity style={styles.switchTempleBtn} onPress={() => clearTemple()} activeOpacity={0.85}>
          <View style={styles.switchIconBox}>
            <MaterialCommunityIcons name="swap-horizontal" size={ms(20)} color="#652D27" />
          </View>
          <View style={{ flex: 1, marginLeft: ms(12) }}>
            <Text variant="body1" color="#652D27" style={{ fontWeight: 'bold' }}>
              Switch Temple Sanctuary
            </Text>
            <Text variant="caption" color="#49332C" numberOfLines={1}>
              Current: {branding?.name ? branding.name.substring(0, 32) : 'Choose Sanctuary'}
            </Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={ms(20)} color="#C69A45" />
        </TouchableOpacity>

        {/* Logout Action with Confirmation */}
        <TouchableOpacity style={styles.logoutBtn} onPress={() => setShowLogoutModal(true)} activeOpacity={0.85}>
          <MaterialCommunityIcons name="logout" size={ms(20)} color="#9E2A2B" />
          <Text variant="body1" color="#9E2A2B" style={{ marginLeft: ms(10), fontWeight: 'bold' }}>
            Sign Out Devotee
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconBox}>
              <MaterialCommunityIcons name="logout-variant" size={ms(28)} color="#9E2A2B" />
            </View>
            <Text variant="h3" color="#652D27" style={{ fontWeight: 'bold', marginTop: vs(10), textAlign: 'center' }}>
              Sign Out Devotee?
            </Text>
            <Text variant="body2" color="#49332C" style={{ textAlign: 'center', marginTop: vs(6), marginBottom: vs(18) }}>
              Are you sure you want to end your devotee session?
            </Text>
            <View style={styles.modalButtonsRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowLogoutModal(false)}
                activeOpacity={0.8}
              >
                <Text variant="body2" color="#49332C" style={{ fontWeight: 'bold' }}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={() => {
                  setShowLogoutModal(false);
                  logout();
                }}
                activeOpacity={0.8}
              >
                <Text variant="body2" color="#FAF7EF" style={{ fontWeight: 'bold' }}>
                  Sign Out
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    padding: ms(16),
    paddingBottom: vs(40),
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(16),
    marginBottom: vs(16),
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
    elevation: 2,
    shadowColor: '#652D27',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: vs(14),
  },
  avatarRing: {
    width: ms(66),
    height: ms(66),
    borderRadius: ms(33),
    borderWidth: 2,
    borderColor: '#C69A45',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: '#FAF7EF',
  },
  avatarImg: {
    width: ms(60),
    height: ms(60),
    borderRadius: ms(30),
  },
  headerInfoCol: {
    flex: 1,
    marginLeft: ms(14),
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: vs(4),
    flexWrap: 'wrap',
    gap: ms(6),
  },
  roleBadge: {
    backgroundColor: '#FAF0DB',
    paddingHorizontal: ms(8),
    paddingVertical: vs(2),
    borderRadius: ms(6),
    borderWidth: 1,
    borderColor: '#C69A45',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF7EF',
    paddingHorizontal: ms(8),
    paddingVertical: vs(2),
    borderRadius: ms(6),
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  detailsBox: {
    backgroundColor: '#FAF7EF',
    borderRadius: ms(12),
    padding: ms(12),
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailIconBox: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: '#FAF0DB',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  detailTextCol: {
    flex: 1,
    marginLeft: ms(10),
  },
  detailDivider: {
    height: 1,
    backgroundColor: '#EDE2CF',
    marginVertical: vs(8),
  },
  adminSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    padding: ms(14),
    marginBottom: vs(16),
    borderWidth: 1.5,
    borderColor: '#C69A45',
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: vs(10),
  },
  adminMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
    marginBottom: vs(16),
    elevation: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: vs(12),
    paddingHorizontal: ms(14),
  },
  iconBox: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: '#FAF0DB',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  menuTitle: {
    flex: 1,
    marginLeft: ms(12),
    fontWeight: '600',
  },
  switchTempleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: ms(14),
    borderRadius: ms(14),
    borderWidth: 1.5,
    borderColor: '#C69A45',
    marginBottom: vs(12),
  },
  switchIconBox: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: '#FAF0DB',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FDECEA',
    padding: ms(14),
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: '#F5C6CB',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(20),
  },
  modalContent: {
    backgroundColor: '#FAF7EF',
    borderRadius: ms(18),
    padding: ms(20),
    width: '100%',
    maxWidth: ms(320),
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
  },
  modalIconBox: {
    width: ms(56),
    height: ms(56),
    borderRadius: ms(28),
    backgroundColor: '#FDECEA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalButtonsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: ms(10),
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: vs(10),
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: vs(10),
    borderRadius: ms(8),
    backgroundColor: '#9E2A2B',
    alignItems: 'center',
  },
});
