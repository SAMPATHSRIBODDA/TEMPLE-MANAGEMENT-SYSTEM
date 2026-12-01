import React from 'react';
import { View, StyleSheet, ViewStyle, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from './Text';
import { ms, vs } from '../utils/responsive';

interface EmptyStateProps {
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'inbox-outline',
  title,
  subtitle,
  actionLabel,
  onAction,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconContainer}>
        <MaterialCommunityIcons name={icon} size={ms(32)} color="#C69A45" />
      </View>
      <Text variant="h3" align="center" color="#652D27" style={styles.title}>
        {title}
      </Text>
      {subtitle ? (
        <Text variant="body2" color="#49332C" align="center" style={styles.subtitle}>
          {subtitle}
        </Text>
      ) : null}
      {actionLabel && onAction && (
        <TouchableOpacity style={styles.actionBtn} activeOpacity={0.85} onPress={onAction}>
          <Text variant="body2" color="#FAF7EF" style={{ fontWeight: 'bold' }}>
            {actionLabel}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: vs(28),
    paddingHorizontal: ms(20),
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  iconContainer: {
    width: ms(68),
    height: ms(68),
    borderRadius: ms(34),
    backgroundColor: '#FAF0DB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: vs(12),
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
  },
  title: {
    fontWeight: 'bold',
    marginBottom: vs(4),
  },
  subtitle: {
    marginBottom: vs(14),
    maxWidth: '85%',
  },
  actionBtn: {
    backgroundColor: '#652D27',
    paddingHorizontal: ms(20),
    paddingVertical: vs(10),
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#C69A45',
    marginTop: vs(6),
  },
});
