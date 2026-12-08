import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme, Button, IconButton } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { EmptyState } from '../../components/EmptyState';
import { ms, vs } from '../../utils/responsive';
import { StandardHeader } from '../../components/StandardHeader';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { API_BASE_URL } from '../../config/api';

type Props = NativeStackScreenProps<RootStackParamList, 'LadduOrder'>;

export const LadduOrderScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  
  const [ladduTypes, setLadduTypes] = useState<any[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  
  React.useEffect(() => {
    fetch(`${API_BASE_URL}/ticket-categories`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          const tickets = data.data.filter((t:any) => t.sectionName === 'Laddu Sales' && t.isActive);
          setLadduTypes(tickets);
          const initQty: Record<string, number> = {};
          tickets.forEach((t:any) => initQty[t.id || t._id] = 0);
          setQuantities(initQty);
        }
      })
      .catch(console.error);
  }, []);

  const totalAmount = ladduTypes.reduce((acc, t) => {
    const qty = quantities[t.id || t._id] || 0;
    return acc + (qty * t.price);
  }, 0);
  
  const totalQuantity = ladduTypes.reduce((acc, t) => acc + (quantities[t.id || t._id] || 0), 0);

  const handleProceed = () => {
    if (totalAmount === 0) return;
    navigation.navigate('BookingSummary', {
      title: 'Laddu Prasad',
      date: new Date().toISOString().split('T')[0], // Today's date
      slot: 'N/A',
      quantity: totalQuantity,
      totalPrice: totalAmount,
      type: 'Ticket',
      sectionName: 'Laddu Types',
      lineItems: ladduTypes
        .filter((t) => (quantities[t.id || t._id] || 0) > 0)
        .map((t) => ({ categoryId: t._id || t.id, quantity: quantities[t.id || t._id], price: Number(t.price) || 0 })),
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setQuantities(prev => ({
      ...prev,
      [id]: Math.max(0, Math.min(50, (prev[id] || 0) + delta))
    }));
  };

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title="Maha Prasadam & Laddus"
        subtitle="Pure Ghee Sacred Offerings"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {ladduTypes.length === 0 ? (
          <EmptyState
            icon="food-apple-outline"
            title="No Prasadam Available"
            subtitle="Prasadam bookings are currently unavailable."
          />
        ) : (
          ladduTypes.map((laddu, index) => {
            const id = laddu.id || laddu._id;
            const qty = quantities[id] || 0;
            return (
              <View key={id} style={styles.itemCard}>
                <View style={styles.iconContainer}>
                  <MaterialCommunityIcons name={index % 2 === 0 ? "food-apple-outline" : "food-apple"} size={ms(28)} color="#C69A45" />
                </View>
                <View style={styles.itemInfo}>
                  <Text variant="h3" color="#652D27" style={{ fontWeight: 'bold' }}>{laddu.name}</Text>
                  <Text variant="body2" color="#49332C">₹{laddu.price} / piece</Text>
                </View>
                <View style={styles.stepper}>
                  <IconButton 
                    icon="minus" size={ms(20)} iconColor="#652D27" mode="outlined"
                    style={{ borderColor: '#EDE2CF' }}
                    onPress={() => updateQuantity(id, -1)} 
                  />
                  <Text variant="h3" color="#652D27" style={{ marginHorizontal: ms(8), fontWeight: 'bold' }}>{qty}</Text>
                  <IconButton 
                    icon="plus" size={ms(20)} iconColor="#FAF7EF" mode="contained" containerColor="#652D27"
                    onPress={() => updateQuantity(id, 1)} 
                  />
                </View>
              </View>
            );
          })
        )}

        {ladduTypes.length > 0 && (
          <View style={styles.infoBox}>
            <MaterialCommunityIcons name="information-outline" size={ms(18)} color="#C69A45" />
            <Text variant="caption" color="#49332C" style={styles.infoText}>
              Collect from the Prasad billing counter within 24 hours of booking.
            </Text>
          </View>
        )}

      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View>
          <Text variant="caption" color="#49332C">Total Amount</Text>
          <Text variant="h2" color="#652D27" style={{ fontWeight: 'bold' }}>₹{totalAmount}</Text>
        </View>
        <Button 
          mode="contained" 
          buttonColor="#652D27"
          textColor="#FAF7EF"
          onPress={handleProceed}
          disabled={totalAmount === 0}
          contentStyle={{ height: vs(45), paddingHorizontal: ms(24) }}
        >
          Proceed
        </Button>
      </View>
    </View>
  );
};

const makeStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ms(16),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline,
  },
  backButton: {
    marginRight: ms(16),
  },
  scrollContent: {
    padding: ms(16),
    paddingBottom: vs(40),
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ms(14),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    marginBottom: vs(12),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    shadowColor: '#652D27',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  iconContainer: {
    width: ms(50),
    height: ms(50),
    borderRadius: ms(25),
    backgroundColor: '#FAF0DB',
    borderWidth: 1,
    borderColor: '#EDE2CF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(14),
  },
  itemInfo: {
    flex: 1,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ms(12),
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#EDE2CF',
    backgroundColor: '#FFFFFF',
    marginTop: vs(12),
  },
  infoText: {
    flex: 1,
    marginLeft: ms(8),
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: ms(16),
    borderTopWidth: 1,
    borderTopColor: '#EDE2CF',
    backgroundColor: '#FFFFFF',
  }
});
