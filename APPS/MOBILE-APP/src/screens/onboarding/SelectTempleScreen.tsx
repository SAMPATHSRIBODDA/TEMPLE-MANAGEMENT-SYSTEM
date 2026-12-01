import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Image, TextInput, ActivityIndicator, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { ms, vs } from '../../utils/responsive';
import { TempleBranding, fetchTemplesList } from '../../branding/brandingService';
import { useBranding } from '../../branding/brandingContext';
import { useAuth } from '../../contexts/AuthContext';

export const SelectTempleScreen: React.FC = () => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const { selectTemple } = useBranding();
  const { logout, user } = useAuth();
  const [temples, setTemples] = useState<TempleBranding[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    const load = async () => {
      const data = await fetchTemplesList();
      setTemples(data);
      setLoading(false);
    };
    load();
  }, []);

  const handleSelect = async (id: string) => {
    setSelectingId(id);
    await selectTemple(id);
  };

  const filtered = temples.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.contact.address.toLowerCase().includes(search.toLowerCase())
  );

  const renderItem = ({ item }: { item: TempleBranding }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => handleSelect(item.id)}
      disabled={selectingId !== null}
      activeOpacity={0.8}
    >
      {item.logo ? (
        <Image source={{ uri: item.logo }} style={styles.logo} />
      ) : (
        <View style={[styles.logo, styles.logoPlaceholder]}>
          <Text variant="h3" color="#652D27">
            {item.name.charAt(0)}
          </Text>
        </View>
      )}
      <View style={styles.cardInfo}>
        <Text variant="h3" color="#49332C" style={styles.templeName}>
          {item.name}
        </Text>
        <Text variant="body2" color="#49332C" style={styles.templeAddress} numberOfLines={2}>
          {item.contact.address || 'Active TIRTHA Registered Temple'}
        </Text>
        <View style={styles.colors}>
          <View style={[styles.colorSwatch, { backgroundColor: item.primaryColor || '#652D27' }]} />
          <View style={[styles.colorSwatch, { backgroundColor: item.secondaryColor || '#C69A45' }]} />
          <Text variant="caption" color="#49332C" style={{ marginLeft: ms(6), opacity: 0.65 }}>
            Verified Sanctuary
          </Text>
        </View>
      </View>
      {selectingId === item.id ? (
        <ActivityIndicator color="#652D27" size="small" />
      ) : (
        <View style={styles.selectBadge}>
          <Text variant="caption" color="#FAF7EF" style={{ fontWeight: 'bold' }}>
            ENTER
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StatusBar style="dark" />

      {/* Top Brand Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={styles.miniLogoBox}>
            <Image
              source={require('../../../assets/tirtha-logo.png')}
              style={styles.miniLogo}
              resizeMode="contain"
            />
          </View>
          <View>
            <Text variant="h3" color="#652D27" style={{ fontWeight: '900', letterSpacing: ms(1) }}>
              TIRTHA
            </Text>
            <Text variant="caption" color="#49332C" style={{ opacity: 0.7 }}>
              {user ? `Namaste, ${user.firstName || 'Devotee'}` : 'Sacred Temple Portal'}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => setShowLogoutModal(true)}
          style={styles.logoutBtn}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="logout" size={14} color="#9E2A2B" style={{ marginRight: 4 }} />
          <Text variant="caption" color="#9E2A2B" style={{ fontWeight: 'bold' }}>
            Logout
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        <Text variant="h2" color="#49332C" style={{ marginBottom: vs(4), fontWeight: '800' }}>
          Choose Your Temple
        </Text>
        <Text variant="body2" color="#49332C" style={{ opacity: 0.75 }}>
          Select a sacred sanctuary to explore darshan, poojas, and digital sevas.
        </Text>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by temple name, city, or deity..."
          placeholderTextColor="#49332C80"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#652D27" />
          <Text variant="body2" color="#49332C" style={{ marginTop: vs(12) }}>
            Loading sanctuaries...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text variant="body1" align="center" color="#49332C" style={{ fontWeight: 'bold' }}>
                No temples found
              </Text>
              <Text variant="body2" align="center" color="#49332C" style={{ opacity: 0.7, marginTop: vs(4) }}>
                Verify search keyword or contact your temple administrator.
              </Text>
            </View>
          }
        />
      )}

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.confirmModalCard}>
            <View style={styles.confirmIconBox}>
              <MaterialCommunityIcons name="logout" size={26} color="#9E2A2B" />
            </View>
            <Text variant="h3" color="#49332C" style={styles.confirmTitle}>
              Confirm Logout
            </Text>
            <Text variant="body2" color="#49332C" style={styles.confirmSubtitle}>
              Are you sure you want to log out of your devotee account?
            </Text>

            <View style={styles.confirmButtonRow}>
              <TouchableOpacity
                style={styles.cancelBtn}
                activeOpacity={0.8}
                onPress={() => setShowLogoutModal(false)}
              >
                <Text variant="body2" color="#49332C" style={{ fontWeight: '700' }}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmLogoutBtn}
                activeOpacity={0.88}
                onPress={async () => {
                  setShowLogoutModal(false);
                  if (logout) {
                    await logout();
                  }
                }}
              >
                <Text variant="body2" color="#FAF7EF" style={{ fontWeight: 'bold' }}>
                  Logout
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const makeStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: ms(20),
      paddingTop: vs(8),
      paddingBottom: vs(12),
      borderBottomWidth: 1,
      borderBottomColor: '#EDE2CF',
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(10),
    },
    miniLogoBox: {
      width: ms(38),
      height: ms(38),
      borderRadius: ms(8),
      backgroundColor: '#FFFFFF',
      borderWidth: 1,
      borderColor: '#EDE2CF',
      alignItems: 'center',
      justifyContent: 'center',
      padding: ms(3),
    },
    miniLogo: {
      width: '100%',
      height: '100%',
    },
    logoutBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: ms(12),
      paddingVertical: vs(6),
      borderRadius: ms(8),
      backgroundColor: '#FDECEA',
      borderWidth: 1,
      borderColor: '#F5C6CB',
    },
    header: {
      paddingHorizontal: ms(20),
      paddingTop: vs(16),
      paddingBottom: vs(12),
    },
    searchContainer: {
      paddingHorizontal: ms(20),
      marginBottom: vs(16),
    },
    searchInput: {
      height: vs(46),
      borderWidth: 1.5,
      borderColor: '#EDE2CF',
      borderRadius: ms(12),
      paddingHorizontal: ms(16),
      fontSize: ms(14),
      backgroundColor: '#FFFFFF',
      color: '#49332C',
    },
    list: {
      paddingHorizontal: ms(20),
      paddingBottom: vs(40),
    },
    card: {
      flexDirection: 'row',
      backgroundColor: '#FFFFFF',
      padding: ms(16),
      borderRadius: ms(16),
      marginBottom: vs(14),
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#EDE2CF',
      shadowColor: '#49332C',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    logo: {
      width: ms(54),
      height: ms(54),
      borderRadius: ms(27),
      marginRight: ms(14),
    },
    logoPlaceholder: {
      backgroundColor: '#FAF7EF',
      borderWidth: 1,
      borderColor: '#EDE2CF',
      justifyContent: 'center',
      alignItems: 'center',
    },
    selectBadge: {
      paddingHorizontal: ms(14),
      paddingVertical: vs(8),
      borderRadius: ms(10),
      backgroundColor: '#652D27', // Divine Maroon
    },
    cardInfo: {
      flex: 1,
      marginRight: ms(10),
    },
    templeName: {
      fontSize: ms(15),
      fontWeight: 'bold',
      marginBottom: vs(2),
    },
    templeAddress: {
      fontSize: ms(12),
      lineHeight: vs(16),
      marginBottom: vs(6),
    },
    colors: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(6),
    },
    colorSwatch: {
      width: ms(14),
      height: ms(14),
      borderRadius: ms(7),
    },
    center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    emptyContainer: {
      marginTop: vs(40),
      alignItems: 'center',
      paddingHorizontal: ms(20),
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.65)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: ms(24),
    },
    confirmModalCard: {
      backgroundColor: '#FAF7EF',
      borderRadius: ms(20),
      padding: ms(22),
      width: '100%',
      maxWidth: ms(340),
      alignItems: 'center',
      borderWidth: 1.5,
      borderColor: '#C69A45',
      elevation: 10,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
    },
    confirmIconBox: {
      width: ms(52),
      height: ms(52),
      borderRadius: ms(26),
      backgroundColor: '#FDECEA',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: vs(12),
      borderWidth: 1,
      borderColor: '#F5C6CB',
    },
    confirmTitle: {
      fontWeight: 'bold',
      fontSize: ms(18),
      marginBottom: vs(6),
      textAlign: 'center',
    },
    confirmSubtitle: {
      fontSize: ms(13),
      textAlign: 'center',
      opacity: 0.8,
      lineHeight: vs(18),
      marginBottom: vs(18),
    },
    confirmButtonRow: {
      flexDirection: 'row',
      gap: ms(12),
      width: '100%',
    },
    cancelBtn: {
      flex: 1,
      paddingVertical: vs(12),
      borderRadius: ms(10),
      backgroundColor: '#EDE2CF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    confirmLogoutBtn: {
      flex: 1,
      paddingVertical: vs(12),
      borderRadius: ms(10),
      backgroundColor: '#9E2A2B',
      alignItems: 'center',
      justifyContent: 'center',
      elevation: 2,
    },
  });
