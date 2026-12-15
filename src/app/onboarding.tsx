import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { Button, Input, Screen, Text } from '@/components/ui';
import { updateProfile } from '@/features/auth/api';
import { useAuth } from '@/features/auth/AuthProvider';
import { AccountTypePicker } from '@/features/profile/AccountTypePicker';
import type { AccountType } from '@/features/listings/types';
import { toE164 } from '@/lib/phone';
import { spacing } from '@/theme';

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const { userId, refreshProfile, profile } = useAuth();
  const [name, setName] = useState(profile?.full_name ?? '');
  const [type, setType] = useState<AccountType>('seeker');
  const [business, setBusiness] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const needsBusiness = type === 'agency' || type === 'hotel' || type === 'manager';

  const submit = async () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = t('onboarding.nameRequired');
    if (needsBusiness && business.trim().length < 2) next.business = t('onboarding.businessRequired');
    if (whatsapp && !toE164(whatsapp)) next.whatsapp = t('publish.errors.whatsapp');
    setErrors(next);
    if (Object.keys(next).length || !userId) return;

    setSaving(true);
    try {
      await updateProfile(userId, {
        full_name: name.trim(),
        account_type: type,
        business_name: needsBusiness ? business.trim() : null,
        ...(whatsapp ? { whatsapp: toE164(whatsapp) } : {}),
        onboarded: true,
      });
      await refreshProfile();
    } catch {
      Alert.alert(t('errors.generic'));
      setSaving(false);
    }
  };

  return (
    <Screen
      scroll
      edges={['top', 'bottom']}
      footer={
        <Button testID="finish-onboarding" title={t('onboarding.finish')} onPress={submit} loading={saving} />
      }>
      <Text variant="title" style={styles.title}>
        {t('onboarding.title')}
      </Text>
      <Input
        testID="name-input"
        label={t('onboarding.nameLabel')}
        placeholder={t('onboarding.namePlaceholder')}
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        autoComplete="name"
        error={errors.name}
      />
      <View style={styles.section}>
        <Text variant="subheading">{t('onboarding.iAm')}</Text>
        <AccountTypePicker value={type} onChange={setType} />
      </View>
      {needsBusiness ? (
        <Input
          label={t('onboarding.businessName')}
          value={business}
          onChangeText={setBusiness}
          error={errors.business}
        />
      ) : null}
      {type !== 'seeker' ? (
        <Input
          label={`${t('onboarding.whatsappLabel')} (${t('common.optional')})`}
          prefix="+237"
          keyboardType="phone-pad"
          value={whatsapp}
          onChangeText={setWhatsapp}
          hint={t('onboarding.whatsappHint')}
          error={errors.whatsapp}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: spacing.lg },
  section: { gap: spacing.md },
});
