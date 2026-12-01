import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Image, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Text } from '../../components/Text';
import { ms, vs } from '../../utils/responsive';

interface SplashScreenProps {
  onFinish?: () => void;
  navigation?: any;
}

const { width } = Dimensions.get('window');

// 822 x 414 exact ratio: 1.9855
const LOGO_WIDTH = Math.min(width * 0.78, 310);
const LOGO_HEIGHT = LOGO_WIDTH / 1.9855;

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish, navigation }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.88)).current;
  const taglineFade = useRef(new Animated.Value(0)).current;
  const ringScale = useRef(new Animated.Value(0.75)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0.35,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(ringScale, {
          toValue: 1.15,
          duration: 1200,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(taglineFade, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.delay(900),
    ]).start(() => {
      if (onFinish) {
        onFinish();
      } else if (navigation?.replace) {
        navigation.replace('SelectTemple');
      }
    });
  }, [fadeAnim, scaleAnim, taglineFade, ringOpacity, ringScale, onFinish, navigation]);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Decorative Golden Sacred Aura Rings */}
      <Animated.View
        style={[
          styles.sacredRing,
          {
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.sacredRingInner,
          {
            opacity: ringOpacity,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      />

      {/* Main Brand Logo Container */}
      <Animated.View
        style={[
          styles.logoContainer,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Direct Crisp TIRTHA Brand Logo (Properly sized without duplicate text) */}
        <View style={styles.logoBadge}>
          <Image
            source={require('../../../assets/tirtha-logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>

        {/* Animated Sacred Tagline */}
        <Animated.View style={{ opacity: taglineFade, alignItems: 'center' }}>
          <Text variant="body1" color="#652D27" align="center" style={styles.tagline}>
            Sacred Temple Experience & Digital Seva Portal
          </Text>
          <Text variant="caption" color="#8C6239" align="center" style={styles.subTagline}>
            Connecting Devotees to Divine Sanctuary
          </Text>
        </Animated.View>
      </Animated.View>

      {/* Footer Sanskrit Blessing */}
      <Animated.View style={[styles.footer, { opacity: taglineFade }]}>
        <Text variant="caption" color="#652D27" style={styles.blessingText}>
          ॥ सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः ॥
        </Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7EF', // Sacred Ivory/Cream - High contrast & crystal clarity
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(24),
  },
  sacredRing: {
    position: 'absolute',
    width: width * 0.9,
    height: width * 0.9,
    borderRadius: (width * 0.9) / 2,
    borderWidth: 2,
    borderColor: '#C69A45', // Antique Gold
    borderStyle: 'dashed',
  },
  sacredRingInner: {
    position: 'absolute',
    width: width * 0.65,
    height: width * 0.65,
    borderRadius: (width * 0.65) / 2,
    borderWidth: 1.5,
    borderColor: '#C69A45',
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBadge: {
    width: LOGO_WIDTH,
    height: LOGO_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(16),
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  tagline: {
    fontSize: ms(14),
    fontWeight: '700',
    letterSpacing: ms(0.5),
    marginBottom: vs(4),
  },
  subTagline: {
    fontSize: ms(12),
    fontWeight: '500',
    letterSpacing: ms(0.3),
  },
  footer: {
    position: 'absolute',
    bottom: vs(36),
    alignItems: 'center',
  },
  blessingText: {
    fontSize: ms(12),
    letterSpacing: ms(1),
    fontWeight: '600',
  },
});
