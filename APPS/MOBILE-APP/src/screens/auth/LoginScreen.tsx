import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
  Platform,
  ScrollView,
  Modal,
  ActivityIndicator,
  Dimensions,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { useAuth } from '../../contexts/AuthContext';
import { promptGoogleOAuth, GoogleUserProfile } from '../../services/googleAuth';
import { AuthStackParamList } from '../../navigation/AuthNavigator';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

const GoogleIcon = () => (
  <MaterialCommunityIcons name="google" size={20} color="#EA4335" />
);

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { login, loginWithGoogle, register } = useAuth();

  // Bottom Sheet Visibility & Auth Mode
  const [sheetVisible, setSheetVisible] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');

  // Input Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signupName, setSignupName] = useState('');
  const [signupPhone, setSignupPhone] = useState('');

  // Loading & Error States
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Dynamic Keyboard Height Tracker for Smooth Bottom Sheet Adjustment
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Google Profile Setup Modal state (if missing phone in backend)
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [pendingGoogleUser, setPendingGoogleUser] = useState<GoogleUserProfile | null>(null);
  const [editableName, setEditableName] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  const handleLogin = async () => {
    setErrorMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }
    setLoading(true);
    const result = await login(email.trim(), password);
    setLoading(false);
    if (!result.ok) {
      setErrorMsg(result.message || 'Login failed. Please verify credentials.');
    } else {
      setSheetVisible(false);
    }
  };

  const handleRegister = async () => {
    setErrorMsg('');
    if (!signupName.trim() || !email.trim() || !signupPhone.trim() || !password) {
      setErrorMsg('Please complete all fields to create your account.');
      return;
    }
    if (signupPhone.trim().length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }

    const nameParts = signupName.trim().split(/\s+/);
    const firstName = nameParts[0] || 'Devotee';
    const lastName = nameParts.slice(1).join(' ') || '';

    setLoading(true);
    const result = await register({
      firstName,
      lastName,
      email: email.trim(),
      phone: signupPhone.trim(),
      password,
    });
    setLoading(false);

    if (!result.ok) {
      setErrorMsg(result.message || 'Registration failed. Please try again.');
    } else {
      setSheetVisible(false);
    }
  };

  const handleGoogleOAuthPress = async () => {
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

      const result = await loginWithGoogle({
        email: profile.email,
        firstName: profile.firstName,
        lastName: profile.lastName,
        photoUrl: profile.photoUrl,
        googleId: profile.googleId,
      });

      setGoogleLoading(false);

      if (result.ok) {
        setSheetVisible(false);
        return;
      }

      setPendingGoogleUser(profile);
      setEditableName(profile.name || `${profile.firstName} ${profile.lastName}`.trim());
      setPhoneInput('');
      setModalError('');
      setShowProfileModal(true);
    } catch (err: any) {
      setGoogleLoading(false);
      setErrorMsg(err.message || 'Google authentication encountered an error');
    }
  };

  const handleCompleteGoogleProfile = async () => {
    if (!phoneInput.trim() || phoneInput.trim().length < 10) {
      setModalError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (!editableName.trim()) {
      setModalError('Please enter your full name.');
      return;
    }

    if (!pendingGoogleUser) return;

    setModalError('');
    setProfileSaving(true);

    const nameParts = editableName.trim().split(/\s+/);
    const firstName = nameParts[0] || 'Devotee';
    const lastName = nameParts.slice(1).join(' ') || '';

    const result = await loginWithGoogle({
      email: pendingGoogleUser.email,
      firstName,
      lastName,
      phone: phoneInput.trim(),
      photoUrl: pendingGoogleUser.photoUrl,
      googleId: pendingGoogleUser.googleId,
    });

    setProfileSaving(false);

    if (result.ok) {
      setShowProfileModal(false);
      setSheetVisible(false);
    } else {
      setModalError(result.message || 'Failed to complete profile. Please try again.');
    }
  };

  const openLoginSheet = () => {
    setErrorMsg('');
    setAuthMode('signin');
    setSheetVisible(true);
  };

  return (
    <View style={styles.container}>
      {/* 1. Full Screen Majestic Landing Background */}
      <ImageBackground
        source={require('../../../assets/landing.png')}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        <SafeAreaView style={styles.landingSafeContainer}>
          {/* Top and middle space completely clean with no logos, names, or explanation */}
          <View style={{ flex: 1 }} />

          {/* Single Responsive Login Button at Bottom Open Space */}
          <View style={styles.singleButtonContainer}>
            <TouchableOpacity
              style={styles.singleLoginButton}
              activeOpacity={0.88}
              onPress={openLoginSheet}
            >
              <Text
                variant="h3"
                color="#FAF7EF"
                style={styles.singleLoginButtonText}
              >
                Login
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </ImageBackground>

      {/* 2. Responsive Bottom Sheet Modal that dynamically adjusts to keyboard */}
      <Modal
        visible={sheetVisible}
        transparent={true}
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => {
          Keyboard.dismiss();
          setSheetVisible(false);
        }}
      >
        <View style={styles.sheetBackdrop}>
          {/* Backdrop Dismiss Area */}
          <TouchableWithoutFeedback
            onPress={() => {
              Keyboard.dismiss();
              setSheetVisible(false);
            }}
          >
            <View style={styles.backdropDismiss} />
          </TouchableWithoutFeedback>

          {/* Bottom Sheet Card that dynamically lifts above keyboard */}
          <View
            style={[
              styles.sheetCard,
              {
                paddingBottom: Math.max(insets.bottom, 16),
                marginBottom: keyboardHeight,
                maxHeight: Math.min(
                  SCREEN_HEIGHT * 0.88,
                  SCREEN_HEIGHT - keyboardHeight - insets.top - 16
                ),
              },
            ]}
          >
            {/* Drag Handle Indicator */}
            <View style={styles.dragHandleBox}>
              <View style={styles.dragHandle} />
            </View>

            {/* Sheet Header */}
            <View style={styles.sheetHeaderRow}>
              <Text variant="h2" color="#652D27" style={styles.sheetTitle}>
                {authMode === 'signin' ? 'Login' : 'Create Account'}
              </Text>
              <TouchableOpacity
                style={styles.closeSheetBtn}
                onPress={() => {
                  Keyboard.dismiss();
                  setSheetVisible(false);
                }}
              >
                <MaterialCommunityIcons name="close" size={20} color="#652D27" />
              </TouchableOpacity>
            </View>

            {/* Error Banner */}
            {errorMsg ? (
              <View style={styles.sheetErrorBox}>
                <MaterialCommunityIcons
                  name="alert-circle"
                  size={16}
                  color="#9E2A2B"
                  style={{ marginRight: 6 }}
                />
                <Text variant="caption" color="#9E2A2B" style={{ flex: 1, fontWeight: '600' }}>
                  {errorMsg}
                </Text>
              </View>
            ) : null}

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetScrollContent}
            >
              {/* If Sign Up Mode: Name & Phone Inputs */}
              {authMode === 'signup' && (
                <>
                  <TextInput
                    label="Full Name"
                    mode="outlined"
                    value={signupName}
                    onChangeText={setSignupName}
                    left={<TextInput.Icon icon="account-outline" color="#652D27" />}
                    style={styles.sheetInput}
                    outlineColor="#EDE2CF"
                    activeOutlineColor="#652D27"
                    textColor="#49332C"
                    placeholder="Enter full name"
                  />

                  <TextInput
                    label="Mobile Number"
                    mode="outlined"
                    value={signupPhone}
                    onChangeText={setSignupPhone}
                    keyboardType="phone-pad"
                    maxLength={10}
                    left={<TextInput.Icon icon="phone-outline" color="#652D27" />}
                    style={styles.sheetInput}
                    outlineColor="#EDE2CF"
                    activeOutlineColor="#652D27"
                    textColor="#49332C"
                    placeholder="10-digit mobile number"
                  />
                </>
              )}

              {/* Email Input */}
              <TextInput
                label="Email"
                mode="outlined"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                left={<TextInput.Icon icon="email-outline" color="#652D27" />}
                style={styles.sheetInput}
                outlineColor="#EDE2CF"
                activeOutlineColor="#652D27"
                textColor="#49332C"
                placeholder="Enter email"
              />

              {/* Password Input */}
              <TextInput
                label="Password"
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
                style={styles.sheetInput}
                outlineColor="#EDE2CF"
                activeOutlineColor="#652D27"
                textColor="#49332C"
                placeholder="Enter password"
              />

              {/* Primary Submit Button */}
              <TouchableOpacity
                style={[styles.sheetSubmitBtn, loading && { opacity: 0.7 }]}
                activeOpacity={0.88}
                disabled={loading || googleLoading}
                onPress={authMode === 'signin' ? handleLogin : handleRegister}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FAF7EF" />
                ) : (
                  <Text variant="body1" color="#FAF7EF" style={styles.sheetSubmitText}>
                    {authMode === 'signin' ? 'Login' : 'Create Account'}
                  </Text>
                )}
              </TouchableOpacity>

              {/* Divider */}
              <View style={styles.sheetDividerRow}>
                <View style={styles.sheetDividerLine} />
                <Text variant="caption" color="#888888" style={{ marginHorizontal: 12, fontWeight: '600' }}>
                  or
                </Text>
                <View style={styles.sheetDividerLine} />
              </View>

              {/* Google OAuth Button */}
              <TouchableOpacity
                style={styles.sheetGoogleBtn}
                activeOpacity={0.85}
                disabled={googleLoading || loading}
                onPress={handleGoogleOAuthPress}
              >
                {googleLoading ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <ActivityIndicator size="small" color="#652D27" style={{ marginRight: 8 }} />
                    <Text variant="body2" style={styles.sheetGoogleBtnText}>
                      Connecting...
                    </Text>
                  </View>
                ) : (
                  <>
                    <GoogleIcon />
                    <Text variant="body2" style={styles.sheetGoogleBtnText}>
                      Continue with Google
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Mode Switcher */}
              <View style={styles.sheetToggleRow}>
                <Text variant="body2" color="#49332C">
                  {authMode === 'signin' ? 'New user? ' : 'Already have an account? '}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setErrorMsg('');
                    setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
                  }}
                >
                  <Text
                    variant="body2"
                    color="#652D27"
                    style={{ fontWeight: 'bold', paddingHorizontal: 6, includeFontPadding: false }}
                  >
                    {authMode === 'signin' ? 'Sign Up' : 'Login'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 3. Google Profile Completion Modal (for missing phone) */}
      <Modal visible={showProfileModal} transparent={true} animationType="fade" statusBarTranslucent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.profileModalCard}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconBox}>
                <GoogleIcon />
              </View>
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text variant="h3" color="#652D27" style={{ fontWeight: 'bold' }}>
                  Complete Profile
                </Text>
                <Text variant="caption" color="#49332C">
                  Please provide your phone number
                </Text>
              </View>
            </View>

            {modalError ? (
              <View style={styles.modalErrorBox}>
                <MaterialCommunityIcons name="alert-circle" size={16} color="#9E2A2B" style={{ marginRight: 6 }} />
                <Text variant="caption" color="#9E2A2B" style={{ flex: 1, fontWeight: '600' }}>
                  {modalError}
                </Text>
              </View>
            ) : null}

            {pendingGoogleUser?.email ? (
              <View style={styles.googleEmailBadge}>
                <MaterialCommunityIcons name="email-check-outline" size={16} color="#652D27" style={{ marginRight: 8 }} />
                <Text variant="caption" color="#49332C" style={{ fontWeight: '600' }}>
                  {pendingGoogleUser.email}
                </Text>
              </View>
            ) : null}

            <TextInput
              label="Full Name"
              mode="outlined"
              value={editableName}
              onChangeText={setEditableName}
              style={styles.sheetInput}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
            />

            <TextInput
              label="Mobile Number"
              mode="outlined"
              value={phoneInput}
              onChangeText={setPhoneInput}
              keyboardType="phone-pad"
              maxLength={10}
              style={styles.sheetInput}
              outlineColor="#EDE2CF"
              activeOutlineColor="#652D27"
              textColor="#49332C"
              placeholder="10-digit mobile number"
            />

            <TouchableOpacity
              style={styles.sheetSubmitBtn}
              activeOpacity={0.88}
              disabled={profileSaving}
              onPress={handleCompleteGoogleProfile}
            >
              {profileSaving ? (
                <ActivityIndicator size="small" color="#FAF7EF" />
              ) : (
                <Text variant="body1" color="#FAF7EF" style={{ fontWeight: '700' }}>
                  Continue
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
    flex: 1,
  },
  landingSafeContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 20 : 32,
  },
  singleButtonContainer: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    marginBottom: Platform.OS === 'ios' ? 12 : 20,
  },
  singleLoginButton: {
    backgroundColor: '#652D27', // Signature Sacred Maroon
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#C69A45', // Sacred Gold Accent
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  singleLoginButtonText: {
    fontWeight: '800',
    fontSize: 18,
    textAlign: 'center',
    includeFontPadding: false,
    paddingHorizontal: 12,
  },

  // Bottom Sheet Modal Styles
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    flex: 1,
  },
  sheetCard: {
    backgroundColor: '#FAF7EF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: '#C69A45',
    elevation: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  dragHandleBox: {
    alignItems: 'center',
    paddingVertical: 4,
    marginBottom: 4,
  },
  dragHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#C69A45',
    opacity: 0.6,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sheetTitle: {
    fontWeight: 'bold',
    fontSize: 20,
    paddingRight: 8,
    includeFontPadding: false,
  },
  closeSheetBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FAF0DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDECEA',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F5C6CB',
    marginBottom: 8,
  },
  sheetScrollContent: {
    paddingBottom: 8,
  },
  sheetInput: {
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
    fontSize: 14,
  },
  sheetSubmitBtn: {
    backgroundColor: '#652D27',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    marginTop: 6,
    marginBottom: 10,
  },
  sheetSubmitText: {
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 8,
    includeFontPadding: false,
  },
  sheetDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  sheetDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#EDE2CF',
  },
  sheetGoogleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 11,
    borderWidth: 1.5,
    borderColor: '#EDE2CF',
    marginBottom: 10,
    elevation: 1,
    gap: 8,
  },
  sheetGoogleBtnText: {
    color: '#49332C',
    fontWeight: '700',
    fontSize: 14,
  },
  sheetToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },

  // Profile Modal (if Google missing phone)
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  profileModalCard: {
    backgroundColor: '#FAF7EF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1.5,
    borderColor: '#C69A45',
    elevation: 10,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FAF0DB',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C69A45',
  },
  modalErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDECEA',
    padding: 8,
    borderRadius: 8,
    marginBottom: 10,
  },
  googleEmailBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#EDE2CF',
    marginBottom: 12,
  },
});
