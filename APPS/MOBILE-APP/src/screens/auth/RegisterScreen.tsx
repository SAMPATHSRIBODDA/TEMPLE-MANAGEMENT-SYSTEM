import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme, Button, TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { ms, vs } from '../../utils/responsive';
import { useBranding } from '../../branding/brandingContext';
import { useAuth } from '../../contexts/AuthContext';
import { promptGoogleOAuth } from '../../services/googleAuth';
import { AuthStackParamList } from '../../navigation/AuthNavigator';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

const GoogleIcon = () => (
  <MaterialCommunityIcons name="google" size={ms(20)} color="#EA4335" />
);

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const { branding } = useBranding();
  const { register, loginWithGoogle } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleRegister = async () => {
    setErrorMsg('');
    if (!name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    const parts = name.trim().split(/\s+/);
    const firstName = parts[0] || 'Devotee';
    const lastName = parts.slice(1).join(' ') || 'Devotee';

    setLoading(true);
    const res = await register({
      firstName,
      lastName,
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
    });
    setLoading(false);

    if (!res.ok) {
      setErrorMsg(res.message || 'Could not register account. Please try again.');
    }
    // On success, AuthContext sets isAuthenticated = true and user is logged directly into the sanctuary!
  };

  const handleGoogleSignup = async () => {
    setErrorMsg('');
    setGoogleLoading(true);

    try {
      const oauthRes = await promptGoogleOAuth();
      if (!oauthRes.ok || !oauthRes.profile) {
        setGoogleLoading(false);
        if (oauthRes.error && oauthRes.error !== 'Google sign in cancelled') {
          setErrorMsg(oauthRes.error);
        }
        return;
      }

      const profile = oauthRes.profile;
      // Pre-fill fields from Google
      setEmail(profile.email);
      setName(profile.name || `${profile.firstName} ${profile.lastName}`.trim());

      // Attempt login with Google directly
      const result = await loginWithGoogle({
        email: profile.email,
        firstName: profile.firstName,
        lastName: profile.lastName,
        photoUrl: profile.photoUrl,
        googleId: profile.googleId,
      });

      setGoogleLoading(false);

      if (!result.ok) {
        // If phone is required, navigate to Login where the profile completion modal will take care of it, or keep user here with prefilled fields!
        setErrorMsg('Please enter your 10-digit phone number and password to complete registration.');
      }
    } catch (err: any) {
      setGoogleLoading(false);
      setErrorMsg(err.message || 'Google signup encountered an error');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoBadge}>
              <Image
                source={require('../../../assets/tirtha-logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <Text variant="h1" align="center" style={styles.title} color="#652D27">
              Create Devotee Account
            </Text>
            <View style={styles.goldBadge}>
              <Text variant="caption" color="#652D27" style={{ fontWeight: '700', letterSpacing: 1.2 }}>
                TIRTHA DEVOTEE PORTAL
              </Text>
            </View>
            <Text variant="body2" align="center" color="#49332C" style={{ marginTop: vs(6) }}>
              Join {branding?.name || 'TIRTHA'} to book darshan, sevas, tickets & live darshan.
            </Text>
          </View>

          {/* Error Message */}
          {errorMsg ? (
            <View style={styles.errorBox}>
              <MaterialCommunityIcons name="alert-circle" size={ms(18)} color="#9E2A2B" style={{ marginRight: ms(8) }} />
              <Text variant="body2" color="#9E2A2B" style={{ flex: 1 }}>
                {errorMsg}
              </Text>
            </View>
          ) : null}

          {/* Form Card */}
          <View style={styles.card}>
            {/* Google Signup Button */}
            <TouchableOpacity
              style={styles.googleButton}
              activeOpacity={0.85}
              disabled={googleLoading || loading}
              onPress={handleGoogleSignup}
            >
              {googleLoading ? (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <ActivityIndicator size="small" color="#652D27" style={{ marginRight: ms(8) }} />
                  <Text variant="body1" style={styles.googleButtonText}>Connecting to Google...</Text>
                </View>
              ) : (
                <>
                  <GoogleIcon />
                  <Text variant="body1" style={styles.googleButtonText}>
                    Continue with Google
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text variant="body2" style={styles.dividerText}>
                or register with details
              </Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Full Name */}
            <TextInput
              label="Full Name"
              mode="outlined"
              value={name}
              onChangeText={setName}
              left={<TextInput.Icon icon="account-outline" color="#652D27" />}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
              placeholder="e.g. Ramachandra Sharma"
            />

            {/* Email Address */}
            <TextInput
              label="Email Address (Gmail / Email)"
              mode="outlined"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              left={<TextInput.Icon icon="email-outline" color="#652D27" />}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
              placeholder="e.g. devotee@gmail.com"
            />

            {/* Phone Number */}
            <TextInput
              label="Mobile Number"
              mode="outlined"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={10}
              left={<TextInput.Icon icon="phone-outline" color="#652D27" />}
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
              placeholder="10-digit mobile number"
            />

            {/* Password */}
            <TextInput
              label="Create Password"
              mode="outlined"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              left={<TextInput.Icon icon="lock-outline" color="#652D27" />}
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off' : 'eye'}
                  color="#49332C"
                  onPress={() => setShowPassword(!showPassword)}
                />
              }
              style={styles.input}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
              placeholder="Minimum 6 characters"
            />

            {/* Submit Button */}
            <Button
              mode="contained"
              buttonColor="#652D27"
              textColor="#FAF7EF"
              loading={loading}
              disabled={loading || googleLoading}
              onPress={handleRegister}
              style={styles.button}
              contentStyle={styles.buttonContent}
            >
              Register & Enter Sanctuary
            </Button>
          </View>

          {/* Footer Back to Login */}
          <View style={styles.footerRow}>
            <Text variant="body2" color="#49332C">
              Already have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text variant="body2" color="#652D27" style={{ fontWeight: 'bold' }}>
                Sign In
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const makeStyles = (_theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#FAF7EF',
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: ms(20),
      paddingVertical: vs(24),
    },
    header: {
      alignItems: 'center',
      marginBottom: vs(16),
    },
    logoBadge: {
      width: ms(76),
      height: ms(76),
      borderRadius: ms(38),
      backgroundColor: '#FFFFFF',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: vs(10),
      borderWidth: 2,
      borderColor: '#C69A45',
      elevation: 4,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 6,
    },
    logo: {
      width: ms(50),
      height: ms(50),
    },
    title: {
      fontWeight: 'bold',
      letterSpacing: 1.5,
      fontSize: ms(24),
    },
    goldBadge: {
      backgroundColor: '#FAF0DB',
      paddingHorizontal: ms(12),
      paddingVertical: vs(4),
      borderRadius: ms(12),
      borderWidth: 1,
      borderColor: '#C69A45',
      marginTop: vs(6),
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FDECEA',
      borderWidth: 1,
      borderColor: '#F5C6CB',
      borderRadius: ms(10),
      padding: ms(12),
      marginBottom: vs(16),
    },
    card: {
      backgroundColor: '#FFFFFF',
      borderRadius: ms(16),
      padding: ms(20),
      borderWidth: 1,
      borderColor: '#EDE2CF',
      elevation: 3,
      shadowColor: '#652D27',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
    },
    googleButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FFFFFF',
      borderWidth: 1.5,
      borderColor: '#EDE2CF',
      borderRadius: ms(10),
      height: vs(48),
      marginBottom: vs(16),
    },
    googleButtonText: {
      marginLeft: ms(12),
      fontWeight: '600',
      color: '#49332C',
      fontSize: ms(14),
    },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: vs(16),
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: '#EDE2CF',
    },
    dividerText: {
      marginHorizontal: ms(10),
      color: '#49332C',
      fontSize: ms(12),
    },
    input: {
      marginBottom: vs(12),
      backgroundColor: '#FFFFFF',
    },
    button: {
      borderRadius: ms(10),
      marginTop: vs(6),
    },
    buttonContent: {
      height: vs(48),
    },
    footerRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: vs(20),
      alignItems: 'center',
    },
  });
