import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme, Button, TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text } from '../../components/Text';
import { StandardHeader } from '../../components/StandardHeader';
import { EmptyState } from '../../components/EmptyState';
import { ms, vs } from '../../utils/responsive';
import { RootStackParamList } from '../../navigation/RootNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'SavedAddresses'>;

interface DevoteeAddress {
  id: string;
  type: string;
  street: string;
  city: string;
  pincode: string;
}

const STORAGE_KEY = 'tirtha_saved_addresses';

export const SavedAddressesScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const [addresses, setAddresses] = useState<DevoteeAddress[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [type, setType] = useState('Home');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const loadAddresses = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          setAddresses(JSON.parse(stored));
        }
      } catch (e) {
        console.warn('Failed to load addresses:', e);
      }
    };
    loadAddresses();
  }, []);

  const saveAddressList = async (updated: DevoteeAddress[]) => {
    setAddresses(updated);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to save address:', e);
    }
  };

  const handleAddAddress = async () => {
    setErrorMsg('');
    if (!street.trim()) {
      setErrorMsg('Please enter street or house address.');
      return;
    }
    if (!city.trim()) {
      setErrorMsg('Please enter city / town.');
      return;
    }
    if (!pincode.trim() || pincode.trim().length < 6) {
      setErrorMsg('Please enter a valid 6-digit PIN code.');
      return;
    }

    const newAddr: DevoteeAddress = {
      id: `addr_${Date.now()}`,
      type: type.trim() || 'Home',
      street: street.trim(),
      city: city.trim(),
      pincode: pincode.trim(),
    };

    const updated = [...addresses, newAddr];
    await saveAddressList(updated);

    setStreet('');
    setCity('');
    setPincode('');
    setModalVisible(false);
  };

  const handleDeleteAddress = (id: string) => {
    Alert.alert('Remove Address', 'Are you sure you want to delete this delivery address?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const updated = addresses.filter((a) => a.id !== id);
          await saveAddressList(updated);
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title="Saved Addresses"
        subtitle="Delivery & sacred prasadam addresses"
        onBack={() => navigation.goBack()}
        rightIcon="plus"
        onRightPress={() => setModalVisible(true)}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {addresses.length === 0 ? (
          <EmptyState
            icon="map-marker-outline"
            title="No Saved Addresses"
            subtitle="No delivery addresses saved yet."
          />
        ) : (
          addresses.map((addr) => (
            <View key={addr.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.iconCircle}>
                  <MaterialCommunityIcons
                    name={addr.type.toLowerCase().includes('office') ? 'office-building' : 'home-outline'}
                    size={ms(20)}
                    color="#652D27"
                  />
                </View>
                <Text variant="h3" color="#652D27" style={{ marginLeft: ms(10), flex: 1, fontWeight: 'bold' }}>
                  {addr.type}
                </Text>
                <TouchableOpacity onPress={() => handleDeleteAddress(addr.id)}>
                  <MaterialCommunityIcons name="trash-can-outline" size={ms(20)} color="#9E2A2B" />
                </TouchableOpacity>
              </View>
              <Text variant="body2" color="#49332C" style={{ marginTop: vs(8), lineHeight: vs(20) }}>
                {addr.street}, {addr.city} - {addr.pincode}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="contained"
          buttonColor="#652D27"
          textColor="#FAF7EF"
          onPress={() => setModalVisible(true)}
          style={{ borderRadius: ms(10) }}
          contentStyle={{ height: vs(48) }}
        >
          + Add New Address
        </Button>
      </View>

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text variant="h3" color="#652D27" style={{ fontWeight: 'bold' }}>
                Add Delivery Address
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={ms(22)} color="#49332C" />
              </TouchableOpacity>
            </View>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Text variant="caption" color="#9E2A2B">{errorMsg}</Text>
              </View>
            ) : null}

            <TextInput
              label="Address Label (e.g. Home, Office, Native Place) *"
              mode="outlined"
              value={type}
              onChangeText={setType}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <TextInput
              label="House / Door No, Street & Area *"
              mode="outlined"
              value={street}
              onChangeText={setStreet}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <TextInput
              label="City / Town *"
              mode="outlined"
              value={city}
              onChangeText={setCity}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <TextInput
              label="6-Digit PIN Code *"
              mode="outlined"
              value={pincode}
              onChangeText={setPincode}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <Button
              mode="contained"
              buttonColor="#652D27"
              textColor="#FAF7EF"
              onPress={handleAddAddress}
              style={{ borderRadius: ms(10), marginTop: vs(12) }}
              contentStyle={{ height: vs(46) }}
            >
              Save Address
            </Button>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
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
  addBtn: {
    padding: ms(6),
  },
  content: {
    padding: ms(16),
    paddingBottom: vs(40),
  },
  card: {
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: '#FAF0DB',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EDE2CF',
  },
  footer: {
    padding: ms(16),
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EDE2CF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(73, 51, 44, 0.65)',
    justifyContent: 'center',
    paddingHorizontal: ms(20),
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(20),
    borderWidth: 1.5,
    borderColor: '#C69A45',
    elevation: 6,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(14),
  },
  errorBox: {
    backgroundColor: '#FDECEA',
    padding: ms(8),
    borderRadius: ms(6),
    marginBottom: vs(10),
  },
  input: {
    backgroundColor: '#FFFFFF',
    marginBottom: vs(10),
  },
});
