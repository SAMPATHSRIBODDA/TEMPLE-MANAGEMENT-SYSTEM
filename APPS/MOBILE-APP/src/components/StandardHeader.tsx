import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from './Text';
import { ms, vs } from '../utils/responsive';
import { useBranding } from '../branding/brandingContext';

interface StandardHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightIcon?: keyof typeof MaterialCommunityIcons.glyphMap;
  onRightPress?: () => void;
  rightBadge?: number;
}

export const StandardHeader: React.FC<StandardHeaderProps> = ({
  title,
  subtitle,
  onBack,
  rightIcon,
  onRightPress,
  rightBadge,
}) => {
  const { branding } = useBranding();

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.container}>
        {onBack ? (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={onBack}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color="#FAF7EF" />
          </TouchableOpacity>
        ) : (
          <View style={styles.actionBtnPlaceholder}>
            {branding?.logo ? (
              <Image source={{ uri: branding.logo }} style={styles.headerLogoImg} resizeMode="contain" />
            ) : (
              <MaterialCommunityIcons name="temple-hindu" size={24} color="#C69A45" />
            )}
          </View>
        )}

        <View style={styles.titleContainer}>
          <Text variant="h3" color="#FAF7EF" style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="caption" color="#FAF0DB" style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {rightIcon && onRightPress ? (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={onRightPress}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name={rightIcon} size={22} color="#C69A45" />
            {typeof rightBadge === 'number' && rightBadge > 0 && (
              <View style={styles.badge}>
                <Text variant="caption" color="#FFFFFF" style={styles.badgeText}>
                  {rightBadge > 99 ? '99+' : rightBadge}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.actionBtnPlaceholder} />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#652D27', // Sacred Deep Maroon
  },
  container: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#652D27',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(198, 154, 69, 0.25)', // Subtle gold border
  },
  actionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnPlaceholder: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: {
    flex: 1,
    marginHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 11,
    marginTop: 1,
    opacity: 0.9,
    textAlign: 'center',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#D32F2F',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: 'bold',
  },
  headerLogoImg: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
});
