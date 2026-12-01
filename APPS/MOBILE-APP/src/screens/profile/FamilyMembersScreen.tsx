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

type Props = NativeStackScreenProps<RootStackParamList, 'FamilyMembers'>;

interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  age: string;
  gotram?: string;
  nakshatra?: string;
}

const STORAGE_KEY = 'tirtha_family_members_list';

export const FamilyMembersScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('Spouse');
  const [age, setAge] = useState('');
  const [gotram, setGotram] = useState('');
  const [nakshatra, setNakshatra] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const loadMembers = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          setMembers(JSON.parse(stored));
        }
      } catch (e) {
        console.warn('Failed to load family members:', e);
      }
    };
    loadMembers();
  }, []);

  const saveMembersList = async (updated: FamilyMember[]) => {
    setMembers(updated);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to save family members:', e);
    }
  };

  const handleAddMember = async () => {
    setErrorMsg('');
    if (!name.trim()) {
      setErrorMsg('Please enter family member full name.');
      return;
    }
    if (!age.trim()) {
      setErrorMsg('Please enter age.');
      return;
    }

    const newMember: FamilyMember = {
      id: `fam_${Date.now()}`,
      name: name.trim(),
      relation: relation.trim() || 'Family Member',
      age: age.trim(),
      gotram: gotram.trim() || undefined,
      nakshatra: nakshatra.trim() || undefined,
    };

    const updated = [...members, newMember];
    await saveMembersList(updated);

    setName('');
    setAge('');
    setGotram('');
    setNakshatra('');
    setModalVisible(false);
  };

  const handleDeleteMember = (id: string, memberName: string) => {
    Alert.alert(
      'Remove Family Member',
      `Are you sure you want to remove ${memberName} from your family list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const updated = members.filter((m) => m.id !== id);
            await saveMembersList(updated);
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title="My Family Members"
        subtitle="Saved devotees for sankalpam & poojas"
        onBack={() => navigation.goBack()}
        rightIcon="account-plus-outline"
        onRightPress={() => setModalVisible(true)}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {members.length === 0 ? (
          <EmptyState
            icon="account-group-outline"
            title="No Family Members"
            subtitle="No family members added yet."
          />
        ) : (
          members.map((member) => (
            <View key={member.id} style={styles.card}>
              <View style={styles.avatar}>
                <Text variant="h2" color="#FAF7EF" style={{ fontWeight: 'bold' }}>
                  {member.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.info}>
                <Text variant="h3" color="#652D27" style={{ fontWeight: 'bold' }}>
                  {member.name}
                </Text>
                <Text variant="caption" color="#49332C" style={{ marginTop: vs(2) }}>
                  {member.relation} • {member.age} Years
                </Text>
                {member.gotram && (
                  <Text variant="caption" color="#C69A45" style={{ fontWeight: '600' }}>
                    Gotram: {member.gotram} {member.nakshatra ? `• ${member.nakshatra}` : ''}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                onPress={() => handleDeleteMember(member.id, member.name)}
                style={styles.deleteBtn}
              >
                <MaterialCommunityIcons name="trash-can-outline" size={ms(22)} color="#9E2A2B" />
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>

      {/* Footer Add Button */}
      <View style={styles.footer}>
        <Button
          mode="contained"
          buttonColor="#652D27"
          textColor="#FAF7EF"
          onPress={() => setModalVisible(true)}
          style={{ borderRadius: ms(10) }}
          contentStyle={{ height: vs(48) }}
        >
          + Add Family Member
        </Button>
      </View>

      {/* Add Member Modal */}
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
                Add Family Member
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
              label="Full Name *"
              mode="outlined"
              value={name}
              onChangeText={setName}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <TextInput
              label="Relationship (e.g. Spouse, Son, Mother) *"
              mode="outlined"
              value={relation}
              onChangeText={setRelation}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <TextInput
              label="Age *"
              mode="outlined"
              value={age}
              onChangeText={setAge}
              keyboardType="number-pad"
              maxLength={3}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <TextInput
              label="Gotram (Optional - for Sankalpam)"
              mode="outlined"
              value={gotram}
              onChangeText={setGotram}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <TextInput
              label="Nakshatra / Star (Optional)"
              mode="outlined"
              value={nakshatra}
              onChangeText={setNakshatra}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <Button
              mode="contained"
              buttonColor="#652D27"
              textColor="#FAF7EF"
              onPress={handleAddMember}
              style={{ borderRadius: ms(10), marginTop: vs(12) }}
              contentStyle={{ height: vs(46) }}
            >
              Save Member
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
  addIconBtn: {
    padding: ms(6),
  },
  content: {
    padding: ms(16),
    paddingBottom: vs(40),
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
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
  avatar: {
    width: ms(44),
    height: ms(44),
    borderRadius: ms(22),
    backgroundColor: '#652D27',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(12),
    borderWidth: 1.5,
    borderColor: '#C69A45',
  },
  info: { flex: 1 },
  deleteBtn: {
    padding: ms(8),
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
