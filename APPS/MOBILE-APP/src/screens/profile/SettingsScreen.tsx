import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { StandardHeader } from '../../components/StandardHeader';
import { ms, vs } from '../../utils/responsive';
import { useAppTheme } from '../../contexts/ThemeContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { useBranding } from '../../branding/brandingContext';
import { useAuth } from '../../contexts/AuthContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

export const SettingsScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const { isDarkMode, setTheme } = useAppTheme();
  const { isOffline, setOfflineMode } = useNetwork();
  const { t } = useTranslation();
  const { branding, clearTemple } = useBranding();
  const { logout } = useAuth();

  const [pushEnabled, setPushEnabled] = useState(true);

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title={t('settings.title', 'Sanctuary Settings')}
        subtitle={`${branding?.name || 'TIRTHA'} • Preferences`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Sanctuary Quick Access */}
        <View style={styles.card}>
          <Text variant="h3" color="#652D27" style={styles.sectionTitle}>
            Devotee Services
          </Text>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => navigation.navigate('Refunds')}
          >
            <View style={styles.iconBox}>
              <MaterialCommunityIcons name="cash-refund" size={ms(20)} color="#652D27" />
            </View>
            <View style={{ flex: 1, marginLeft: ms(10) }}>
              <Text variant="body1" color="#49332C" style={{ fontWeight: '600' }}>
                Refunds & Cancellations
              </Text>
              <Text variant="caption" color="#49332C" style={{ opacity: 0.7 }}>
                Submit & track seva cancellation claims
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={ms(22)} color="#C69A45" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => navigation.navigate('FamilyMembers')}
          >
            <View style={styles.iconBox}>
              <MaterialCommunityIcons name="account-group" size={ms(20)} color="#652D27" />
            </View>
            <View style={{ flex: 1, marginLeft: ms(10) }}>
              <Text variant="body1" color="#49332C" style={{ fontWeight: '600' }}>
                My Family Members
              </Text>
              <Text variant="caption" color="#49332C" style={{ opacity: 0.7 }}>
                Manage devotee profiles for sankalpam
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={ms(22)} color="#C69A45" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuRow, { borderBottomWidth: 0 }]}
            onPress={() => navigation.navigate('PaymentHistory')}
          >
            <View style={styles.iconBox}>
              <MaterialCommunityIcons name="history" size={ms(20)} color="#652D27" />
            </View>
            <View style={{ flex: 1, marginLeft: ms(10) }}>
              <Text variant="body1" color="#49332C" style={{ fontWeight: '600' }}>
                Payment & Offering Receipts
              </Text>
              <Text variant="caption" color="#49332C" style={{ opacity: 0.7 }}>
                Download official donation e-receipts
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={ms(22)} color="#C69A45" />
          </TouchableOpacity>
        </View>

        {/* Application Preferences */}
        <View style={styles.card}>
          <Text variant="h3" color="#652D27" style={styles.sectionTitle}>
            {t('settings.preferences', 'Preferences')}
          </Text>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => navigation.navigate('Language')}
          >
            <View style={styles.iconBox}>
              <MaterialCommunityIcons name="translate" size={ms(20)} color="#652D27" />
            </View>
            <View style={{ flex: 1, marginLeft: ms(10) }}>
              <Text variant="body1" color="#49332C" style={{ fontWeight: '600' }}>
                {t('settings.language', 'Language')}
              </Text>
              <Text variant="caption" color="#49332C" style={{ opacity: 0.7 }}>
                English, Telugu, Hindi, Tamil, Kannada
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={ms(22)} color="#C69A45" />
          </TouchableOpacity>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text variant="body1" color="#49332C" style={{ fontWeight: '600' }}>
                Push Notifications & Aarti Alerts
              </Text>
              <Text variant="caption" color="#49332C" style={{ opacity: 0.7 }}>
                Receive live darshan & festival notifications
              </Text>
            </View>
            <Switch
              value={pushEnabled}
              onValueChange={setPushEnabled}
              trackColor={{ true: '#652D27', false: '#CCC' }}
              thumbColor={pushEnabled ? '#C69A45' : '#FFF'}
            />
          </View>
        </View>

        {/* Sanctuary Management */}
        <View style={styles.card}>
          <Text variant="h3" color="#652D27" style={styles.sectionTitle}>
            Sanctuary & Account
          </Text>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => clearTemple()}
          >
            <View style={styles.iconBox}>
              <MaterialCommunityIcons name="temple-hindu" size={ms(20)} color="#652D27" />
            </View>
            <View style={{ flex: 1, marginLeft: ms(10) }}>
              <Text variant="body1" color="#652D27" style={{ fontWeight: 'bold' }}>
                Switch Temple Sanctuary
              </Text>
              <Text variant="caption" color="#49332C" style={{ opacity: 0.7 }}>
                Current: {branding?.name || 'TIRTHA'}
              </Text>
            </View>
            <MaterialCommunityIcons name="swap-horizontal" size={ms(22)} color="#652D27" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuRow, { borderBottomWidth: 0 }]}
            onPress={() => logout()}
          >
            <View style={[styles.iconBox, { backgroundColor: '#FDECEA' }]}>
              <MaterialCommunityIcons name="logout" size={ms(20)} color="#9E2A2B" />
            </View>
            <View style={{ flex: 1, marginLeft: ms(10) }}>
              <Text variant="body1" color="#9E2A2B" style={{ fontWeight: 'bold' }}>
                Sign Out Devotee
              </Text>
              <Text variant="caption" color="#9E2A2B" style={{ opacity: 0.8 }}>
                Securely log out from this device
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={ms(22)} color="#9E2A2B" />
          </TouchableOpacity>
        </View>

        {/* App Version Info */}
        <View style={styles.footerVersion}>
          <Text variant="caption" color="#49332C" style={{ fontWeight: '600' }}>
            TIRTHA Devotee Mobile Platform
          </Text>
          <Text variant="caption" color="#C69A45" style={{ marginTop: vs(2) }}>
            Version 1.0.0 (Production Release)
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const makeStyles = (_theme: any) =>
  StyleSheet.create({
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
    content: {
      padding: ms(16),
      paddingBottom: vs(40),
    },
    card: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(16),
      padding: ms(16),
      marginBottom: vs(14),
      borderWidth: 1.5,
      borderColor: '#EDE2CF',
      elevation: 2,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
    },
    sectionTitle: {
      fontWeight: 'bold',
      marginBottom: vs(12),
    },
    menuRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: vs(10),
      borderBottomWidth: 1,
      borderBottomColor: '#EDE2CF',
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
    switchRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: vs(12),
    },
    footerVersion: {
      alignItems: 'center',
      paddingVertical: vs(16),
    },
  });
