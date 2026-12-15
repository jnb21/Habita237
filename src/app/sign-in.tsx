import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Icon, IconButton, Input, Screen, Text } from '@/components/ui';
import { sendOtp } from '@/features/auth/api';
import { formatAsYouType, isValidCameroonMobile, toE164 } from '@/lib/phone';
import { colors, radius, spacing } from '@/theme';

export default function SignInScreen() {
  const { t } = useTranslation();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!isValidCameroonMobile(phone)) {
      setError(t('auth.invalidPhone'));
      return;
    }
    const e164 = toE164(phone)!;
    setLoading(true);
    setError(null);
    try {
      await sendOtp(e164);
      router.push({ pathname: '/verify-code', params: { phone: e164 } });
    } catch {
      setError(t('errors.generic'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={
        <View style={styles.footer}>
          <Button testID="send-code" title={t('auth.sendCode')} onPress={submit} loading={loading} />
          <Text variant="small" muted center>
            {t('auth.legal')}
          </Text>
        </View>
      }>
      <View style={styles.close}>
        <IconButton
          name="close"
          accessibilityLabel={t('common.close')}
          onPress={() => router.back()}
          background={colors.surface}
        />
      </View>
      <View style={styles.hero}>
        <View style={styles.logo}>
          <Icon name="home" size={30} color={colors.textInverse} />
        </View>
        <Text variant="title">{t('auth.welcome')}</Text>
        <Text muted>{t('auth.tagline')}</Text>
      </View>
      <Input
        testID="phone-input"
        label={t('auth.phoneLabel')}
        prefix="🇨🇲 +237"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        placeholder="6 90 00 00 00"
        value={formatAsYouType(phone)}
        onChangeText={(v) => {
          setPhone(v.replace(/\D/g, '').slice(0, 9));
          setError(null);
        }}
        error={error ?? undefined}
        hint={t('auth.phoneHint')}
        onSubmitEditing={submit}
        returnKeyType="send"
        maxLength={13}
      />
      <Button
        title={t('auth.browseWithout')}
        variant="ghost"
        onPress={() => router.back()}
        style={styles.browse}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  close: { alignItems: 'flex-end', paddingTop: spacing.sm },
  hero: { gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.xxl },
  logo: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  footer: { gap: spacing.md },
  browse: { marginTop: spacing.lg },
});
