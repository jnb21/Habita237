import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { Button, Input, Screen, Text } from '@/components/ui';
import { updateProfile } from '@/features/auth/api';
import { useAuth } from '@/features/auth/AuthProvider';
import type { AccountType } from '@/features/listings/types';
import { AccountTypePicker } from '@/features/profile/AccountTypePicker';
import { toE164, toNationalNumber } from '@/lib/phone';
import { spacing } from '@/theme';

export default function EditProfileScreen() {
  const { t } = useTranslation();
  const { userId, profile, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.full_name ?? '');
  const [type, setType] = useState<AccountType>(profile?.account_type ?? 'seeker');
  const [business, setBusiness] = useState(profile?.business_name ?? '');
  const [whatsapp, setWhatsapp] = useState(profile?.whatsapp ? toNationalNumber(profile.whatsapp) : '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const needsBusiness = type === 'agency' || type === 'hotel' || type === 'manager';

  const save = async () => {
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
        whatsapp: whatsapp ? toE164(whatsapp) : null,
      });
      await refreshProfile();
      router.back();
    } catch {
      Alert.alert(t('errors.generic'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      scroll
      edges={['bottom']}
      footer={<Button title={t('common.save')} onPress={save} loading={saving} />}>
      <Input label={t('onboarding.nameLabel')} value={name} onChangeText={setName} error={errors.name} />
      <View style={styles.section}>
        <Text variant="subheading">{t('account.accountTypeLabel')}</Text>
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
      <Input
        label={t('onboarding.whatsappLabel')}
        prefix="+237"
        keyboardType="phone-pad"
        value={whatsapp}
        onChangeText={setWhatsapp}
        hint={t('onboarding.whatsappHint')}
        error={errors.whatsapp}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.md, paddingTop: spacing.lg } });
