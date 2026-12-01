import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Text } from '../../components/Text';
import { StandardHeader } from '../../components/StandardHeader';
import { ms, vs } from '../../utils/responsive';

const LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
];

export const LanguageScreen = ({ navigation }: any) => {
  const { t, i18n } = useTranslation();

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title={t('settings.language', 'Language Selection')}
        subtitle="Choose your preferred language"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {LANGUAGES.map((lang) => {
          const isActive = i18n.language === lang.code;
          return (
            <TouchableOpacity
              key={lang.code}
              activeOpacity={0.85}
              style={[
                styles.languageCard,
                isActive ? styles.languageCardActive : styles.languageCardInactive,
              ]}
              onPress={() => changeLanguage(lang.code)}
            >
              <View style={styles.textContainer}>
                <Text
                  variant="h3"
                  color={isActive ? '#652D27' : '#49332C'}
                  style={{ fontWeight: 'bold' }}
                >
                  {lang.nativeName}
                </Text>
                <Text variant="caption" color="#49332C" style={{ opacity: 0.75, marginTop: vs(2) }}>
                  {lang.name}
                </Text>
              </View>
              {isActive ? (
                <MaterialCommunityIcons name="check-circle" size={ms(24)} color="#652D27" />
              ) : (
                <MaterialCommunityIcons name="checkbox-blank-circle-outline" size={ms(24)} color="#EDE2CF" />
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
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
  backBtn: {
    marginRight: ms(12),
    padding: ms(4),
  },
  content: {
    padding: ms(16),
  },
  languageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: ms(16),
    borderRadius: ms(14),
    marginBottom: vs(12),
    borderWidth: 1.5,
    elevation: 2,
    shadowColor: '#652D27',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  languageCardActive: {
    backgroundColor: '#FAF0DB',
    borderColor: '#C69A45',
  },
  languageCardInactive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EDE2CF',
  },
  textContainer: {
    flex: 1,
  },
});
