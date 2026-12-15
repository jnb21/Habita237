import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { sendOtp, verifyOtp } from '@/features/auth/api';
import { formatCameroonPhone } from '@/lib/phone';
import { colors, radius, spacing } from '@/theme';

const RESEND_SECONDS = 45;

export default function VerifyCodeScreen() {
  const { t } = useTranslation();
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  const verify = async (value = code) => {
    if (value.length !== 6 || !phone) return;
    setLoading(true);
    setError(null);
    try {
      await verifyOtp(phone, value);
      // The session update flips the route guards: the sign-in screens leave the history by themselves
      // and the user lands back where they were (or on onboarding for a new account).
    } catch {
      setError(t('auth.invalidCode'));
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!phone) return;
    setSeconds(RESEND_SECONDS);
    try {
      await sendOtp(phone);
    } catch {
      setError(t('errors.generic'));
    }
  };

  return (
    <Screen
      edges={['bottom']}
      footer={
        <Button
          testID="verify-code"
          title={t('auth.verify')}
          onPress={() => verify()}
          loading={loading}
          disabled={code.length !== 6}
        />
      }>
      <View style={styles.head}>
        <Text variant="title">{t('auth.codeTitle')}</Text>
        <Text muted>{t('auth.codeSentTo', { phone: phone ? formatCameroonPhone(phone) : '' })}</Text>
      </View>
      <TextInput
        testID="otp-input"
        value={code}
        onChangeText={(v) => {
          const digits = v.replace(/\D/g, '').slice(0, 6);
          setCode(digits);
          setError(null);
          if (digits.length === 6) verify(digits);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus
        maxLength={6}
        placeholder="••••••"
        placeholderTextColor={colors.textSubtle}
        style={[styles.code, !!error && { borderColor: colors.danger }]}
      />
      {error ? (
        <Text variant="small" color={colors.danger}>
          {error}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Button
          title={seconds > 0 ? t('auth.resendIn', { seconds }) : t('auth.resend')}
          variant="ghost"
          size="md"
          disabled={seconds > 0}
          onPress={resend}
        />
        <Button title={t('auth.changeNumber')} variant="ghost" size="md" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.sm, marginVertical: spacing.xl },
  code: {
    fontSize: 32,
    letterSpacing: 14,
    fontWeight: '700',
    textAlign: 'center',
    color: colors.text,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingVertical: spacing.lg,
  },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md },
});
