import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, TextInput, Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { StandardHeader } from '../../components/StandardHeader';
import { ms, vs } from '../../utils/responsive';
import { apiFetch } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';

export const ScannerScreen = ({ navigation }: any) => {
  const theme = useTheme();
  const { accessToken } = useAuth();

  const [qrInput, setQrInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [marking, setMarking] = useState(false);
  const [result, setResult] = useState<{
    status: 'idle' | 'valid' | 'error';
    validationStatus?: string;
    message: string;
    ticket?: any;
  }>({
    status: 'idle',
    message: '',
  });

  const handleVerify = async () => {
    const code = qrInput.trim();
    if (!code) return;
    setLoading(true);
    try {
      const json = await apiFetch(
        '/tickets/validate',
        {
          method: 'POST',
          body: JSON.stringify({ code }),
        },
        accessToken
      );
      if (json?.success && json.validationStatus === 'VALID') {
        setResult({
          status: 'valid',
          validationStatus: 'VALID',
          message: 'Ticket is valid and ready for admission.',
          ticket: json.data,
        });
      } else {
        setResult({
          status: 'error',
          validationStatus: json?.validationStatus || 'INVALID',
          message:
            json?.validationStatus === 'USED'
              ? 'Ticket has already been used.'
              : json?.validationStatus === 'EXPIRED'
              ? 'Ticket has expired.'
              : json?.message || 'Ticket is invalid or cancelled.',
          ticket: json?.data || undefined,
        });
      }
    } catch {
      setResult({ status: 'error', message: 'Unable to reach ticket verification API.' });
    } finally {
      setLoading(false);
    }
  };

  const handleMarkUsed = async () => {
    const code = qrInput.trim();
    if (!code) return;
    setMarking(true);
    try {
      const json = await apiFetch(
        '/tickets/mark-used',
        {
          method: 'POST',
          body: JSON.stringify({ code }),
        },
        accessToken
      );
      if (json?.success) {
        setResult({
          status: 'error',
          validationStatus: 'USED',
          message: 'Visitor admitted — ticket marked as USED.',
          ticket: {
            id: json.data?.ticketNumber || code,
            type: json.data?.ticketType || result.ticket?.type,
          },
        });
      } else {
        setResult({ status: 'error', message: json?.message || 'Failed to mark ticket used.' });
      }
    } catch {
      setResult({ status: 'error', message: 'Network error marking ticket used.' });
    } finally {
      setMarking(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: '#FAF7EF' }]}>
      <StandardHeader
        title="Verify E-Pass Ticket"
        subtitle="Sanctuary Staff Gate Scanner"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        <Text variant="body2" color={theme.colors.onSurfaceVariant} style={{ marginBottom: vs(12) }}>
          Enter the QR payload or Ticket Number to validate directly against MongoDB.
        </Text>

        <TextInput
          label="Ticket Number or QR Code"
          mode="outlined"
          value={qrInput}
          onChangeText={setQrInput}
          outlineColor={theme.colors.outline}
          activeOutlineColor={theme.colors.primary}
          style={{ backgroundColor: '#FFFFFF', marginBottom: vs(16) }}
        />

        <Button
          mode="contained"
          buttonColor={theme.colors.primary}
          loading={loading}
          disabled={loading || !qrInput.trim()}
          onPress={handleVerify}
          style={{ borderRadius: ms(12) }}
        >
          Verify Ticket
        </Button>

        {result.status !== 'idle' && (
          <View style={[styles.resultCard, { borderColor: result.status === 'valid' ? '#652D27' : '#9E2A2B' }]}>
            <MaterialCommunityIcons
              name={result.status === 'valid' ? 'check-circle' : 'close-circle'}
              size={ms(40)}
              color={result.status === 'valid' ? '#652D27' : '#9E2A2B'}
            />
            <Text variant="h3" style={{ marginTop: vs(8) }} color={result.status === 'valid' ? '#652D27' : '#9E2A2B'}>
              {result.validationStatus || (result.status === 'valid' ? 'VALID' : 'REJECTED')}
            </Text>
            <Text variant="body2" style={{ marginTop: vs(4), textAlign: 'center' }}>{result.message}</Text>
            {result.ticket ? (
              <Text variant="body2" style={{ marginTop: vs(8), fontWeight: 'bold' }}>
                {result.ticket.id || result.ticket.ticketNumber} • {result.ticket.type || result.ticket.ticketType}
              </Text>
            ) : null}
            {result.validationStatus === 'VALID' && (
              <Button
                mode="contained"
                buttonColor="#C69A45"
                textColor="#49332C"
                loading={marking}
                disabled={marking}
                onPress={handleMarkUsed}
                style={{ borderRadius: ms(10), marginTop: vs(12) }}
              >
                Admit Visitor (Mark Used)
              </Button>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(16),
    paddingVertical: vs(14),
  },
  backBtn: { padding: ms(4) },
  content: { flex: 1, padding: ms(20) },
  resultCard: {
    marginTop: vs(24),
    padding: ms(20),
    borderRadius: ms(16),
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
});
